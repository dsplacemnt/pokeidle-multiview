//! Team board (the Pokéball button left of ⚙), in the main window over the game area: every
//! account's Pokémon list, as the game pages last reported it (game::mons_reported keeps it in
//! `pokemon/slot-N.json`), weighed with the game's own formulas (ui/team-analysis.js). The
//! game's public data those formulas need (species, move sheets, Megas, branching evolutions)
//! is downloaded from pokeidle.io and kept in `gamedata/`, refreshed once a day; it's handed to
//! the page as text and only ever parsed there, never run.

use std::path::PathBuf;
use std::sync::Mutex;
use std::time::{Duration, SystemTime};

use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

/// The team board's page in the main window (over the game area, like economy mode's screen).
pub const PAGE: &str = "team";

/// The game's public files the analysis reads.
const GAME_FILES: [&str; 7] = [
    "assets/creatures.json",
    "assets/creatures-novos.json",
    "assets/creatures-formas.json",
    "assets/creatures-audit-overrides.json",
    "shared/golpes-planilhas.mjs",
    "shared/megas.mjs",
    "shared/evolucoes-ramificadas.mjs",
];
const REFRESH_AFTER: Duration = Duration::from_secs(24 * 3600);
const MAX_FILE: u64 = 32 * 1024 * 1024;

/// The Pokéball on the top bar (and the board's own ×/Esc): the team board fills the game area
/// in the main window, or goes away. The slots hide meanwhile (and their games fall asleep, see
/// sleeping.rs); an account chip, ECO or + SLOT also close it. Its page is made the first time
/// and kept (hidden) after, so it opens at once and keeps its tab and filters.
/// Async: it may create a webview (see main.rs add_slot).
#[tauri::command]
pub async fn set_team_view(app: AppHandle, on: bool) -> Result<(), String> {
    if on && app.get_webview(PAGE).is_none() {
        let main = app.get_window("main").ok_or("No window")?;
        main.add_child(
            crate::local_page(PAGE, "team.html".into()),
            tauri::LogicalPosition::new(0.0, crate::BAR_HEIGHT),
            tauri::LogicalSize::new(1.0, 1.0),
        )
        .map_err(|e| e.to_string())?
        .hide()
        .map_err(|e| e.to_string())?;
    }
    {
        let state = app.state::<Mutex<crate::AppState>>();
        let mut state = state.lock().unwrap();
        if state.team_view == on {
            return Ok(());
        }
        state.team_view = on;
        if on {
            state.settings_view = false;
        }
        println!("[team] board {}", if on { "shown" } else { "closed" });
    }
    crate::apply_layout(&app).map_err(|e| e.to_string())?;
    // Shown again: its lists and the "2 min ago" times are read anew.
    if on {
        let _ = app.emit_to(PAGE, "team-shown", ());
    }
    let state = app.state::<Mutex<crate::AppState>>();
    crate::publish(&app, &state.lock().unwrap());
    Ok(())
}

#[derive(Serialize)]
pub struct TeamSlot {
    id: u8,
    name: String,
    /// "both" | "game" | "streams"
    mode: &'static str,
    /// The last list the game reported (None: none yet).
    list: Option<serde_json::Value>,
}

fn data_dir(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_local_data_dir().ok()
}

/// Every slot with its saved Pokémon list.
#[tauri::command]
pub async fn get_team_lists(app: AppHandle) -> Vec<TeamSlot> {
    let slots: Vec<(u8, String, &'static str)> = {
        let state = app.state::<Mutex<crate::AppState>>();
        let state = state.lock().unwrap();
        state
            .config
            .slots
            .iter()
            .map(|s| {
                let mode = match s.mode() {
                    crate::config::SlotMode::Both => "both",
                    crate::config::SlotMode::Game => "game",
                    crate::config::SlotMode::Streams => "streams",
                };
                (s.id, s.name.clone().unwrap_or_else(|| format!("Slot {}", s.id)), mode)
            })
            .collect()
    };
    let dir = data_dir(&app).map(|d| d.join("pokemon"));
    slots
        .into_iter()
        .map(|(id, name, mode)| {
            let list = dir
                .as_ref()
                .and_then(|d| std::fs::read_to_string(d.join(format!("slot-{id}.json"))).ok())
                .and_then(|t| serde_json::from_str(&t).ok());
            TeamSlot { id, name, mode, list }
        })
        .collect()
}

#[derive(Serialize)]
pub struct GameData {
    /// Path (as in GAME_FILES) → the file's text.
    files: std::collections::HashMap<String, String>,
    /// Files that couldn't be downloaded and have no saved copy.
    missing: Vec<String>,
    /// Some file is an old copy (no internet when it was due).
    stale: bool,
}

/// The game's public data for the analysis: the saved copy when it's less than a day old,
/// otherwise downloaded again (an older copy is used when the download fails).
#[tauri::command]
pub async fn get_game_data(app: AppHandle, refresh: Option<bool>) -> Result<GameData, String> {
    let dir = data_dir(&app).ok_or("No data folder")?.join("gamedata");
    let force = refresh.unwrap_or(false);
    tauri::async_runtime::spawn_blocking(move || load_game_data(&dir, force)).await.map_err(|e| e.to_string())
}

fn load_game_data(dir: &PathBuf, force: bool) -> GameData {
    let _ = std::fs::create_dir_all(dir);
    let results = crate::net::check_all(&GAME_FILES, |rel| {
        let file = dir.join(rel.replace('/', "_"));
        let age = std::fs::metadata(&file).and_then(|m| m.modified()).ok().and_then(|t| SystemTime::now().duration_since(t).ok());
        let fresh = !force && age.is_some_and(|a| a < REFRESH_AFTER);
        if !fresh {
            match download(rel) {
                Ok(text) => {
                    let _ = std::fs::write(&file, &text);
                    return (rel.to_string(), Some(text), false);
                }
                Err(e) => println!("[team] couldn't download {rel}: {e}"),
            }
        }
        let saved = std::fs::read_to_string(&file).ok();
        let stale = !fresh && saved.is_some();
        (rel.to_string(), saved, stale)
    });
    let mut data = GameData { files: Default::default(), missing: Vec::new(), stale: false };
    for (rel, text, stale) in results {
        data.stale |= stale;
        match text {
            Some(t) => {
                data.files.insert(rel, t);
            }
            None => data.missing.push(rel),
        }
    }
    data
}

fn download(rel: &str) -> Result<String, String> {
    crate::net::agent()
        .get(&format!("https://pokeidle.io/{rel}"))
        .header("User-Agent", crate::net::USER_AGENT)
        .call()
        .map_err(|e| e.to_string())?
        .body_mut()
        .with_config()
        .limit(MAX_FILE)
        .read_to_string()
        .map_err(|e| e.to_string())
}

/// Slot `id` closed (or its number is taken by a new account): its saved list goes, so the
/// next account in that slot never shows the old one's Pokémon. A slot that only changes mode
/// keeps it (same account).
pub fn forget_list(app: &AppHandle, id: u8) {
    let Some(path) = data_dir(app).map(|d| d.join("pokemon").join(format!("slot-{id}.json"))) else { return };
    match std::fs::remove_file(&path) {
        Ok(()) => list_saved(app, id),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {}
        Err(e) => println!("[team] couldn't delete {}: {e}", path.display()),
    }
}

/// The Pokémon sprites (look → where it is on the game's sprite sheet, see game.rs), saved so
/// the board has icons even for a list whose game isn't open now.
fn sprites_file(app: &AppHandle) -> Option<PathBuf> {
    data_dir(app).map(|d| d.join("pokemon").join("sprites.json"))
}

fn saved_sprites(app: &AppHandle) -> serde_json::Map<String, serde_json::Value> {
    sprites_file(app)
        .and_then(|p| std::fs::read_to_string(p).ok())
        .and_then(|t| serde_json::from_str(&t).ok())
        .unwrap_or_default()
}

/// The sprites for the board's icons: the saved ones, with what the game pages reported since
/// the app started on top.
#[tauri::command]
pub async fn get_team_sprites(app: AppHandle) -> serde_json::Map<String, serde_json::Value> {
    let mut all = {
        let app = app.clone();
        tauri::async_runtime::spawn_blocking(move || saved_sprites(&app)).await.unwrap_or_default()
    };
    let state = app.state::<Mutex<crate::AppState>>();
    for (look, sprite) in &state.lock().unwrap().sprites {
        all.insert(look.to_string(), sprite.clone());
    }
    all
}

/// A game page reported a sprite that's new (game::sprite_reported): saved with the others, and
/// the board picks it up. Off the UI thread.
pub fn sprites_changed(app: &AppHandle, sprites: std::collections::HashMap<u32, serde_json::Value>) {
    let app = app.clone();
    std::thread::spawn(move || {
        let Some(path) = sprites_file(&app) else { return };
        let mut all = saved_sprites(&app);
        for (look, sprite) in sprites {
            all.insert(look.to_string(), sprite);
        }
        let written = path
            .parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|_| std::fs::write(&path, serde_json::Value::Object(all).to_string()));
        if let Err(e) = written {
            println!("[team] couldn't save {}: {e}", path.display());
        }
        let _ = app.emit_to(PAGE, "team-sprites", ());
    });
}

/// A slot's list was just saved: the open window reloads it.
pub fn list_saved(app: &AppHandle, id: u8) {
    let _ = app.emit_to(PAGE, "team-list", id);
}
