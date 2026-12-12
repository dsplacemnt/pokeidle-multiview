// Automatic hunt, set up per account in ⚙ → Automations: the player picks an XP bonus % and what
// to hunt at or above it and below it ("most XP anywhere", "most kills in Outland"…; "stay" = leave
// the account where it is). The numbers come from the /hunt extension's own ranking (its page
// object, `__pokeidleHunt`); without the extension nothing is switched.
//
// It uses the same message as the game's map ("hunt.select") and keeps the rules of playing by
// hand: never during a fight, never before the game's wait between switches is over, and never
// out of the Center, a house, a boss, a mystic fight or the Safari. A hunt the player picks by
// hand stays until the bonus crosses the % again.
//
// Always, while it's on: in an Outland hunt the game's own Outland selector is kept on the highest
// one the level allows (same hunts, better rare drops). Every tick looks again, so a level up
// opens the next one within seconds, and an Outland changed by hand goes back up.
//
// Loaded before game-watch.js, which calls the setup once with what it knows (`io`) and removes it.
window.__multiviewHuntSetup = (io) => {
  const TICK = 10000;
  const HOLD = 3000; // after a change in Settings (the player may still be choosing)
  const KEY = { xp: 'xpPokemonH', kills: 'kph', gold: 'ouroH' };
  const SETTLE = 60000; // the bonus must stay on the other side this long (renewals have gaps)
  const RETRY = 30000; // between two tries of the same switch
  const TRIES = 3;
  const BACKOFF = 5 * 60000; // after TRIES the game didn't follow
  const MIN_STAY = 15 * 60000; // between switches inside the same mode
  const BETTER = 1.05; // …and only for a hunt at least 5% better
  const REFRESH = 10 * 60000; // the ranking is worked out again (levels, day type, Prey)
  const MARK = 'multiview-hunt'; // the mode in which the player picked a hunt by hand

  let cfg = null;
  let mode = null; // 'above' | 'below' the player's %
  let holdUntil = 0;
  let other = 0; // since when the bonus is on the other side
  let manual = null;
  let lastSlug = null;
  let asked = null; // { slug, at, tries }
  let switchedAt = 0;
  let freeAt = 0; // the game's own wait between switches (server clock)
  let rank = null; // { key, pk, at, rows }
  let sent = '';
  let status = '';
  let working = false;
  let tier = null; // the Outland move asked for: { tier, at, tries }
  let outland = null; // what Settings shows: { name, state: 'ok' | 'going' | 'refused' }

  const setManual = (m) => {
    manual = m;
    try { if (m) localStorage.setItem(MARK, m); else localStorage.removeItem(MARK); } catch {}
  };
  try { manual = localStorage.getItem(MARK); } catch {}

  function tell(now, extra = {}) {
    status = now;
    const out = { status: now, mode, ...(cfg && mode ? { goal: cfg[mode].goal, region: cfg[mode].region } : {}), ...extra };
    if (outland) out.outland = outland;
    const text = JSON.stringify(out);
    if (text === sent) return;
    sent = text;
    io.report(out);
  }

  // Somewhere a hunt switch would cost the player something, or that they went to on purpose.
  const busyPlace = (e) => !!(e.noCentro || e.casa?.dentro || e.boss?.arena || e.mistico || e.safari?.dentro);
  // The game's own lock: a hit locks the hunt for a few seconds, until the next wave.
  const inCombat = (e) => !!e.huntSlug && Number(e.centroLivreEm || 0) > io.now()
    && !(Number(e.combateOndaSeq || 0) < Number(e.ondaSeq || 0));

  // In an Outland hunt: asks for the highest Outland of the level, one try at a time. Seen every
  // tick, so a level up or a lower Outland picked by hand is caught on the next one.
  async function climb(pih, e, slug) {
    outland = null;
    const list = io.tiers();
    if (!slug || !list.length) return;
    const mine = cfg;
    const jogo = await pih.carregarJogo();
    if (mine !== cfg) return;
    const hunt = (pih.calculo.contexto(jogo, pih.calculo.pkAtivo()).hunts || []).find((h) => h.slug === slug);
    if (!hunt || hunt.area !== 'outland') return;
    const best = list.reduce((m, x) => (x.nivel <= e.level && (!m || x.nivel > m.nivel) ? x : m), null);
    if (!best) return;
    const now = list.find((x) => x.tier === Number(e.outlandTier)) || list[0];
    if (now.nivel >= best.nivel) {
      tier = null;
      outland = { name: now.rotulo, state: 'ok' };
      return;
    }
    if (tier && tier.tier !== best.tier) tier = null;
    const tired = tier && tier.tries >= TRIES;
    outland = { name: best.rotulo, state: tired ? 'refused' : 'going' };
    if (tier && Date.now() - tier.at < (tired ? BACKOFF : RETRY)) return;
    if (inCombat(e) || freeAt > io.now()) return;
    if (!io.send({ t: 'outland.tier', tier: best.tier })) return;
    tier = { tier: best.tier, at: Date.now(), tries: tier && !tired ? tier.tries + 1 : 1 };
  }

  async function ranking(pih, e) {
    const pk = pih.calculo.pkAtivo();
    const key = JSON.stringify([pk.id, pk.level, e.level, e.diaSazonal?.tipo ?? null]);
    const age = rank ? Date.now() - rank.at : 0;
    if (rank && rank.key === key && age < REFRESH) return rank;
    // Levels go by fast while hunting: the same Pokémon is worked out at most once a minute.
    if (rank && rank.pk === pk.id && age < 60000) return rank;
    const jogo = await pih.carregarJogo();
    const r = pih.engine.analisar(pk, pih.calculo.contexto(jogo, pk), { ...pih.calculo.opcoes(), ordem: 'xp', soLiberadas: true });
    const rows = r.linhas.filter((l) => !l.inviavel && l.liberada);
    rank = { key, pk: pk.id, at: Date.now(), rows };
    return rank;
  }

  async function step() {
    if (!cfg) return tell('off');
    if (!cfg.pct) return tell('no-pct');
    if (Date.now() < holdUntil) return;
    const pih = window.__pokeidleHunt;
    if (!pih?.calculo || !pih.engine?.analisar || !pih.carregarJogo) return tell('no-extension');
    const e = pih.calculo.pronto() ? pih.calculo.eu() : null;
    const xp = io.xp();
    if (!e || !xp) return tell('waiting');
    const pct = cfg.of === 'pokemon' ? xp.pk : xp.tr;

    // Which side of the % the bonus is on.
    const want = pct >= cfg.pct ? 'above' : 'below';
    if (mode === null) mode = want;
    else if (want === mode) other = 0;
    else if (!other) other = Date.now();
    else if (Date.now() - other >= SETTLE) { mode = want; other = 0; asked = null; switchedAt = 0; }
    if (manual && manual !== mode) setManual(null);

    const slug = e.huntSlug || null;
    const busy = busyPlace(e);
    if (!busy && slug && slug !== lastSlug) {
      if (asked && asked.slug === slug) { switchedAt = Date.now(); asked = null; }
      // Not the app's doing: the player chose it.
      else if (lastSlug !== null) { setManual(mode); asked = null; }
      lastSlug = slug;
    }

    const own = cfg;
    if (busy) outland = null;
    else await climb(pih, e, slug);
    if (own !== cfg) return; // changed meanwhile

    const rule = cfg[mode];
    if (manual) return tell('manual');
    if (rule.goal === 'stay') return tell('stay');
    if (busy) return tell('busy');

    const mine = cfg;
    const r = await ranking(pih, e);
    if (mine !== cfg) return; // changed while working it out
    const k = KEY[rule.goal];
    const inRegion = (l) => rule.region === 'any' || l.regiao === rule.region;
    const best = r.rows.reduce((m, l) => (inRegion(l) && l[k] > 0 && (!m || l[k] > m[k]) ? l : m), null);
    if (!best) return tell('none');
    const info = { hunt: best.nome };
    if (slug === best.slug) return tell('there', info);

    // In the right kind of hunt already: only a clearly better one, and not all the time.
    const here = r.rows.find((l) => l.slug === slug);
    const fits = here && inRegion(here);
    if (switchedAt && fits && (Date.now() - switchedAt < MIN_STAY || best[k] < here[k] * BETTER)) {
      return tell('there', { hunt: here.nome });
    }
    if (asked && asked.slug !== best.slug) asked = null;
    if (asked && Date.now() - asked.at < (asked.tries >= TRIES ? BACKOFF : RETRY)) {
      return tell(asked.tries >= TRIES ? 'refused' : 'switching', info);
    }
    if (inCombat(e) || freeAt > io.now()) return tell('switching', info);
    if (!io.send({ t: 'hunt.select', slug: best.slug })) return tell('waiting');
    asked = { slug: best.slug, at: Date.now(), tries: asked && asked.tries < TRIES ? asked.tries + 1 : 1 };
    tell('switching', info);
  }

  async function tick() {
    if (working) return;
    working = true;
    try { await step(); } catch { tell('error'); }
    working = false;
  }
  setInterval(tick, TICK);

  let looked = 0;
  return {
    // A fight's lock opens for moments only: while a switch waits, every state message counts.
    state() {
      if (!cfg || (status !== 'switching' && outland?.state !== 'going') || Date.now() - looked < 500) return;
      looked = Date.now();
      setTimeout(tick, 0);
    },
    freeAt(t) { freeAt = Number(t) || 0; },
    // fresh: the player just changed it in Settings (a page load isn't).
    // next.paused: on, but held by the top bar's ⏸. Nothing is switched, and a hunt picked by
    // hand before the pause still holds after it (until the bonus crosses the %, as always).
    set(next, fresh) {
      const paused = !!(next && next.paused);
      // Picked by hand moments before the pause: no tick has noticed it yet.
      if (paused && cfg && mode && lastSlug) {
        try {
          const e = window.__pokeidleHunt.calculo.eu();
          if (e.huntSlug && e.huntSlug !== lastSlug && e.huntSlug !== asked?.slug && !busyPlace(e)) setManual(mode);
        } catch {}
      }
      cfg = next && next.on ? { pct: Number(next.pct) || 0, of: next.of, above: next.above, below: next.below } : null;
      holdUntil = fresh ? Date.now() + HOLD : 0;
      mode = null;
      other = 0;
      asked = null;
      tier = null;
      outland = null;
      if (!paused && (fresh || !cfg)) setManual(null);
      // Hunts changed while it was off, or before this choice, are not a pick against it.
      if (fresh || !cfg) { switchedAt = 0; lastSlug = null; }
      sent = '';
      tick();
      if (fresh) setTimeout(tick, HOLD + 50);
    },
  };
};
