// Loaded at the start of every game page. PokeIdle's server keeps sending the game state over
// its WebSocket ({"t":"estado","estado":{…}}), including, for Kick and Twitch, the game's
// official partner channels ("oficiais": slug/login, aoVivo, ativo), whether this account has
// that platform linked ("vinculado") and when its bonuses from that platform end ("bonus":
// xp/captura/shiny, server time in ms). This listens to those messages (it only sends
// something when the player turns the automatic hunt on) and tells the app when one of them
// changes, through a brief title change:
// "[multiview-game] {"platform":"kick","channels":[…],"linked":true}".
(() => {
  const Native = window.WebSocket;
  if (!Native || Native.__multiview) return;
  const last = {};

  // Every message goes through report.js (loaded just before this), so a page has one queue: with
  // two, one took the other's message for the page's own title and showed it again and again.
  const send = (message) => window.__multiviewReport(message);
  function report(result) {
    send(`[multiview-game] ${JSON.stringify(result)}`);
  }

  // Hunt analysis for the app's stats panel, from what the game already sends this page (it
  // never asks the server anything): kills, XP and gold per hour, what the supplies cost, how
  // many balls, potions and revives are used per hour and how long the stock lasts, the time to
  // the next level and the catch rate. Counted since this page loaded, and again from zero when
  // the player changes hunts. Sent at most every 30 s: "[multiview-stats] {…}".
  //
  // What the game sends: "estado" with only what changed (balls after each throw, xp, gold,
  // the active Pokémon) and, every few minutes, the whole state ("cheio": the bag in "items",
  // the auto-use choices in "automation"); "batalha" events (morte = a kill, bola = a throw,
  // capturado, cura = a potion used, revive); and, when it connects, the ball catalog.
  const POTIONS = new Set([200, 201, 202, 203, 204, 207, 70070]);
  const REVIVES = new Set([205, 206]);
  const names = new Map(); // item/ball id → { name, price }
  let ballCatalog = new Map(); // ball id → { name, price }
  fetch('/assets/items.json')
    .then((r) => r.json())
    .then((j) => {
      for (const i of j.items || j || []) {
        names.set(i.id, { name: i.name, price: Number(i.npcPrice) || 0, icon: FIXED_ITEMS[i.id]?.icon || itemIcon(i.icon) });
      }
    })
    .catch(() => {});
  // Icons, as the game itself draws them: items.json paths live under /assets/site/assets/
  // ("/assets/markitems/x.png" → /assets/site/assets/markitems/x.png, a bare name is in
  // items/), and balls use the game's own small table (other balls show as a Poké Ball).
  function itemIcon(icon) {
    if (!icon || typeof icon !== 'string') return null;
    const path = icon.startsWith('/assets/site/') || icon.startsWith('/img/') ? icon
      : icon.startsWith('/assets/') ? `/assets/site${icon}`
      : icon.startsWith('/') ? icon
      : `/assets/site/assets/items/${icon}`;
    // Just the path: the report goes through the page title, which has a length limit; the
    // panel puts the game's address in front.
    return path;
  }
  const BALL_ICONS = {
    1: '/assets/site/assets/ui/ball-poke.png',
    2: '/assets/site/assets/ui/ball-great.png',
    3: '/img/ball-super.png',
    4: '/assets/site/assets/ui/ball-ultra.png',
    5: '/img/ball-beast.png',
  };
  const ballIcon = (id) => BALL_ICONS[id] || BALL_ICONS[1];
  // Items the game gives a fixed icon (some aren't in items.json at all, like the Golden
  // Potion); the game's own table.
  const FIXED_ITEMS = {
    30: { icon: '/assets/site/assets/items/dark_gem.png' },
    63: { icon: '/assets/site/assets/items/goggles.png' },
    47: { icon: '/assets/site/assets/items/farfetchd_stick.png' },
    5041: { icon: '/assets/site/assets/items/farfetchd_stick.png' },
    70070: { icon: '/img/itens/golden-potion.png', name: 'Golden Potion' },
  };
  for (const [id, f] of Object.entries(FIXED_ITEMS)) names.set(Number(id), { name: f.name || `#${id}`, price: 0, icon: f.icon });
  // The game's own items, sent when it connects ("itensNossos"): names and icons the public
  // list doesn't have. The fixed icons above still win, as in the game.
  function ownItems(list) {
    for (const i of list) {
      const id = Number(i && i.id);
      if (!Number.isFinite(id)) continue;
      const before = names.get(id) || {};
      const name = i.nome || i.name;
      const icon = FIXED_ITEMS[id]?.icon || (i.icon ? (i.icon.startsWith('/') ? i.icon : itemIcon(i.icon)) : before.icon) || null;
      names.set(id, {
        name: name || before.name || `#${id}`,
        price: Number(i.npcPrice) || before.price || 0,
        icon,
      });
    }
  }

  // auto: the game's auto-use choices (estado.automation): the balls, potions and revives
  // ticked for automatic use, each list in the order the game uses them, and the switches.
  const game = { auto: null, balls: {}, items: null, itemsAt: 0, xp: null, xpStart: null, xpNext: null, level: null, pokemon: null, hunt: null, wild: null, wildInfo: null, gold: null };

  // The account beyond the hunt, for economy mode: PvP rank (estado.pvp, and the "pvp" replies
  // the game's own PvP screen asks for, which also carry the ranking position), the PvP auto
  // queue, gems ("orbs") and diamonds, VIP and Pokédex. Only read, never asked for.
  const acct = { pvp: null, pos: null, of: null, queue: null, gems: null, diamonds: null, vip: null, vipEnds: null, dex: null };
  function onAccount(state) {
    if ('pvp' in state) acct.pvp = state.pvp && typeof state.pvp === 'object' ? state.pvp : null;
    if (state.automation && 'pvpAutoFila' in state.automation) acct.queue = !!state.automation.pvpAutoFila;
    if (Number.isFinite(Number(state.orbs)) && state.orbs !== null) acct.gems = Number(state.orbs);
    if (Number.isFinite(Number(state.diamonds)) && state.diamonds !== null) acct.diamonds = Number(state.diamonds);
    if (state.loja && typeof state.loja === 'object' && 'vip' in state.loja) {
      acct.vip = !!state.loja.vip;
      acct.vipEnds = Number(state.loja.vipAte) || null;
    }
    // Species caught: the Pokédex keys with a capture (the game's own count also folds a few
    // alternate forms together, so it can differ by a little). The whole Pokédex comes in
    // "pokedex", then only what changed in "dexMud" and what's gone in "dexFora"
    // (shared/estado-delta.mjs).
    let dexChanged = false;
    if (state.pokedex && typeof state.pokedex === 'object') { dex = { ...state.pokedex }; dexChanged = true; }
    if (dex && state.dexMud && typeof state.dexMud === 'object') { Object.assign(dex, state.dexMud); dexChanged = true; }
    if (dex && Array.isArray(state.dexFora)) { for (const k of state.dexFora) delete dex[k]; dexChanged = true; }
    if (dexChanged) acct.dex = Object.values(dex).filter((d) => d && Number(d.c) > 0).length;
    // The game's type of the day (diaSazonal, switches at 18:00), logged by the app when it
    // changes: shows whether a game already open gets the new one without a reload.
    if ('diaSazonal' in state) acct.day = (state.diaSazonal && state.diaSazonal.tipo) || null;
  }
  let dex = null;
  function onPvpReply(m) {
    if (m.rank !== undefined) acct.pvp = m.rank && typeof m.rank === 'object' ? m.rank : null;
    if (m.posicao !== undefined) acct.pos = Number(m.posicao) || null;
    if (m.totalClassificados !== undefined) acct.of = Number(m.totalClassificados) || null;
  }
  // As sent: times on the PC's clock.
  function accountReport() {
    const local = (t) => (Number(t) > 0 ? Math.round(Number(t) - serverOffset) : null);
    const r = acct.pvp;
    const pvp = r ? {
      tier: typeof r.tierId === 'string' ? r.tierId : null,
      div: r.divisaoNum ? String(r.divisaoNum) : '',
      pr: Number.isFinite(Number(r.pontos)) ? Number(r.pontos) : null,
      next: r.ate != null && Number.isFinite(Number(r.ate)) ? Number(r.ate) : null,
      wins: Number(r.vitorias) || 0,
      losses: Number(r.derrotas) || 0,
      games: Number(r.partidas) || 0,
      streak: Number(r.sequencia) || 0,
      shield: Number(r.escudo) > 0,
      decayAt: local(r.decaiEm),
      // Elite points but no Master slot free yet (the game shows Diamond III then).
      waiting: !!r.aguardandoVaga,
      pos: Number(r.posicao) || acct.pos,
      of: acct.of,
    } : null;
    return { pvp, queue: acct.queue, gems: acct.gems, diamonds: acct.diamonds, vip: acct.vip, vipEnds: local(acct.vipEnds), dex: acct.dex, day: acct.day };
  }

  // Sprites for the panel, cut from the game's own sprite sheets: the game's sprites.mjs module
  // (already loaded by the page, so this costs no download) knows where each Pokémon's frames
  // are. Each looktype is reported once: "[multiview-sprite] {"look":60006,"src":…,"x":…}".
  const spriteSent = new Set();
  let spriteModule = null;
  function sprite(look) {
    look = Number(look);
    if (!Number.isFinite(look) || look <= 1 || spriteSent.has(look)) return;
    spriteSent.add(look);
    (spriteModule ??= import('/sprites.mjs'))
      .then((m) => m.carregarOutfit(look))
      .then((s) => {
        if (!s) return;
        const frames = (s.byDir && (s.byDir[3] || Object.values(s.byDir)[0])) || [];
        const f = frames[0];
        const img = f && s.imagens && s.imagens[f.pagina];
        if (!img || !img.src) return;
        // Where the drawing really is inside the frame (frames have empty margins, not the same
        // on every side), so small minis can be centred on the Pokémon itself. Only this page
        // can read the sheet's pixels (same origin): "trim" = [x, y, w, h] on the sheet.
        return Promise.resolve(img.decode ? img.decode().catch(() => {}) : null).then(() => {
          let trim = null;
          try {
            const c = document.createElement('canvas');
            c.width = f.w;
            c.height = f.h;
            const g = c.getContext('2d', { willReadFrequently: true });
            g.drawImage(img, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
            const px = g.getImageData(0, 0, f.w, f.h).data;
            let x0 = f.w, y0 = f.h, x1 = -1, y1 = -1;
            for (let y = 0; y < f.h; y++) {
              for (let x = 0; x < f.w; x++) {
                if (px[(y * f.w + x) * 4 + 3] > 16) {
                  if (x < x0) x0 = x;
                  if (x > x1) x1 = x;
                  if (y < y0) y0 = y;
                  if (y > y1) y1 = y;
                }
              }
            }
            if (x1 >= x0 && y1 >= y0) trim = [f.x + x0, f.y + y0, x1 - x0 + 1, y1 - y0 + 1];
          } catch {}
          send(`[multiview-sprite] ${JSON.stringify({ look, src: img.src, x: f.x, y: f.y, w: f.w, h: f.h, trim })}`);
        });
      })
      .catch(() => {});
  }

  // Shinies met while this page is open (newest first): seen, caught or fled. Kept across hunt
  // changes; reported with the hunt analysis, right away when something happens.
  const shinies = [];
  const SHINY_KEEP = 20;
  function shinyEvent(battle, info, result) {
    let s = shinies.find((x) => x.battle === battle && battle !== undefined);
    if (!s) {
      if (result !== 'seen' && !info) return;
      s = { battle, name: info?.name || '?', level: info?.level ?? null, look: info?.look ?? null, result: 'seen', at: Date.now() };
      shinies.unshift(s);
      shinies.length = Math.min(shinies.length, SHINY_KEEP);
    }
    if (result !== 'seen') s.result = result;
    if (s.look) sprite(s.look);
    statsAt = 0; // send now
    setTimeout(sendStats, 500);
  }
  let run = null;
  const newRun = () => ({
    start: Date.now(), kills: 0, xp: 0, gold: 0, throws: 0, catches: 0, shinies: 0,
    used: { ball: {}, potion: {}, revive: {} },
    potionsSinceBag: {}, // potions used since the last full bag, to keep the stock live
  });
  const add = (map, id, n = 1) => { map[id] = (map[id] || 0) + n; };
  let statsSent = '';
  let statsAt = 0;

  // The account's Pokémon by id, kept the way the game merges its own state
  // (shared/estado-delta.mjs): a full list in "pokemons" (always in a full state), the ones that
  // changed in "pkMud" (a new capture, a level up), the ones gone in "pkFora". The one on the
  // field is "activeId". Never "the first one that changed": a capture's pkMud holds only the
  // Pokémon just caught, which isn't the one fighting.
  const mons = new Map();
  let activeId = null;
  function activeMon(state, full) {
    if (full || Array.isArray(state.pokemons)) mons.clear();
    for (const p of Array.isArray(state.pokemons) ? state.pokemons : []) if (p && p.id != null) mons.set(p.id, p);
    for (const p of Array.isArray(state.pkMud) ? state.pkMud : []) if (p && p.id != null) mons.set(p.id, p);
    for (const id of Array.isArray(state.pkFora) ? state.pkFora : []) mons.delete(id);
    if ('activeId' in state) activeId = state.activeId;
    if (activeId != null) return mons.get(activeId) || null;
    // No active id from the game yet: the first of the team.
    return [...mons.values()].find((p) => p && p.slot === 0) || null;
  }

  // The whole Pokémon list as the game sends it, for the app to keep in a local file (team
  // analysis): "[multiview-mons] 1/3 {"activeId":…,"mons":[…],"collection":[…]}" in pieces.
  // "collection" = the ids in the Collection ★ (the game's automation.pokemonTravado); a
  // Pokémon with no team slot that isn't there is in the Depot. Sent 5 s after the first list,
  // then at most once a minute (a hunt levels up often), only when it really changed.
  let welcomeKeys = [];
  let collection = null;
  let monsSent = '';
  let monsTimer = null;
  function monsChanged() {
    if (monsTimer) return;
    monsTimer = setTimeout(() => {
      monsTimer = null;
      if (!mons.size) return;
      // Each look in the list gets its sprite (once per page), for the team board's icons.
      for (const p of mons.values()) sprite(p && p.shiny && p.lookShiny ? p.lookShiny : p && p.looktype);
      const text = JSON.stringify({ activeId, mons: [...mons.values()], collection, welcomeKeys });
      if (text === monsSent) return;
      monsSent = text;
      // In pieces: the browser cuts page titles at a few thousand characters.
      const SIZE = 3000;
      const n = Math.ceil(text.length / SIZE);
      for (let i = 0; i < n; i++) send(`[multiview-mons] ${i + 1}/${n} ${text.slice(i * SIZE, (i + 1) * SIZE)}`);
    }, monsSent ? 60000 : 5000);
  }

  // full: a whole state (the welcome, or a "cheio" snapshot), not just what changed.
  function onState(state, full) {
    if (typeof state.huntSlug === 'string' && state.huntSlug !== game.hunt) {
      // A new hunt: its own numbers.
      if (game.hunt !== null) run = newRun();
      game.hunt = state.huntSlug;
      // Whether the Prey Pokémon is in this hunt changes with it.
      if (huntSpecies.size) reportPrey();
    }
    if (!run) run = newRun();
    if (state.balls && typeof state.balls === 'object') {
      for (const [id, n] of Object.entries(state.balls)) game.balls[id] = Number(n) || 0;
    }
    if (state.items && typeof state.items === 'object') {
      game.items = {};
      for (const [id, n] of Object.entries(state.items)) game.items[id] = Number(n) || 0;
      run.potionsSinceBag = {};
    }
    if (state.automation && typeof state.automation === 'object') onAuto(state.automation);
    if (Number.isFinite(Number(state.xp))) game.xp = Number(state.xp);
    if (Number.isFinite(Number(state.xpProximo))) game.xpNext = Number(state.xpProximo);
    if (Number.isFinite(Number(state.xpNivel))) game.xpStart = Number(state.xpNivel);
    if (Number.isFinite(Number(state.level))) game.level = Number(state.level);
    if (Number.isFinite(Number(state.gold))) game.gold = Number(state.gold);
    const pk = activeMon(state, full);
    if (pk && pk.nome) {
      // A shiny shows with its own look when it has one.
      const look = Number(pk.shiny && pk.lookShiny ? pk.lookShiny : pk.looktype) || null;
      game.pokemon = { name: pk.nome, level: pk.level, xp: Number(pk.xp), start: Number(pk.xpNivel), next: Number(pk.xpProximo), look, shiny: !!pk.shiny };
      sprite(look);
    }
    const w = state.selvagem;
    if (w && w.nome) {
      game.wild = `${w.nome} Lv ${w.level ?? '?'}`;
      game.wildInfo = { name: w.nome, level: w.level ?? null, look: Number(w.looktype) || null, shiny: !!w.shiny, battle: w.slot };
      sprite(game.wildInfo.look);
      if (w.shiny) shinyEvent(w.slot, game.wildInfo, 'seen');
    }
  }

  // Only what a message has: a delta can carry part of it.
  const AUTO_KEYS = ['ballIds', 'potionIds', 'reviveIds', 'autoBallSemParar', 'autoBallAteCapturar', 'autoPotion', 'autoRevive', 'hpLimiar'];
  function onAuto(a) {
    const next = { ...(game.auto || {}) };
    let any = false;
    for (const k of AUTO_KEYS) {
      if (!(k in a)) continue;
      any = true;
      next[k] = Array.isArray(a[k]) ? a[k].map(Number).filter(Number.isFinite) : a[k];
    }
    if (any) { game.auto = next; statsAt = 0; } // a change shows at the next report
  }
  // A kind's auto-use list (ids in use order) and whether the game uses that kind at all.
  function autoList(kind) {
    const a = game.auto || {};
    const ids = (kind === 'ball' ? a.ballIds : kind === 'potion' ? a.potionIds : a.reviveIds) || [];
    const on = kind === 'ball' ? !(a.autoBallSemParar === false && a.autoBallAteCapturar === false)
      : kind === 'potion' ? a.autoPotion !== false : a.autoRevive !== false;
    return { ids, on };
  }

  function onBattle(events) {
    if (!run) run = newRun();
    for (const e of events) {
      if (!e) continue;
      switch (e.k) {
        case 'morte':
          if (e.quem !== 'selvagem') break;
          run.kills++;
          run.xp += Number(e.xpTreinador ?? e.xp) || 0;
          run.gold += Number(e.ouro) || 0;
          break;
        case 'spawn':
          if (e.shiny) shinyEvent(e.slot, { name: e.nome, level: e.level, look: Number(e.looktype) || null }, 'seen');
          break;
        case 'bola':
          run.throws++;
          if (e.shiny) {
            run.shinies++;
            const w = game.wildInfo && game.wildInfo.battle === e.slot ? game.wildInfo : null;
            shinyEvent(e.slot, w, 'seen');
          }
          add(run.used.ball, e.ballId);
          break;
        case 'capturado': {
          run.catches++;
          // Which battle: the event's own, or the wild Pokémon being fought.
          const battle = e.slot ?? game.wildInfo?.battle;
          if (e.shiny || (battle !== undefined && shinies.some((s) => s.battle === battle))) {
            shinyEvent(battle, e.nome ? { name: e.nome, level: e.level, look: Number(e.looktype) || null } : game.wildInfo, 'caught');
          }
          break;
        }
        case 'fugiu':
          if (e.shiny) shinyEvent(e.slot ?? game.wildInfo?.battle, { name: e.nome, level: e.level, look: game.wildInfo?.look ?? null }, 'fled');
          break;
        case 'cura':
          add(run.used.potion, e.itemId);
          add(run.potionsSinceBag, e.itemId);
          break;
        case 'revive':
          add(run.used.revive, e.itemId);
          add(run.potionsSinceBag, e.itemId);
          break;
        default:
      }
    }
  }

  function supplies(hours) {
    const rows = [];
    const row = (kind, id, left) => {
      const used = run.used[kind][id] || 0;
      const perHour = hours > 0 ? used / hours : 0;
      const info = kind === 'ball' ? ballCatalog.get(Number(id)) : names.get(Number(id));
      const list = autoList(kind);
      const order = list.ids.indexOf(Number(id));
      rows.push({
        kind,
        id: Number(id),
        // Ticked for automatic use: its place in the game's list (0 = first), and whether that
        // kind's auto-use is on.
        order: order >= 0 ? order : null,
        on: order >= 0 && list.on,
        name: info?.name || `#${id}`,
        icon: kind === 'ball' ? ballIcon(Number(id)) : info?.icon || null,
        left,
        used,
        // null until the rate means something (see sendStats).
        perHour: hours > 0 ? Math.round(perHour) : null,
        // Hours left at this pace (null while nothing was used yet).
        hoursLeft: perHour > 0 && left !== null ? left / perHour : null,
        cost: (info?.price || 0) * perHour,
      });
    };
    // Balls: the ones thrown this run, any the game holds, and the ticked ones (even at 0).
    const ballIds = new Set([...Object.keys(run.used.ball), ...Object.entries(game.balls).filter(([, n]) => n > 0).map(([id]) => id), ...autoList('ball').ids.map(String)]);
    for (const id of ballIds) row('ball', id, game.balls[id] ?? (game.auto ? 0 : null));
    // Potions and revives: stock from the last full bag, minus what was used since.
    for (const [kind, set] of [['potion', POTIONS], ['revive', REVIVES]]) {
      const ids = new Set([...Object.keys(run.used[kind]), ...Object.keys(game.items || {}).filter((id) => set.has(Number(id)) && game.items[id] > 0), ...autoList(kind).ids.map(String)]);
      for (const id of ids) {
        const bag = game.items ? (game.items[id] ?? 0) : null;
        row(kind, id, bag === null ? null : Math.max(0, bag - (run.potionsSinceBag[id] || 0)));
      }
    }
    return rows;
  }

  function sendStats() {
    if (!run) return;
    const now = Date.now();
    if (now - statsAt < 30000) return;
    const ms = now - run.start;
    // Rates only once there's enough time behind them to mean something.
    const hours = ms >= 5 * 60000 ? ms / 3600000 : 0;
    const per = (n) => (hours ? Math.round(n / hours) : null);
    const list = supplies(hours);
    const costPerHour = hours ? Math.round(list.reduce((t, s) => t + s.cost, 0)) : null;
    const goldPerHour = per(run.gold);
    const xpPerHour = per(run.xp);
    const eta = (xp, next, rate) => (rate && Number.isFinite(xp) && Number.isFinite(next) && next > xp ? (next - xp) / rate : null);
    const pkRate = hours && game.pokemon ? per(run.xp) : null; // the active Pokémon gets the same XP per kill
    // How far into the current level (0–100), from the level's start and end XP.
    const pct = (xp, start, next) => (Number.isFinite(xp) && Number.isFinite(start) && Number.isFinite(next) && next > start
      ? Math.max(0, Math.min(100, Math.floor(((xp - start) / (next - start)) * 1000) / 10)) : null);
    const stats = {
      v: 2,
      hunt: game.hunt,
      minutes: Math.floor(ms / 60000),
      kills: run.kills,
      // The account's gold right now (economy mode shows it).
      gold: game.gold,
      killsPerHour: per(run.kills),
      xpPerHour,
      goldPerHour,
      costPerHour,
      netPerHour: goldPerHour !== null && costPerHour !== null ? goldPerHour - costPerHour : null,
      throws: run.throws,
      catches: run.catches,
      shinies: run.shinies,
      trainer: game.level !== null ? { level: game.level, pct: pct(game.xp, game.xpStart, game.xpNext), hoursLeft: eta(game.xp, game.xpNext, xpPerHour) } : null,
      pokemon: game.pokemon ? {
        name: game.pokemon.name, level: game.pokemon.level, look: game.pokemon.look, shiny: game.pokemon.shiny,
        pct: pct(game.pokemon.xp, game.pokemon.start, game.pokemon.next), hoursLeft: eta(game.pokemon.xp, game.pokemon.next, pkRate),
      } : null,
      wild: game.wild,
      foe: game.wildInfo ? { name: game.wildInfo.name, level: game.wildInfo.level, look: game.wildInfo.look, shiny: game.wildInfo.shiny } : null,
      shinyList: shinies.map(({ battle, ...s }) => s),
      // The page's JavaScript memory in MB (Chromium only), for src/heavy.rs.
      heap: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
      supplies: list.map(({ cost, ...s }) => s),
      // The auto-use choices as the game sent them (ids and switches only), for app.log.
      auto: game.auto,
      // Every bonus the account has running and where it comes from (economy mode).
      boosts: boosts(),
      // PvP rank, gems, diamonds, VIP and Pokédex (economy mode).
      account: accountReport(),
    };
    const text = JSON.stringify(stats);
    if (text === statsSent) return;
    statsSent = text;
    statsAt = now;
    send(`[multiview-stats] ${text}`);
  }
  setInterval(sendStats, 30000);
  // A sign of life every minute: the reports above only go out when something changes, so
  // without it the app couldn't tell a quiet game from a page that crashed or froze.
  setInterval(() => {
    send('[multiview-alive]');
  }, 60000);

  // The game's own Battery Saver ("Turn the scene on" to leave it: the scene stops drawing) and
  // its ULTRA Battery Saver (the whole page leaves the screen for one text box, and the HUD,
  // chat and every repaint stop). Both only change what's drawn: the hunt goes on, the page tells
  // the server the same thing, and this script still hears every WebSocket message, so stats,
  // bonuses and Prey keep coming. The app's economy mode turns both on in every hidden account
  // and back off when it ends, through the game's own buttons, and only undoes what it did: one
  // the player turned on stays ("cfg-economia" and "cfg-ultra" are the game's; "multiview-eco"
  // and "multiview-ultra" the app's marks). ULTRA needs the account loaded, so Battery Saver goes
  // first and stays as the fallback. When done it answers "[multiview-eco] {on, eco, ultra}"
  // (waking.rs waits for it before bringing the next game back).
  let ecoRun = 0;
  window.__multiviewEco = async (on) => {
    const run = ++ecoRun;
    const stale = () => run !== ecoRun;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const answer = (eco, ultra) => {
      if (stale()) return;
      send(`[multiview-eco] ${JSON.stringify({ on, eco, ultra })}`);
    };
    let prefs;
    try { prefs = await import('/preferencias.mjs'); } catch { return answer('no prefs', 'no prefs'); }
    const mine = (key) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };
    const mark = (key, v) => { try { if (v) localStorage.setItem(key, '1'); else localStorage.removeItem(key); } catch {} };
    const ultraShown = () => document.documentElement.classList.contains('modo-ultra');
    // Repeats `step` (true = done) every 2 s for up to a minute: the page may still be starting.
    const retry = async (step) => {
      for (let i = 0; i < 30; i++) {
        if (stale()) return 'superseded';
        const result = await step();
        if (result) return result;
        await sleep(2000);
      }
      return 'not ready';
    };

    const ecoOn = () => retry(async () => {
      if (prefs.economiaLigado()) return mine('multiview-eco') ? 'on (ours)' : 'on (the player\'s)';
      document.querySelector('#hunt-eco')?.click();
      await sleep(300);
      if (prefs.economiaLigado()) { mark('multiview-eco', true); return 'turned on'; }
      return null;
    });
    const ecoOff = () => retry(async () => {
      if (!mine('multiview-eco')) return 'left as is';
      if (!prefs.economiaLigado()) { mark('multiview-eco', false); return 'already off'; }
      document.querySelector('#eco-sair')?.click();
      await sleep(300);
      if (!prefs.economiaLigado()) { mark('multiview-eco', false); return 'turned off'; }
      return null;
    });
    // ULTRA's switch lives in the game's settings (⚙ → Performance); flipping it on closes them.
    const ultraOn = () => retry(async () => {
      if (prefs.ultraLigado() && ultraShown()) return mine('multiview-ultra') ? 'on (ours)' : 'on (the player\'s)';
      // Still loading: the game turns ULTRA on only once the account is in.
      if (!document.querySelector('#app') || document.querySelector('#app').classList.contains('hidden')) return null;
      let flipped = false;
      if (!prefs.ultraLigado()) {
        flipped = true;
        document.querySelector('#btn-config')?.click();
        await sleep(300);
        document.querySelector('#cfg-ultra')?.click();
        await sleep(300);
      }
      if (ultraShown()) { mark('multiview-ultra', true); return 'turned on'; }
      // Switched on but not shown (the account wasn't ready): undone, tried again.
      if (flipped && prefs.ultraLigado()) prefs.definirUltra(false);
      return null;
    });
    const ultraOff = () => retry(async () => {
      if (!mine('multiview-ultra')) return 'left as is';
      if (!prefs.ultraLigado()) { mark('multiview-ultra', false); return 'already off'; }
      const leave = document.querySelector('#ultra-sair');
      // Its box only exists while ULTRA shows; otherwise the setting alone is put back.
      if (leave) leave.click();
      else prefs.definirUltra(false);
      await sleep(300);
      if (!prefs.ultraLigado()) { mark('multiview-ultra', false); return 'turned off'; }
      return null;
    });

    if (on) {
      const eco = await ecoOn();
      const ultra = stale() ? 'superseded' : await ultraOn();
      return answer(eco, ultra);
    }
    const ultra = await ultraOff();
    const eco = stale() ? 'superseded' : await ecoOff();
    // The game rebuilds its screen and reloads the map: give it a moment before the next one.
    if (ultra === 'turned off' || eco === 'turned off') {
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      await sleep(1200);
    }
    answer(eco, ultra);
  };

  // The daily Prey (renews at 18:00 Brasília): the account's cards, as the game keeps them in
  // its automation ({dia, cartelas:[{lista, pk, bonus, est}]}, sent when the page connects) and
  // as "preyRoletou"/"preyEscolheu" change them. Reported with the chosen Pokémon's name, sprite
  // and whether the account is hunting it: "[multiview-prey] {…}".
  const prey = { dia: null, cards: [null, null], unlocked2: false };
  let huntSpecies = new Map(); // hunt slug → Set of pokeIds
  let speciesHunt = new Map(); // pokeId → { name, hunt, level } (its lowest-level hunt)
  let looks = null; // pokeId → looktype (from the game's species lists, loaded once)
  let preySent = '';
  let preyNick = null; // the account's nick, from the welcome
  let serverOffset = 0; // server clock − PC clock
  const preyDay = () => new Date(Date.now() + serverOffset + 3 * 3600000).toISOString().slice(0, 10);
  function loadLooks() {
    if (looks) return Promise.resolve(looks);
    const files = ['/assets/creatures.json', '/assets/creatures-novos.json', '/assets/creatures-outland-novos.json'];
    return Promise.all(files.map((f) => fetch(f).then((r) => (r.ok ? r.json() : null)).catch(() => null))).then((all) => {
      looks = new Map();
      for (const j of all) {
        const list = Array.isArray(j) ? j : j && (j.creatures || Object.values(j)[0]);
        for (const c of Array.isArray(list) ? list : []) if (c && c.pokeId != null && c.looktype) looks.set(Number(c.pokeId), Number(c.looktype));
      }
      return looks;
    });
  }
  function onHunts(hunts) {
    huntSpecies = new Map();
    speciesHunt = new Map();
    for (const h of hunts) {
      if (!h || !h.slug) continue;
      const ids = new Set();
      for (const e of h.especies || []) {
        const id = Number(e.pokeId);
        ids.add(id);
        const best = speciesHunt.get(id);
        if (!best || h.nivel < best.level) speciesHunt.set(id, { name: e.nome, hunt: h.nome, level: Number(h.nivel) || 0 });
      }
      huntSpecies.set(h.slug, ids);
    }
    reportPrey();
  }
  function onPrey(p, cartela2) {
    if (cartela2 !== undefined) prey.unlocked2 = Number(cartela2) > 0;
    if (!p || typeof p !== 'object') return reportPrey();
    prey.dia = typeof p.dia === 'string' ? p.dia : null;
    const cards = Array.isArray(p.cartelas) ? p.cartelas : [];
    prey.cards = [0, 1].map((i) => cards[i] || null);
    reportPrey();
  }
  function onPreyCard(i, c) {
    i = Number(i);
    if (!(i >= 0 && i < 2) || !c) return;
    // A roll or a pick is always about today.
    if (prey.dia !== preyDay()) prey.cards = [null, null];
    prey.dia = preyDay();
    prey.cards[i] = c;
    reportPrey();
  }
  async function reportPrey() {
    await loadLooks();
    const cards = prey.cards.map((c, i) => {
      if (i === 1 && !prey.unlocked2) return null;
      if (!c) return { rolled: false };
      const pk = c.pk == null ? null : Number(c.pk);
      const info = pk == null ? null : speciesHunt.get(pk);
      const look = pk == null ? null : looks.get(pk) || null;
      if (look) sprite(look);
      return {
        rolled: Array.isArray(c.lista) && c.lista.length > 0,
        pk,
        name: info?.name || (pk == null ? null : `#${pk}`),
        look,
        bonus: c.bonus || null,
        stars: Number(c.est) || null,
        // Hunting it right now (it spawns in the account's current hunt).
        hunting: pk == null || !game.hunt || !huntSpecies.size ? null : !!huntSpecies.get(game.hunt)?.has(pk),
        hunt: info?.hunt || null,
        huntLevel: info?.level ?? null,
      };
    });
    const out = { day: prey.dia, today: preyDay(), cards, nick: preyNick };
    const text = JSON.stringify(out);
    if (text === preySent) return;
    preySent = text;
    send(`[multiview-prey] ${text}`);
  }

  // Every bonus the account has running, whatever gave it, as the game's own "active" list
  // shows them. The game merges each "estado" into what it had, top-level field by field (a
  // "cheio" one replaces it all); the fields that hold bonuses are kept the same way:
  //   bonusXp   {tr, pk, partes:[{id, tr, pk, ate}]}: the XP multipliers (trainer, Pokémon) and
  //             each source's part: vip, boostXp/boostPokexp (shop), guildBoost, guild (ranking),
  //             twitch, kick, atrasados, sacrificio, evento, raid (+ "farm" %), whatever is left
  //             over counts as "outros";
  //   loja      boosts {chave: ends} and boostsPausados {chave: ms left} (paused in the Safari),
  //             chave = xp, pokexp, loot, captura, shiny;
  //   twitch/kick  bonus {xp, captura, shiny: ends} and pct.
  // The shop's boost types (name, icon, multiplier) come with the welcome ("tiposBoost").
  // Reported with the hunt analysis as {xp:{tr, pk}, list:[{s, k, p, e, z, …}]}: s = source,
  // k = effect (xp, pk = Pokémon XP only, cap, lure, loot, prey), p = % (null = unknown),
  // e = when it ends (PC clock, ms; 0 = no end), z = ms left while paused.
  const BOOST_FIELDS = ['bonusXp', 'loja', 'twitch', 'kick'];
  let held = {};
  const boostTypes = new Map(); // chave → { mult, icon }
  const SHOP_KIND = { xp: 'xp', pokexp: 'pk', loot: 'loot', captura: 'cap', shiny: 'lure' };
  const SHOP_SOURCE = { xp: 'boostXp', pokexp: 'boostPokexp' };
  const SHOP_ICON = {
    xp: '/assets/site/assets/loja/exp.png',
    pokexp: '/assets/site/assets/loja/boost.png',
    loot: '/assets/site/assets/loja/loot.png',
    captura: '/assets/site/assets/loja/catch.png',
    shiny: '/assets/site/assets/loja/shinysecretlure.png',
  };
  const gamePath = (rel) => (String(rel).startsWith('/') ? String(rel) : `/assets/${rel}`);
  function onBoostFields(state, welcome) {
    if (welcome || state.cheio) held = {};
    for (const k of BOOST_FIELDS) if (k in state) held[k] = state[k];
  }
  function onBoostTypes(list) {
    for (const b of list) {
      if (!b || !b.chave) continue;
      boostTypes.set(String(b.chave), { mult: Number(b.mult) || null, icon: b.icone ? gamePath(b.icone) : null });
    }
  }
  function boosts() {
    const now = Date.now() + serverOffset; // the server's clock, like the times it sends
    const local = (t) => (Number(t) > 0 ? Math.round(Number(t) - serverOffset) : 0);
    const pct = (m) => Math.round((Number(m) - 1) * 1000) / 10;
    const same = (a, b) => Math.abs(a - b) < 1e-6;
    const list = [];
    const from = new Set();
    let xp = null;
    const b = held.bonusXp;
    if (b && Array.isArray(b.partes)) {
      const f = (x, k) => Number(x?.[k]) || 1;
      const product = (parts, k) => parts.reduce((m, x) => m * f(x, k), 1);
      const parts = b.partes.filter((x) => x && (!(Number(x.ate) > 0) || x.ate > now));
      // What the parts don't explain is another bonus (as the game shows it).
      const rest = { id: 'outros', tr: f(b, 'tr') / product(b.partes, 'tr'), pk: f(b, 'pk') / product(b.partes, 'pk') };
      if (!same(rest.tr, 1) || !same(rest.pk, 1)) parts.push(rest);
      xp = { tr: pct(product(parts, 'tr')), pk: pct(product(parts, 'pk')) };
      for (const x of parts) {
        const tr = f(x, 'tr'), pk = f(x, 'pk'), e = local(x.ate);
        from.add(x.id);
        if (!same(tr, 1)) list.push({ s: x.id, k: 'xp', p: pct(tr), e, ...(same(tr, pk) ? {} : { o: 'tr' }) });
        if (!same(pk, 1) && !same(tr, pk)) list.push({ s: x.id, k: 'pk', p: pct(pk), e });
        if (x.id === 'raid' && Number(x.farm) > 0) list.push({ s: 'raid', k: 'loot', p: Math.round(Number(x.farm)), e });
      }
    }
    // Shop boosts (XP ones only when the XP parts didn't already have them), and paused ones.
    const shop = (chave, extra) => {
      const type = boostTypes.get(chave);
      list.push({ s: 'shop', b: chave, k: SHOP_KIND[chave] || chave, p: type?.mult ? pct(type.mult) : null, i: type?.icon || SHOP_ICON[chave] || null, ...extra });
    };
    const l = held.loja || {};
    for (const [chave, ends] of Object.entries(l.boosts || {})) {
      if (!(Number(ends) > now) || (SHOP_SOURCE[chave] && from.has(SHOP_SOURCE[chave]))) continue;
      shop(chave, { e: local(ends) });
    }
    for (const [chave, left] of Object.entries(l.boostsPausados || {})) {
      if (Number(left) > 0) shop(chave, { e: 0, z: Number(left) });
    }
    // Twitch and Kick: capture and lure (their XP is one of the XP parts).
    for (const platform of ['twitch', 'kick']) {
      const info = held[platform];
      if (!info || !info.bonus) continue;
      const p = Number(info.pct) || null;
      for (const [tp, k] of [['xp', 'xp'], ['captura', 'cap'], ['shiny', 'lure']]) {
        const ends = Number(info.bonus[tp]) || 0;
        if (ends > now && !(tp === 'xp' && from.has(platform))) list.push({ s: platform, k, p, e: local(ends) });
      }
    }
    // Today's picked Prey cards: their bonus works while hunting that Pokémon, until 18:00
    // Brasília (21:00 UTC).
    if (prey.dia === preyDay()) {
      const d = new Date(now);
      let reset = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 21);
      if (reset <= now) reset += 86400000;
      prey.cards.forEach((c, i) => {
        if (!c || c.pk == null || (i === 1 && !prey.unlocked2)) return;
        const pk = Number(c.pk);
        list.push({
          s: 'prey', k: 'prey', b: c.bonus || null, st: Number(c.est) || null, p: null, e: local(reset),
          n: speciesHunt.get(pk)?.name || `#${pk}`,
          h: !game.hunt || !huntSpecies.size ? null : !!huntSpecies.get(game.hunt)?.has(pk),
        });
      });
    }
    return { xp, list };
  }

  // The automatic hunt (auto-hunt.js): the only thing here that sends something to the game, and
  // only when the player turned it on for this account. window.__multiviewHunt(cfg, fresh) is
  // how the app sets it; it answers "[multiview-hunt] {…}".
  // The game's Outlands ({ tier, rotulo, nivel }): they come with the welcome.
  let outlandTiers = [];
  const autoHunt = window.__multiviewHuntSetup?.({
    xp: () => boosts().xp,
    now: () => Date.now() + serverOffset,
    tiers: () => outlandTiers,
    send: (message) => {
      if (!current || current.readyState !== 1) return false;
      current.send(JSON.stringify(message));
      return true;
    },
    report: (status) => send(`[multiview-hunt] ${JSON.stringify(status)}`),
  });
  delete window.__multiviewHuntSetup;
  if (autoHunt) window.__multiviewHunt = autoHunt.set;

  function inspect(data) {
    if (typeof data !== 'string') return;
    const battle = data.includes('"batalha"');
    const catalog = data.includes('"catalogoBolas"');
    const preyMsg = data.includes('"prey');
    const pvpMsg = data.includes('"pvp"');
    if (!battle && !catalog && !preyMsg && !pvpMsg && !data.includes('"estado"')) return;
    let message;
    try { message = JSON.parse(data); } catch { return; }
    if (!message) return;
    if (message.t === 'pvp') onPvpReply(message);
    if (Array.isArray(message.hunts)) onHunts(message.hunts);
    // Every welcome (a new connection, or another account logged in) sends the cards again,
    // even unchanged: while the game was away the app stopped trusting the old ones.
    if (message.t === 'welcome') {
      preySent = '';
      preyNick = message.estado && typeof message.estado.nick === 'string' ? message.estado.nick : null;
    }
    if (message.t === 'preyRoletou' || message.t === 'preyEscolheu') onPreyCard(message.cartela, message.c);
    if (message.t === 'preyDesbloqueou') { prey.unlocked2 = true; reportPrey(); }
    if (message.estado && Number(message.estado.servidorAgora)) serverOffset = Number(message.estado.servidorAgora) - Date.now();
    // The welcome always counts (no "prey" there = nothing rolled yet); the full snapshots sent
    // later leave it out, so only a message that has it changes it.
    if (message.estado && message.estado.automation && (message.t === 'welcome' || 'prey' in message.estado.automation || 'preyCartela2' in message.estado.automation)) {
      onPrey(message.estado.automation.prey, message.estado.automation.preyCartela2);
    }
    if (Array.isArray(message.itensNossos)) ownItems(message.itensNossos);
    if (Array.isArray(message.tiposBoost)) onBoostTypes(message.tiposBoost);
    if (message.estado && typeof message.estado === 'object') onBoostFields(message.estado, message.t === 'welcome');
    if (catalog && Array.isArray(message.catalogoBolas)) {
      ballCatalog = new Map(message.catalogoBolas.map((x) => [Number(x.id), { name: x.nome || x.name, price: Number(x.priceGold) || 0 }]));
    }
    if (message.t === 'batalha' && Array.isArray(message.ev)) {
      // The game's wait until the next hunt switch.
      for (const e of message.ev) if (e && e.k === 'hunt' && e.trocaLivreEm) autoHunt?.freeAt(e.trocaLivreEm);
      onBattle(message.ev);
      return;
    }
    if (message.t === 'welcome') {
      if (Array.isArray(message.outlandTiers)) outlandTiers = message.outlandTiers;
      // Not sent: the game's own page uses this list then.
      else import('/shared/outland-tiers.mjs').then((m) => { outlandTiers = m.OUTLAND_TIERS || []; }, () => {});
    }
    if (message.t === 'welcome') welcomeKeys = Object.keys(message).filter((k) => k !== 'estado');
    const state = message.estado;
    if (!state) return;
    autoHunt?.state();
    onState(state, message.t === 'welcome' || !!state.cheio);
    onAccount(state);
    const locked = state.automation?.pokemonTravado;
    if (Array.isArray(locked)) collection = locked.map(Number).filter(Number.isFinite);
    if (state.pokemons || state.pkMud || state.pkFora || 'activeId' in state || Array.isArray(locked)) monsChanged();
    if (!data.includes('"oficiais"')) return;
    for (const platform of ['kick', 'twitch']) {
      const info = state[platform];
      if (!info || !Array.isArray(info.oficiais)) continue;
      const name = (c) => String(c.slug || c.login || '').toLowerCase();
      const channels = info.oficiais.filter((c) => c && c.ativo !== false).map(name).filter(Boolean);
      // Partners the game itself marks as no longer active: the app takes them off its lists.
      const inactive = info.oficiais.filter((c) => c && c.ativo === false).map(name).filter(Boolean);
      const linked = info.vinculado === true;
      // When each bonus of this account on this platform ends (server time, ms; 0 = none).
      const b = info.bonus || {};
      const bonus = { xp: Number(b.xp) || 0, capture: Number(b.captura) || 0, lure: Number(b.shiny) || 0 };
      const key = JSON.stringify([channels, inactive, linked, bonus]);
      if (last[platform] === key) continue;
      last[platform] = key;
      // The server's clock, so the app can correct a PC clock that is off.
      const now = Number(state.servidorAgora) || 0;
      report({ platform, channels, inactive, linked, bonus, now });
    }
  }

  // The game's connection and session, for the "this account was dropped" warning:
  // "[multiview-conn] {"open":false,"code":4001,"session":true}". open = the game's socket is
  // connected (null until it first tries), code = how it last closed (4001: the account logged
  // in somewhere else), session = the page holds a game session at all (only whether the
  // "sessao" entry exists; its value is never read out). Sent when one of them changes.
  const conn = { open: null, code: null, session: null };
  let connSent = '';
  let current = null; // the newest game socket; older ones closing don't count
  function reportConn() {
    const text = JSON.stringify(conn);
    if (text === connSent) return;
    connSent = text;
    send(`[multiview-conn] ${text}`);
  }
  function checkSession() {
    let has = null;
    try { has = !!localStorage.getItem('sessao'); } catch {}
    if (has !== conn.session) {
      conn.session = has;
      reportConn();
    }
  }
  setTimeout(checkSession, 8000);
  setInterval(checkSession, 15000);
  // A page that never got connected after a minute counts as disconnected.
  setTimeout(() => {
    if (conn.open === null) {
      conn.open = false;
      reportConn();
    }
  }, 60000);

  class WatchedWebSocket extends Native {
    constructor(...args) {
      super(...args);
      current = this;
      this.addEventListener('message', (event) => {
        try { inspect(event.data); } catch {}
      });
      this.addEventListener('open', () => {
        if (current !== this) return;
        conn.open = true;
        conn.code = null;
        reportConn();
      });
      this.addEventListener('close', (event) => {
        if (current !== this) return;
        conn.open = false;
        conn.code = Number(event.code) || null;
        reportConn();
      });
    }
  }
  WatchedWebSocket.__multiview = true;
  window.WebSocket = WatchedWebSocket;
})();
