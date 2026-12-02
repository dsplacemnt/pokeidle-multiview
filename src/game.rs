//! What the game pages report about themselves besides the hunt numbers (see game-watch.js):
//! whether each account's game is still connected, and the Pokémon sprites the panel draws.
//!
//! An account can drop out of the game without anything on screen saying so: it logged in on
//! another device or browser (the game closes the connection with code 4001 and doesn't come
//! back), the connection fell and didn't come back, or the page has no game session at all.
//! Each of those becomes a warning on the slot's header, in economy mode and in the panel,
//! with a button that reloads the game.

use std::collections::HashMap;
use std::sync::Mutex;
use std::time::Duration;

use serde::Deserialize;
use tauri::{AppHandle, Manager};

/// The game closes the connection with this code when the account logs in somewhere else.
const CLOSED_ELSEWHERE: u16 = 4001;
/// A connection that stays down this long (the game reconnects by itself after short drops).
const DOWN_FOR: i64 = 60_000;
/// A game page that says nothing for this long has stopped: it crashed, froze or its browser
/// closed (game-watch.js says it's alive every minute; a hidden page's timers may run late).
const SILENT_FOR: i64 = 5 * 60_000;
const STOPPED: &str = "The game stopped responding";
const BACK: &str = "Game connected again";

/// The issue each slot was last said to have (for the activity log: only changes go there).
static SAID: Mutex<Option<HashMap<u8, &'static str>>> = Mutex::new(None);

/// The last report of a slot's game page.
#[derive(Deserialize, Clone, Copy, Default, Debug)]
pub struct GameConn {
    /// The game's socket is connected (None until it first tried).
    pub open: Option<bool>,
    /// How the socket last closed.
    pub code: Option<u16>,
    /// The page holds a game session.
    pub session: Option<bool>,
    /// When this report came (PC clock, ms).
    #[serde(skip)]
    pub at: i64,
    /// When the page last said anything at all (PC clock, ms; 0 = not watched).
    #[serde(skip)]
    pub seen: i64,
}

/// What is wrong with an account's game, if anything. The texts are English keys that the
/// pages translate (ui/i18n.js).
pub fn issue(conn: &GameConn, now: i64) -> Option<&'static str> {
    // A silent page's last report no longer says anything.
    if conn.seen > 0 && now - conn.seen >= SILENT_FOR {
        return Some(STOPPED);
    }
    if conn.session == Some(false) {
        return Some("Not logged in to the game");
    }
    if conn.open == Some(false) {
        if conn.code == Some(CLOSED_ELSEWHERE) {
            return Some("Logged in somewhere else: this game was disconnected");
        }
        if now - conn.at >= DOWN_FOR {
            return Some("The game lost its connection");
        }
    }
    None
}

/// Each account's game problem, for the pages: slot → text.
pub fn issues(state: &crate::AppState) -> HashMap<u8, String> {
    let now = crate::now_ms();
    state
        .game_conn
        .iter()
        .filter_map(|(id, c)| issue(c, now).map(|text| (*id, text.to_string())))
        .collect()
}

/// "[multiview-conn] {…}" from a game page.
pub fn conn_reported(app: &AppHandle, id: u8, json: &str) {
    let Ok(mut conn) = serde_json::from_str::<GameConn>(json) else { return };
    conn.at = crate::now_ms();
    conn.seen = conn.at;
    let state = app.state::<Mutex<crate::AppState>>();
    let mut state = state.lock().unwrap();
    // A closed socket that was already closed keeps its first time (the 60 s count from then).
    if let Some(old) = state.game_conn.get(&id) {
        if old.open == Some(false) && conn.open == Some(false) {
            conn.at = old.at;
        }
    }
    state.game_conn.insert(id, conn);
    refresh(&mut state);
    crate::publish(app, &state);
}

/// Any report from slot `id`'s game page: it's alive. Called on the UI thread, before the
/// report itself is handled.
pub fn seen(app: &AppHandle, id: u8) {
    let state = app.state::<Mutex<crate::AppState>>();
    let mut state = state.lock().unwrap();
    let conn = state.game_conn.entry(id).or_default();
    let was_silent = issue(conn, crate::now_ms()) == Some(STOPPED);
    conn.seen = crate::now_ms();
    if was_silent && refresh(&mut state) {
        crate::publish(app, &state);
    }
}

/// A game page was just created: it has to say something within SILENT_FOR (one that never
/// loads, or whose browser died at once, is shown as stopped).
pub fn expect(state: &mut crate::AppState, id: u8) {
    forget(state, id);
    state.game_conn.insert(id, GameConn { seen: crate::now_ms(), ..Default::default() });
}

/// Slot `id`'s game page died for good (its browser process closed, or it kept crashing and
/// isn't reloaded any more): shown as stopped now, without waiting for the silence.
pub fn page_died(app: &AppHandle, id: u8) {
    let app = app.clone();
    // Off the UI thread (WebView2 events arrive there).
    std::thread::spawn(move || {
        let state = app.state::<Mutex<crate::AppState>>();
        let mut state = state.lock().unwrap();
        state.game_conn.entry(id).or_default().seen = 1;
        refresh(&mut state);
        crate::publish(&app, &state);
    });
}

/// Whether slot `id`'s game page has stopped (silent or dead): ⟳ then makes a new page, as a
/// reload can't reach a page whose browser is gone.
pub fn stopped(state: &crate::AppState, id: u8) -> bool {
    state.game_conn.get(&id).and_then(|c| issue(c, crate::now_ms())) == Some(STOPPED)
}

/// Writes the accounts whose game issue changed to their activity log and tells Discord.
/// Returns whether anything changed (the caller publishes).
fn refresh(state: &mut crate::AppState) -> bool {
    let now = crate::now_ms();
    let current: HashMap<u8, &'static str> =
        state.game_conn.iter().filter_map(|(id, c)| issue(c, now).map(|text| (*id, text))).collect();
    let changes: Vec<(u8, &'static str)> = {
        let mut said = SAID.lock().unwrap();
        let said = said.get_or_insert_with(HashMap::new);
        let mut changes = Vec::new();
        for (id, text) in &current {
            if said.get(id) != Some(text) {
                changes.push((*id, *text));
            }
        }
        for id in said.keys() {
            if !current.contains_key(id) {
                changes.push((*id, BACK));
            }
        }
        *said = current;
        changes
    };
    for (id, text) in &changes {
        println!("[game] slot {id}: {text}");
        crate::log_event(state, *id, *text);
    }
    crate::discord::check_games(state);
    !changes.is_empty()
}

/// Every 10 s: connections down long enough and pages gone silent show up without waiting for
/// a report that won't come.
pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(10));
        let state = app.state::<Mutex<crate::AppState>>();
        let mut state = state.lock().unwrap();
        if refresh(&mut state) {
            crate::publish(&app, &state);
        }
    });
}

/// A game page was reloaded or closed: its old report no longer says anything (nor is a
/// change from it written to the log).
pub fn forget(state: &mut crate::AppState, id: u8) {
    state.game_conn.remove(&id);
    if let Some(said) = SAID.lock().unwrap().as_mut() {
        said.remove(&id);
    }
}

/// "[multiview-sprite] {"look":…,"src":…,"x":…,"y":…,"w":…,"h":…}": where a Pokémon's first
/// frame is on the game's sprite sheet. Kept for all accounts (looks are the same everywhere).
pub fn sprite_reported(app: &AppHandle, json: &str) {
    #[derive(Deserialize)]
    struct Report {
        look: u32,
        src: String,
        x: u32,
        y: u32,
        w: u32,
        h: u32,
        /// Where the drawing is inside the frame ([x, y, w, h] on the sheet), for centring the
        /// small minis on the Pokémon itself.
        #[serde(default)]
        trim: Option<[u32; 4]>,
    }
    let Ok(r) = serde_json::from_str::<Report>(json) else { return };
    // Only the game's own images.
    if !r.src.starts_with("https://pokeidle.io/") || r.w == 0 || r.h == 0 || r.w > 512 || r.h > 512 {
        return;
    }
    // A trim has to lie inside the frame.
    let trim = r.trim.filter(|t| {
        t[2] > 0 && t[3] > 0 && t[0] >= r.x && t[1] >= r.y && t[0] + t[2] <= r.x + r.w && t[1] + t[3] <= r.y + r.h
    });
    let sprite = serde_json::json!({ "src": r.src, "x": r.x, "y": r.y, "w": r.w, "h": r.h, "trim": trim });
    let state = app.state::<Mutex<crate::AppState>>();
    let mut state = state.lock().unwrap();
    let changed = state.sprites.get(&r.look) != Some(&sprite);
    state.sprites.insert(r.look, sprite);
    crate::publish(app, &state);
    // A new one is kept on disk too: the team board shows icons for lists whose game isn't open.
    if changed {
        crate::team::sprites_changed(app, state.sprites.clone());
    }
}

/// "[multiview-mons] i/n …": piece i of n of `{"activeId":…,"mons":[…],"collection":[…]}`, the
/// account's whole Pokémon list as the game sends it and the ids in its Collection ★ (page
/// titles get cut, so it comes in pieces). Once all pieces are in, written as is to
/// `pokemon/slot-N.json` in the app's data folder (with the slot's name and when), read by the
/// Team analysis window (team.rs).
pub fn mons_reported(app: &AppHandle, id: u8, piece: &str) {
    static PIECES: Mutex<Option<HashMap<u8, Vec<String>>>> = Mutex::new(None);
    let Some((head, text)) = piece.split_once(' ') else { return };
    let Some((i, n)) = head.split_once('/') else { return };
    let (Ok(i), Ok(n)) = (i.parse::<usize>(), n.parse::<usize>()) else { return };
    if i == 0 || i > n || n > 500 {
        return;
    }
    let json = {
        let mut all = PIECES.lock().unwrap();
        let parts = all.get_or_insert_with(HashMap::new).entry(id).or_default();
        // A first piece starts over (a list cut short by a reload is dropped).
        if i == 1 {
            parts.clear();
        }
        if parts.len() != i - 1 {
            parts.clear();
            return;
        }
        parts.push(text.to_string());
        if i < n {
            return;
        }
        std::mem::take(parts).concat()
    };
    let Ok(mut value) = serde_json::from_str::<serde_json::Value>(&json) else {
        println!("[game] slot {id}: Pokémon list didn't parse");
        return;
    };
    if !value.get("mons").is_some_and(|m| m.is_array()) {
        return;
    }
    let name = {
        let state = app.state::<Mutex<crate::AppState>>();
        let state = state.lock().unwrap();
        state.config.slots.iter().find(|s| s.id == id).and_then(|s| s.name.clone())
    };
    let at = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0);
    value["slot"] = id.into();
    value["name"] = name.unwrap_or_else(|| format!("Slot {id}")).into();
    value["at"] = at.into();
    let Ok(dir) = app.path().app_local_data_dir().map(|d| d.join("pokemon")) else { return };
    let Ok(text) = serde_json::to_string_pretty(&value) else { return };
    let path = dir.join(format!("slot-{id}.json"));
    // Off the UI thread (title reports arrive there).
    let app = app.clone();
    std::thread::spawn(move || match std::fs::create_dir_all(&dir).and_then(|_| std::fs::write(&path, text)) {
        Ok(()) => crate::team::list_saved(&app, id),
        Err(e) => println!("[game] couldn't save {}: {e}", path.display()),
    });
}
#[cfg(test)]
mod tests {
    use super::*;

    fn conn(open: Option<bool>, code: Option<u16>, session: Option<bool>, at: i64) -> GameConn {
        GameConn { open, code, session, at, seen: 0 }
    }

    #[test]
    fn a_silent_page_has_stopped() {
        let mut c = conn(Some(true), None, Some(true), 0);
        c.seen = 1_000;
        assert_eq!(issue(&c, 1_000 + 4 * 60_000), None);
        assert_eq!(issue(&c, 1_000 + SILENT_FOR), Some(STOPPED));
        // Not watched (seen 0): never silent.
        c.seen = 0;
        assert_eq!(issue(&c, 10 * SILENT_FOR), None);
    }

    #[test]
    fn issues_need_a_real_problem() {
        assert_eq!(issue(&conn(Some(true), None, Some(true), 0), 1_000_000), None);
        assert_eq!(issue(&conn(None, None, None, 0), 1_000_000), None);
        // A short drop: the game reconnects by itself.
        assert_eq!(issue(&conn(Some(false), Some(1006), Some(true), 0), 30_000), None);
        assert_eq!(issue(&conn(Some(false), Some(1006), Some(true), 0), 61_000), Some("The game lost its connection"));
        // Logged in elsewhere: right away.
        assert!(issue(&conn(Some(false), Some(4001), Some(true), 0), 1).unwrap().starts_with("Logged in somewhere else"));
        // No session wins over the rest.
        assert_eq!(issue(&conn(Some(false), Some(4001), Some(false), 0), 1), Some("Not logged in to the game"));
    }
}
