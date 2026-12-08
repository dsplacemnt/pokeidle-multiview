//! Gentle start, for slower PCs: the accounts' games open one at a time (each after the one
//! before has loaded), and the saved streams after them, one by one, waiting while the PC's CPU
//! is busy. The main window shows once the games have loaded; the streams keep opening behind it
//! ("⏳ n/total" on the top bar).
//!
//! Off by default (Settings → Window). It turns itself on, and stays on, when:
//! - the last start didn't finish (the window never showed or the streams never all reopened:
//!   a crash, a freeze, or the player closing it), told by the `starting` mark left behind;
//! - the PC's CPU stays nearly full for a while during this start (what's left opens slowly);
//! - the player presses "Open more slowly" on the loading screen.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::{AppHandle, Manager};

static ACTIVE: AtomicBool = AtomicBool::new(false);
static MARK: Mutex<Option<PathBuf>> = Mutex::new(None);
static WINDOW_SHOWN: AtomicBool = AtomicBool::new(false);
static STREAMS_DONE: AtomicBool = AtomicBool::new(false);
static FINISHED: AtomicBool = AtomicBool::new(false);
/// Saved streams reopened so far, of how many, while they open behind the shown window.
static OPENED: AtomicUsize = AtomicUsize::new(0);
static TOTAL: AtomicUsize = AtomicUsize::new(0);

/// CPU use (whole PC, %) that counts as full for the automatic switch, and for how long.
const FULL_CPU: f64 = 90.0;
const FULL_FOR: Duration = Duration::from_secs(20);
/// In gentle mode the next page waits while the CPU is above this, up to `MAX_WAIT`.
const BUSY_CPU: f64 = 75.0;
const MAX_WAIT: Duration = Duration::from_secs(20);
/// At least this long between two streams in gentle mode.
const STREAM_GAP: Duration = Duration::from_secs(2);

/// Why gentle start turned itself on, as told in each account's activity log (translated in
/// ui/i18n.js).
pub const WHY_UNFINISHED: &str = "The last start didn't finish: opening more slowly this time (Gentle start, in ⚙ → Window)";
pub const WHY_CPU: &str = "The PC's CPU stayed full while starting: the rest opens more slowly (Gentle start, in ⚙ → Window)";
pub const WHY_BUTTON: &str = "Gentle start turned on from the loading screen (⚙ → Window turns it off)";

pub fn active() -> bool {
    ACTIVE.load(Ordering::SeqCst)
}

/// At startup, before any page opens: whether this start is gentle (`configured` = the setting),
/// and the reason when it turned itself on because the last start didn't finish. Leaves the
/// `starting` mark in `logs_dir`, taken off once this start finishes.
pub fn begin(logs_dir: &Path, configured: bool) -> Option<&'static str> {
    let mark = logs_dir.join("starting");
    let unfinished = mark.exists();
    let _ = std::fs::create_dir_all(logs_dir);
    let _ = std::fs::write(&mark, env!("CARGO_PKG_VERSION"));
    *MARK.lock().unwrap() = Some(mark);
    ACTIVE.store(configured || unfinished, Ordering::SeqCst);
    if unfinished {
        println!("[gentle] the last start didn't finish{}", if configured { "" } else { ": gentle start turned on" });
    } else if configured {
        println!("[gentle] gentle start (setting)");
    }
    (unfinished && !configured).then_some(WHY_UNFINISHED)
}

/// Turns gentle start on for the rest of this start and the next ones (saved in the config),
/// telling every account why. Nothing if it's already on.
pub fn switch_on(app: &AppHandle, why: &'static str) {
    if ACTIVE.swap(true, Ordering::SeqCst) {
        return;
    }
    println!("[gentle] turned on: {why}");
    remember(app, why);
    crate::splash::refresh(app);
}

/// Saves the setting on and puts `why` in every account's activity log.
pub fn remember(app: &AppHandle, why: &'static str) {
    let state = app.state::<Mutex<crate::AppState>>();
    let mut state = state.lock().unwrap();
    state.config.gentle_start = true;
    for id in state.config.slots.iter().map(|s| s.id).collect::<Vec<_>>() {
        crate::log_event(&mut state, id, why);
    }
    crate::save_and_publish(app, &state);
}

/// The main window showed (splash.rs).
pub fn window_shown() {
    WINDOW_SHOWN.store(true, Ordering::SeqCst);
    check_finished();
}

/// Every saved stream is open again (restore_panels).
pub fn streams_done() {
    STREAMS_DONE.store(true, Ordering::SeqCst);
    TOTAL.store(0, Ordering::SeqCst);
    check_finished();
}

fn check_finished() {
    if WINDOW_SHOWN.load(Ordering::SeqCst) && STREAMS_DONE.load(Ordering::SeqCst) && !FINISHED.swap(true, Ordering::SeqCst) {
        if let Some(mark) = MARK.lock().unwrap().as_ref() {
            let _ = std::fs::remove_file(mark);
        }
        println!("[gentle] start finished");
    }
}

pub fn finished() -> bool {
    FINISHED.load(Ordering::SeqCst)
}

/// Streams reopening behind the shown window, for the top bar: (opened, total).
pub fn opening() -> Option<(usize, usize)> {
    let total = TOTAL.load(Ordering::SeqCst);
    (total > 0 && WINDOW_SHOWN.load(Ordering::SeqCst)).then(|| (OPENED.load(Ordering::SeqCst), total))
}

pub fn streams_progress(done: usize, total: usize) {
    OPENED.store(done, Ordering::SeqCst);
    TOTAL.store(if done >= total { 0 } else { total }, Ordering::SeqCst);
}

/// Waits (on a worker thread) while the PC's CPU is busy, up to MAX_WAIT; at least `min`.
pub fn wait_for_cpu(min: Duration) {
    std::thread::sleep(min);
    let started = Instant::now();
    while started.elapsed() < MAX_WAIT && crate::resources::system_cpu().is_some_and(|cpu| cpu >= BUSY_CPU) {
        std::thread::sleep(Duration::from_millis(500));
    }
}

/// In gentle mode, before the next stream opens.
pub fn pace_stream() {
    if active() {
        wait_for_cpu(STREAM_GAP);
    }
}

/// Watches the CPU while a normal start runs: nearly full for FULL_FOR → gentle from now on.
pub fn watch(app: AppHandle) {
    std::thread::spawn(move || {
        let mut full_since: Option<Instant> = None;
        while !finished() && !active() {
            std::thread::sleep(Duration::from_secs(1));
            match crate::resources::system_cpu() {
                Some(cpu) if cpu >= FULL_CPU => {
                    let since = *full_since.get_or_insert_with(Instant::now);
                    if since.elapsed() >= FULL_FOR {
                        switch_on(&app, WHY_CPU);
                    }
                }
                _ => full_since = None,
            }
        }
    });
}

/// The games still to open in gentle mode, in order, and the one being waited for.
static QUEUE: Mutex<Vec<u8>> = Mutex::new(Vec::new());
static WAITING: Mutex<Option<u8>> = Mutex::new(None);
/// A game that doesn't load in this time doesn't hold the others back.
const GAME_TIMEOUT: Duration = Duration::from_secs(60);

/// Gentle mode: the games of `ids` open one at a time (crate::open_slot_game), each once the one
/// before has loaded; after the last, the saved streams (crate::restore_saved_streams).
pub fn queue_games(app: &AppHandle, ids: Vec<u8>) {
    *QUEUE.lock().unwrap() = ids;
    open_next(app);
}

/// A game page finished loading: the next one opens, once the CPU allows.
pub fn game_loaded(app: &AppHandle, id: u8) {
    let mut waiting = WAITING.lock().unwrap();
    if *waiting != Some(id) {
        return;
    }
    *waiting = None;
    drop(waiting);
    let app = app.clone();
    std::thread::spawn(move || {
        wait_for_cpu(Duration::from_secs(3));
        open_next(&app);
    });
}

fn open_next(app: &AppHandle) {
    let next = {
        let mut queue = QUEUE.lock().unwrap();
        if queue.is_empty() { None } else { Some(queue.remove(0)) }
    };
    let Some(id) = next else {
        println!("[gentle] every game is open: the saved streams follow");
        crate::restore_saved_streams(app);
        return;
    };
    *WAITING.lock().unwrap() = Some(id);
    println!("[gentle] opening slot {id}'s game");
    let main = app.clone();
    let _ = app.run_on_main_thread(move || {
        if !crate::open_slot_game(&main, id) {
            // Couldn't open: on to the next one.
            *WAITING.lock().unwrap() = None;
            let app = main.clone();
            std::thread::spawn(move || open_next(&app));
        }
    });
    let app = app.clone();
    std::thread::spawn(move || {
        std::thread::sleep(GAME_TIMEOUT);
        let late = { *WAITING.lock().unwrap() == Some(id) };
        if late {
            println!("[gentle] slot {id}'s game didn't load in {} s: opening the next one", GAME_TIMEOUT.as_secs());
            game_loaded(&app, id);
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_start_that_never_finished_turns_it_on_next_time() {
        let dir = std::env::temp_dir().join(format!("multiview-gentle-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        // First start: nothing left behind, setting off → normal start.
        assert_eq!(begin(&dir, false), None);
        assert!(!active() && dir.join("starting").exists());
        // It never finished (the mark is still there): the next start is gentle, and says why.
        assert_eq!(begin(&dir, false), Some(WHY_UNFINISHED));
        assert!(active());
        // With the setting already on there's nothing to tell.
        assert_eq!(begin(&dir, true), None);
        assert!(active());
        // Once a start finishes, the mark goes.
        window_shown();
        streams_done();
        assert!(finished() && !dir.join("starting").exists());
        assert_eq!(begin(&dir, false), None);
        let _ = std::fs::remove_dir_all(&dir);
    }
}
