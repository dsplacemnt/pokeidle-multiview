//! Games nobody sees go to sleep: the game's own ULTRA Battery Saver (nothing on its page is
//! drawn; see `__multiviewEco` in game-watch.js) plus WebView2's low memory level. The hunt
//! keeps running on the game's server and the page keeps reporting, so nothing is lost.
//!
//! A game is out of sight when its slot isn't the one on screen, a stream is in front of it,
//! economy mode or the team board or Settings is on, or the window is away (minimized or in the tray). It falls asleep after
//! `DELAY` out of sight (at once in economy mode), so a quick look at another account doesn't
//! make games rebuild their screens back and forth, and wakes as soon as it shows again: only
//! one game is ever on screen, so only one wakes at a time.

use std::collections::{HashMap, HashSet};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};

use crate::{native, slot_label, AppState};

/// How long a game stays awake out of sight before it sleeps.
const DELAY: Duration = Duration::from_secs(5);
/// How often the clock checks (sleeps that came due, the window going away).
const TICK: Duration = Duration::from_secs(1);

#[derive(Default)]
struct Sleepers {
    /// Games told to sleep (and not woken since).
    asleep: HashSet<u8>,
    /// Since when each awake game has been out of sight.
    hidden_since: HashMap<u8, Instant>,
}

static SLEEPERS: Mutex<Option<Sleepers>> = Mutex::new(None);

/// Whether slot `id`'s game is out of sight now. None = no game in that slot (streams only).
fn out_of_sight(state: &AppState, id: u8, away: bool) -> Option<bool> {
    let slot = state.config.slots.iter().find(|s| s.id == id)?;
    if slot.streams_only {
        return None;
    }
    // A stream page in front of the game (the game is the front when none is set).
    let behind = state.panels.get(&id).and_then(|p| p.front.as_ref()).is_some_and(|f| *f != slot_label(id));
    Some(state.config.economy || state.board_on() || away || state.config.focus != Some(id) || behind)
}

/// Puts the games that are out of sight to sleep (when due) and wakes the ones that show.
/// Called after every layout change and by the clock; never call it with the state locked.
pub fn update(app: &AppHandle) {
    let away = crate::away::is_away();
    let (games, economy) = {
        let state = app.state::<Mutex<AppState>>();
        let state = state.lock().unwrap();
        let games: Vec<(u8, bool)> = state
            .config
            .slots
            .iter()
            .filter_map(|s| out_of_sight(&state, s.id, away).map(|hidden| (s.id, hidden)))
            .collect();
        (games, state.config.economy)
    };
    let (mut to_sleep, mut to_wake) = (Vec::new(), Vec::new());
    {
        let mut sleepers = SLEEPERS.lock().unwrap();
        let s = sleepers.get_or_insert_with(Sleepers::default);
        // Slots closed (or turned streams only) are forgotten.
        s.asleep.retain(|id| games.iter().any(|(g, _)| g == id));
        s.hidden_since.retain(|id, _| games.iter().any(|(g, _)| g == id));
        for (id, hidden) in games {
            if hidden {
                let since = *s.hidden_since.entry(id).or_insert_with(Instant::now);
                if !s.asleep.contains(&id) && (economy || since.elapsed() >= DELAY) {
                    s.asleep.insert(id);
                    to_sleep.push(id);
                }
            } else {
                s.hidden_since.remove(&id);
                if s.asleep.remove(&id) {
                    to_wake.push(id);
                }
            }
        }
    }
    for id in to_wake {
        set(app, id, false, "on screen, awake");
    }
    for id in to_sleep {
        set(app, id, true, "out of sight, asleep");
    }
}

fn set(app: &AppHandle, id: u8, asleep: bool, why: &str) {
    println!("[sleep] slot {id}: {why}");
    crate::sync_game_economy(app, id, asleep);
    if let Some(game) = app.get_webview(&slot_label(id)) {
        native::set_low_memory(&game, asleep && std::env::var_os("MULTIVIEW_NORMAL_MEMORY").is_none());
    }
}

/// A game page (re)loaded: it starts awake, so it's told again whether it should sleep (and
/// one left asleep by a crash wakes: the script only undoes what the app turned on).
pub fn page_loaded(app: &AppHandle, id: u8) {
    let asleep = SLEEPERS.lock().unwrap().as_ref().is_some_and(|s| s.asleep.contains(&id));
    set(app, id, asleep, if asleep { "page loaded, back to sleep" } else { "page loaded, awake" });
}

/// The game page of slot `id` reported its Battery Saver ("[multiview-eco] {…}"): logged only.
pub fn reported(id: u8, json: &str) {
    let v: serde_json::Value = serde_json::from_str(json).unwrap_or_default();
    println!(
        "[sleep] slot {id}: {} (scene: {}, ultra: {})",
        if v["on"].as_bool().unwrap_or(false) { "battery saver on" } else { "battery saver off" },
        v["eco"].as_str().unwrap_or("?"),
        v["ultra"].as_str().unwrap_or("?")
    );
}

/// The clock: sleeps that came due and the window going away or coming back.
pub fn start(app: &AppHandle) {
    let app = app.clone();
    std::thread::spawn(move || {
        let mut was_away = false;
        loop {
            std::thread::sleep(TICK);
            update(&app);
            // The window is back: the rest screen, left alone meanwhile, gets the state.
            let away = crate::away::is_away();
            if was_away && !away {
                let state = app.state::<Mutex<AppState>>();
                crate::publish(&app, &state.lock().unwrap());
            }
            was_away = away;
        }
    });
}
