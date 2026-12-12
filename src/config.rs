//! Persisted settings: slots (name, mute, streams, bonus), layout, tray, stream automation and
//! comfort options.

use std::path::Path;

use serde::{Deserialize, Serialize};

pub const MAX_SLOTS: u8 = 4;
/// Twitch (or Kick) pages one slot may keep running at once.
pub const MAX_PAGES_PER_PLATFORM: usize = 8;

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Hash)]
#[serde(rename_all = "lowercase")]
pub enum Platform {
    Twitch,
    Kick,
}

/// A Twitch/Kick page that was running in a slot, reopened (hidden, muted) at startup.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct SavedPanel {
    pub platform: Platform,
    pub url: String,
}

/// A PokeIdle bonus bought with channel points on Kick and Twitch (the channels' "Bônus +15% …"
/// rewards).
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Bonus {
    /// "Bônus +15% XP PokeIdle"
    Xp,
    /// "Bônus de +15% Capture Boost"
    Capture,
    /// "Bônus de +15% Secret Lure"
    Lure,
}

/// One value for each platform (e.g. the bonus each one redeems).
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
pub struct PerPlatform<T> {
    #[serde(default)]
    pub twitch: T,
    #[serde(default)]
    pub kick: T,
}

impl<T: Copy + Default + PartialEq> PerPlatform<T> {
    pub fn both(value: T) -> PerPlatform<T> {
        PerPlatform { twitch: value, kick: value }
    }

    pub fn get(&self, platform: Platform) -> T {
        match platform {
            Platform::Twitch => self.twitch,
            Platform::Kick => self.kick,
        }
    }

    pub fn set(&mut self, platform: Platform, value: T) {
        match platform {
            Platform::Twitch => self.twitch = value,
            Platform::Kick => self.kick = value,
        }
    }

    pub fn is_default(&self) -> bool {
        *self == PerPlatform::default()
    }
}

/// The fixed bonus of each platform. Files from before the split hold one bonus (or null) for
/// both: `"bonus":"capture"` (or `"kick_bonus"`) loads as Capture on Twitch and on Kick.
fn bonus_per_platform<'de, D: serde::Deserializer<'de>>(d: D) -> Result<PerPlatform<Option<Bonus>>, D::Error> {
    #[derive(Deserialize)]
    #[serde(untagged)]
    enum Saved {
        Each(PerPlatform<Option<Bonus>>),
        Both(Option<Bonus>),
    }
    Ok(match Saved::deserialize(d)? {
        Saved::Each(each) => each,
        Saved::Both(bonus) => PerPlatform::both(bonus),
    })
}

/// One redeem goal: keep at least `hours` of this bonus running.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct Goal {
    pub bonus: Bonus,
    pub hours: u16,
}

/// What an account does with its points once every goal is met.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "snake_case")]
pub enum WhenMet {
    /// Keep the points for when a goal runs low again.
    #[default]
    Save,
    /// Keep buying the last goal's bonus.
    KeepLast,
}

/// An account's redeem goals, in order: the first one not met is what gets bought.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq, Eq, Default)]
pub struct Goals {
    #[serde(default)]
    pub list: Vec<Goal>,
    #[serde(default)]
    pub when_met: WhenMet,
    /// Platforms where the goals buy nothing (the points there are kept).
    #[serde(default, skip_serializing_if = "PerPlatform::is_default")]
    pub off: PerPlatform<bool>,
}

/// At most this many channels in the Kick priority list.
pub const MAX_KICK_PRIORITY: usize = 30;

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct SlotConfig {
    pub id: u8,
    /// The game page's zoom. No longer adjustable (the controls were removed to give the
    /// header room) and not applied: kept so files from older versions still load.
    #[serde(default = "full_zoom")]
    pub zoom: f64,
    /// Shown on the slot's chip; None = "Slot N".
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub name: Option<String>,
    /// The game page's sound is off (its Twitch/Kick pages are muted anyway when hidden).
    #[serde(default)]
    pub muted: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub panels: Vec<SavedPanel>,
    /// The bonus this account redeems automatically with its channel points, chosen per
    /// platform; None = off there. ("kick_bonus" is the name it had while it was Kick only.)
    #[serde(default, alias = "kick_bonus", deserialize_with = "bonus_per_platform", skip_serializing_if = "PerPlatform::is_default")]
    pub bonus: PerPlatform<Option<Bonus>>,
    /// Redeem goals instead of the fixed `bonus` (Some = goals mode); see goals.rs.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub goals: Option<Goals>,
    /// "Streams only": this account's game runs on another computer (one game connection per
    /// account: opening it here would log the other one out). The slot keeps its session and
    /// runs only its Twitch/Kick streams, chests and redeems; a light page of the app's own
    /// takes the game's place.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub streams_only: bool,
    /// "Game only": the account plays here but runs no Twitch/Kick streams (no lives, chests or
    /// redeems); the game's own bonuses still show. Never set together with `streams_only`.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub game_only: bool,
    /// Switches hunts by the account's XP bonus (scripts/auto-hunt.js); None = never set up.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub auto_hunt: Option<AutoHunt>,
}

/// The player's rules: where to hunt with the XP bonus at `pct` or more, and where below it.
/// Kept while it's off. No % chosen = it does nothing.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct AutoHunt {
    pub on: bool,
    #[serde(default)]
    pub pct: Option<u16>,
    #[serde(default)]
    pub of: XpOf,
    #[serde(default = "best_xp")]
    pub above: HuntRule,
    #[serde(default = "outland_kills")]
    pub below: HuntRule,
}

impl AutoHunt {
    pub fn clamped(self) -> AutoHunt {
        // It only turns on with a % chosen.
        AutoHunt { on: self.on && self.pct.is_some(), pct: self.pct.map(|p| p.clamp(1, 2000)), ..self }
    }

    /// What a change from Settings leaves: while it's on the rules are locked (turn it off first).
    pub fn changed(self, next: AutoHunt) -> AutoHunt {
        if self.on { AutoHunt { on: next.on, ..self } } else { next }.clamped()
    }
}

/// The hunt with the most of `goal` per hour, in `region`.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
pub struct HuntRule {
    pub goal: HuntGoal,
    pub region: Region,
}

fn best_xp() -> HuntRule {
    HuntRule { goal: HuntGoal::Xp, region: Region::Any }
}

fn outland_kills() -> HuntRule {
    HuntRule { goal: HuntGoal::Kills, region: Region::Outland }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum HuntGoal {
    Xp,
    Kills,
    Gold,
    /// Leave the account where it is.
    Stay,
}

/// The tabs of the game's map.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum Region {
    Any,
    Kanto,
    Outland,
    Johto,
    Hoenn,
    Sinnoh,
    Unova,
    Kalos,
    Alola,
    Galar,
    Paldea,
}

/// Which XP bonus counts: the game has one for the trainer and one for the Pokémon.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum XpOf {
    #[default]
    Trainer,
    Pokemon,
}

fn full_zoom() -> f64 {
    1.0
}

impl SlotConfig {
    pub fn new(id: u8) -> SlotConfig {
        SlotConfig {
            id,
            zoom: 1.0,
            name: None,
            muted: false,
            panels: Vec::new(),
            bonus: PerPlatform::default(),
            goals: None,
            streams_only: false,
            game_only: false,
            auto_hunt: None,
        }
    }

    pub fn mode(&self) -> SlotMode {
        if self.streams_only {
            SlotMode::Streams
        } else if self.game_only {
            SlotMode::Game
        } else {
            SlotMode::Both
        }
    }

    pub fn set_mode(&mut self, mode: SlotMode) {
        self.streams_only = mode == SlotMode::Streams;
        self.game_only = mode == SlotMode::Game;
    }

    /// The slot runs Twitch/Kick streams (every mode but "game only").
    pub fn runs_streams(&self) -> bool {
        self.mode() != SlotMode::Game
    }
}

/// What a slot runs: the game and its streams (the usual), only the game, or only the streams
/// (the game runs on another computer; see streams_only.rs).
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
#[serde(rename_all = "lowercase")]
pub enum SlotMode {
    #[default]
    Both,
    Game,
    Streams,
}

/// The game's partner channels as of 2026-12-01 plus the ones that had just left it (surskity
/// on Kick, surskity11 on Twitch): where nothing is saved yet (a config from before the app
/// remembered them), the first list the game announces is compared with this one, so a
/// partner that left before the update leaves everyone's priority list too.
fn starting_partners() -> std::collections::HashMap<Platform, Vec<String>> {
    let list = |names: &[&str]| names.iter().map(|s| s.to_string()).collect::<Vec<String>>();
    std::collections::HashMap::from([
        (
            Platform::Kick,
            list(&[
                "axt", "biscoitao", "brtt", "clovaobengalalol", "cogu", "daniels", "denissnider", "dersin2k",
                "faturetosl", "fnblol", "guaxilol1", "kennzy", "luccatv", "matta", "mecmeno", "ookina8",
                "patopapao2", "revolta", "rodil", "surskity", "techzz", "tftoddy", "yetz", "yoda",
            ]),
        ),
        (
            Platform::Twitch,
            list(&[
                "axtlol", "biscoitao", "brtt", "clovaobengala", "cogu", "daniels", "denissnidertv", "dersin2k",
                "faturetosl", "fnblol9", "guaxilol1", "kennzy", "luccatv", "matta", "mecmeno", "ookina",
                "patopapao", "revolta", "rodil", "surskity11", "techzz", "tftoddy", "yetz",
            ]),
        ),
    ])
}

/// Cleans the Twitch priority list: logins or links become lowercase logins, invalid and
/// repeated entries are dropped, at most MAX_KICK_PRIORITY are kept.
pub fn clean_twitch_priority(raw: &[String]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for entry in raw {
        let entry = entry.trim();
        let login = entry
            .rsplit_once("twitch.tv/")
            .map_or(entry, |(_, rest)| rest)
            .trim_start_matches('@')
            .split(['/', '?', '#'])
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        let valid = (4..=25).contains(&login.len())
            && login.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_');
        if valid && !out.contains(&login) {
            out.push(login);
        }
        if out.len() == MAX_KICK_PRIORITY {
            break;
        }
    }
    out
}

/// Twitch lives each account keeps open while the Twitch priority list is in use: 1 to 8.
pub const DEFAULT_TWITCH_LIVES: u8 = 4;
/// Kick channels each account keeps open while the priority list is in use: 2 by default and
/// at most, since Kick only pays channel points for 2 lives at a time per account (1 is lighter).
pub const DEFAULT_KICK_LIVES: u8 = 2;
pub const MAX_KICK_LIVES: u8 = 2;

/// Cleans the Kick priority list typed by the user: channel names or links become lowercase
/// slugs, invalid and repeated entries are dropped, at most MAX_KICK_PRIORITY are kept.
pub fn clean_kick_priority(raw: &[String]) -> Vec<String> {
    let mut out: Vec<String> = Vec::new();
    for entry in raw {
        let entry = entry.trim();
        let slug = entry
            .rsplit_once("kick.com/")
            .map_or(entry, |(_, rest)| rest)
            .trim_start_matches('@')
            .split(['/', '?', '#'])
            .next()
            .unwrap_or("")
            .to_ascii_lowercase();
        let valid = (3..=25).contains(&slug.len())
            && slug.bytes().all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'_' || b == b'-');
        if valid && !out.contains(&slug) {
            out.push(slug);
        }
        if out.len() == MAX_KICK_PRIORITY {
            break;
        }
    }
    out
}

pub const MAX_NAME_CHARS: usize = 40;

/// Normalizes a slot name typed by the user: trimmed, at most 40 characters, empty = default.
pub fn clean_name(raw: &str) -> Option<String> {
    let name: String = raw.trim().chars().take(MAX_NAME_CHARS).collect();
    let name = name.trim().to_string();
    (!name.is_empty()).then_some(name)
}

/// Allowed auto-reload intervals in minutes; 0 = off.
pub const AUTO_RELOAD_OPTIONS: [u32; 8] = [0, 15, 30, 60, 180, 360, 720, 1440];

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Config {
    #[serde(default)]
    pub slots: Vec<SlotConfig>,
    /// The slot on screen (one at a time; the others are hidden and keep running). Always one
    /// of `slots` while there are any (see `fix_focus`); None only with no slots.
    #[serde(default)]
    pub focus: Option<u8>,
    /// Keep Windows from sleeping while background streams run.
    #[serde(default = "enabled")]
    pub keep_awake: bool,
    /// Reload every game page this often (minutes); 0 = off.
    #[serde(default)]
    pub auto_reload_minutes: u32,
    /// × hides the window to the tray (streams keep running); "Quit" in the tray menu exits.
    #[serde(default = "enabled")]
    pub close_to_tray: bool,
    /// Minimizing hides the window to the tray instead of the taskbar (off by default: only
    /// closing goes to the tray).
    #[serde(default)]
    pub minimize_to_tray: bool,
    /// The top toolbar is hidden to give the slots more room; a button in the top-left slot's
    /// header brings it back.
    #[serde(default)]
    pub toolbar_hidden: bool,
    /// Kick pages running in the background are trimmed (no chat or sidebars, lowest quality,
    /// small size), like Twitch's light player. Can be turned off if a channel stops counting.
    #[serde(default = "enabled")]
    pub light_kick_background: bool,
    /// Kick channels in priority order. While not empty, every slot keeps the
    /// `kick_lives_per_slot` highest ones that are live open and closes its other Kick channels.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub kick_priority: Vec<String>,
    /// 1 or 2 (MAX_KICK_LIVES): Kick only pays channel points for 2 lives at a time per account.
    #[serde(default = "default_kick_lives")]
    pub kick_lives_per_slot: u8,
    /// Twitch channels in priority order. While not empty, every slot keeps the
    /// `twitch_lives_per_slot` highest ones that are live open and closes its other Twitch
    /// channels (Twitch has no 2-stream limit on channel points).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub twitch_priority: Vec<String>,
    #[serde(default = "default_twitch_lives")]
    pub twitch_lives_per_slot: u8,
    /// Keep each priority list updated from the game's partner channels: new partners are
    /// added at the end as the game announces them.
    #[serde(default)]
    pub kick_sync: bool,
    #[serde(default)]
    pub twitch_sync: bool,
    /// The game's partner channels as it last announced them, per platform. With sync on, a
    /// channel that drops out of them is taken off the priority list (main.rs game_reported):
    /// only one that was a partner, never one the player added by hand.
    #[serde(default = "starting_partners")]
    pub known_partners: std::collections::HashMap<Platform, Vec<String>>,
    /// Last seen channel points of each account on each channel, keyed
    /// "<slot>:<platform>:<channel>" (see `balance_key`). Each account prefers, among the live
    /// channels of the priority lists, the ones where it has the most points.
    #[serde(default, skip_serializing_if = "std::collections::HashMap::is_empty")]
    pub balances: std::collections::HashMap<String, u64>,
    /// Whether each account follows each channel, as its pages last showed (same keys as
    /// `balances`). Only read from the pages: the app never follows anyone.
    #[serde(default, skip_serializing_if = "std::collections::HashMap::is_empty")]
    pub follows: std::collections::HashMap<String, bool>,
    /// Claim Kick's Daily Reward once a day on every account (off by default).
    #[serde(default)]
    pub kick_daily: bool,
    /// Gentle start (see gentle.rs): accounts open one at a time and the saved streams little by
    /// little, for slower PCs. Off by default; turns itself on after a start that didn't finish,
    /// a start that kept the CPU full, or the loading screen's "Open more slowly".
    #[serde(default)]
    pub gentle_start: bool,
    /// The automatic hunt of every account is paused from the top bar (each account keeps its own
    /// on/off and rules, and goes on from them when it's resumed).
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub auto_hunt_paused: bool,
    /// Download "/hunt for PokeIdle" from the Chrome Web Store and keep it updated (hunt_store.rs),
    /// for players without it in a browser. Off by default.
    #[serde(default)]
    pub hunt_store: bool,
    /// The last day (days since 1970, UTC: Kick's daily rewards reset at 00:00 UTC) each slot's
    /// Kick Daily Reward was claimed or found already claimed.
    #[serde(default, skip_serializing_if = "std::collections::HashMap::is_empty")]
    pub kick_daily_done: std::collections::HashMap<u8, i64>,
    /// The accounts reminded to vote on IdleHub (their header shows when the vote is ready).
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub vote_slots: Vec<u8>,
    /// Read from files of the single-account version, then moved into `vote_slots`.
    #[serde(default, skip_serializing)]
    pub vote_slot: Option<u8>,
    /// A fullscreen slot shows its stats panel at the right ("single focus").
    #[serde(default = "enabled")]
    pub focus_panel: bool,
    /// Economy mode: every slot is hidden (they keep running) and a light rest screen takes the
    /// game area, which saves the CPU spent drawing the games.
    #[serde(default)]
    pub economy: bool,
    /// Keyboard shortcuts by action ("" = off); see shortcuts.rs. Missing ones use defaults.
    #[serde(default)]
    pub shortcuts: std::collections::BTreeMap<String, String>,
    /// The app version whose patch notes were last shown; a newer app shows what changed.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub seen_version: Option<String>,
    /// The app's language (the flags on the top bar). Portuguese unless changed.
    #[serde(default)]
    pub language: Language,
    /// Accounts whose Prey reminder the player dismissed, and for which game day (see prey.rs).
    #[serde(default, skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    pub prey_dismissed: std::collections::BTreeMap<u8, String>,
    /// The game nick each of those dismissals was for: logging another account into the slot
    /// brings its reminder back (none = any account, as dismissed before 0.31.0).
    #[serde(default, skip_serializing_if = "std::collections::BTreeMap::is_empty")]
    pub prey_dismissed_nick: std::collections::BTreeMap<u8, String>,
    /// The main window's last size and maximized state (it always opens centered).
    #[serde(default)]
    pub window: Option<WindowGeom>,
}

/// The main window's size (logical pixels) and whether it was maximized.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct WindowGeom {
    pub width: f64,
    pub height: f64,
    pub maximized: bool,
}

impl Default for WindowGeom {
    fn default() -> Self {
        WindowGeom { width: 1280.0, height: 800.0, maximized: false }
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq, Default)]
pub enum Language {
    #[default]
    #[serde(rename = "pt")]
    Pt,
    #[serde(rename = "en")]
    En,
    #[serde(rename = "es")]
    Es,
}

impl Language {
    /// Picks the text for this language.
    pub fn pick<'a>(self, en: &'a str, pt: &'a str, es: &'a str) -> &'a str {
        match self {
            Language::En => en,
            Language::Pt => pt,
            Language::Es => es,
        }
    }
}

pub fn balance_key(slot: u8, platform: Platform, channel: &str) -> String {
    let platform = match platform {
        Platform::Kick => "kick",
        Platform::Twitch => "twitch",
    };
    format!("{slot}:{platform}:{channel}")
}

fn default_twitch_lives() -> u8 {
    DEFAULT_TWITCH_LIVES
}

fn default_kick_lives() -> u8 {
    DEFAULT_KICK_LIVES
}

fn enabled() -> bool {
    true
}

impl Default for Config {
    fn default() -> Config {
        Config {
            slots: Vec::new(),
            focus: None,
            keep_awake: true,
            auto_reload_minutes: 0,
            close_to_tray: true,
            minimize_to_tray: false,
            toolbar_hidden: false,
            light_kick_background: true,
            kick_priority: Vec::new(),
            kick_lives_per_slot: DEFAULT_KICK_LIVES,
            twitch_priority: Vec::new(),
            twitch_lives_per_slot: DEFAULT_TWITCH_LIVES,
            kick_sync: false,
            twitch_sync: false,
            known_partners: starting_partners(),
            balances: std::collections::HashMap::new(),
            follows: std::collections::HashMap::new(),
            kick_daily: false,
            gentle_start: false,
            auto_hunt_paused: false,
            hunt_store: false,
            kick_daily_done: std::collections::HashMap::new(),
            vote_slots: Vec::new(),
            vote_slot: None,
            focus_panel: true,
            economy: false,
            shortcuts: crate::shortcuts::defaults(),
            seen_version: None,
            language: Language::Pt,
            prey_dismissed: Default::default(),
            prey_dismissed_nick: Default::default(),
            window: None,
        }
    }
}

impl Config {
    /// Some account has its automatic hunt on (paused or not).
    pub fn any_auto_hunt(&self) -> bool {
        self.slots.iter().any(|s| !s.streams_only && s.auto_hunt.is_some_and(|a| a.on))
    }

    /// What slot `id`'s game page is told: its rules, turned off while everything is paused.
    /// None = never set up, or its game isn't open here.
    pub fn auto_hunt_now(&self, id: u8) -> Option<AutoHunt> {
        let rules = self.slots.iter().find(|s| s.id == id && !s.streams_only)?.auto_hunt?;
        Some(AutoHunt { on: rules.on && !self.auto_hunt_paused, ..rules })
    }

    /// Slot `id`'s automatic hunt is on but held by the pause (not turned off by the player).
    pub fn auto_hunt_held(&self, id: u8) -> bool {
        self.auto_hunt_paused && self.slots.iter().any(|s| s.id == id && !s.streams_only && s.auto_hunt.is_some_and(|a| a.on))
    }

    /// Changes one account's rules. Turning on the only automatic hunt starts it: a pause left
    /// from before, whose button is gone while none is on, doesn't hold it back.
    pub fn set_auto_hunt(&mut self, id: u8, next: AutoHunt) {
        if !self.any_auto_hunt() {
            self.auto_hunt_paused = false;
        }
        if let Some(slot) = self.slots.iter_mut().find(|s| s.id == id && !s.streams_only) {
            slot.auto_hunt = Some(match slot.auto_hunt {
                Some(now) => now.changed(next),
                None => next.clamped(),
            });
        }
    }

    /// Reads the file and normalizes it; a missing or broken file gives the defaults.
    pub fn load(path: &Path) -> Config {
        std::fs::read_to_string(path)
            .ok()
            .and_then(|text| serde_json::from_str::<Config>(&text).ok())
            .unwrap_or_default()
            .normalized()
    }

    /// Writes to a temp file first, then renames, so a crash never leaves half a file.
    pub fn save(&self, path: &Path) -> std::io::Result<()> {
        if let Some(dir) = path.parent() {
            std::fs::create_dir_all(dir)?;
        }
        let tmp = path.with_extension("json.tmp");
        std::fs::write(&tmp, serde_json::to_vec_pretty(self)?)?;
        std::fs::rename(tmp, path)
    }

    pub fn normalized(mut self) -> Config {
        self.slots.retain(|s| (1..=MAX_SLOTS).contains(&s.id));
        self.slots.sort_by_key(|s| s.id);
        self.slots.dedup_by_key(|s| s.id);
        self.shortcuts = crate::shortcuts::normalized(&self.shortcuts);
        if !AUTO_RELOAD_OPTIONS.contains(&self.auto_reload_minutes) {
            self.auto_reload_minutes = 0;
        }
        for slot in &mut self.slots {
            slot.zoom = if slot.zoom.is_finite() { slot.zoom.clamp(0.5, 2.0) } else { 1.0 };
            slot.name = slot.name.as_deref().and_then(clean_name);
            // One mode at a time (a hand-edited file could tick both).
            if slot.streams_only {
                slot.game_only = false;
            }
            // Game only runs no streams: nothing to reopen.
            if slot.game_only {
                slot.panels.clear();
            }
            // No duplicate pages and at most MAX_PAGES_PER_PLATFORM per platform; the URL is
            // checked against the nav policy at restore.
            let mut seen: Vec<SavedPanel> = Vec::new();
            slot.panels.retain(|p| {
                let count = seen.iter().filter(|s| s.platform == p.platform).count();
                let keep = !seen.contains(p) && count < MAX_PAGES_PER_PLATFORM;
                if keep {
                    seen.push(p.clone());
                }
                keep
            });
        }
        if let Some(old) = self.vote_slot.take() {
            self.vote_slots.push(old);
        }
        let open: Vec<u8> = self.slots.iter().map(|s| s.id).collect();
        self.vote_slots.retain(|v| open.contains(v));
        self.vote_slots.sort_unstable();
        self.vote_slots.dedup();
        self.kick_priority = clean_kick_priority(&self.kick_priority);
        self.twitch_priority = clean_twitch_priority(&self.twitch_priority);
        self.twitch_lives_per_slot = self.twitch_lives_per_slot.clamp(1, MAX_PAGES_PER_PLATFORM as u8);
        self.kick_lives_per_slot = self.kick_lives_per_slot.clamp(1, MAX_KICK_LIVES);
        // Balances of slots that no longer exist are dropped.
        let slots: Vec<String> = self.slots.iter().map(|s| format!("{}:", s.id)).collect();
        self.balances.retain(|key, _| slots.iter().any(|s| key.starts_with(s.as_str())));
        self.follows.retain(|key, _| slots.iter().any(|s| key.starts_with(s.as_str())));
        self.fix_focus();
        self
    }

    /// Keeps the slot on screen one of the open slots: the first one when it isn't (a file from
    /// the grid days, or the shown slot was closed).
    pub fn fix_focus(&mut self) {
        if !self.focus.is_some_and(|f| self.slots.iter().any(|s| s.id == f)) {
            self.focus = self.slots.first().map(|s| s.id);
        }
    }

    pub fn next_free_id(&self) -> Option<u8> {
        (1..=MAX_SLOTS).find(|id| !self.slots.iter().any(|s| s.id == *id))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn s(id: u8, zoom: f64) -> SlotConfig {
        SlotConfig { zoom, ..SlotConfig::new(id) }
    }

    #[test]
    fn keeps_several_saved_pages_without_duplicates_and_reads_old_files() {
        let panel = |platform, url: &str| SavedPanel { platform, url: url.into() };
        let mut slot = s(1, 1.0);
        slot.panels = vec![
            panel(Platform::Twitch, "https://www.twitch.tv/a"),
            panel(Platform::Kick, "https://kick.com/b"),
            panel(Platform::Twitch, "https://www.twitch.tv/c"),
            panel(Platform::Twitch, "https://www.twitch.tv/a"),
        ];
        let cfg = Config { slots: vec![slot], ..Config::default() }.normalized();
        assert_eq!(
            cfg.slots[0].panels,
            vec![
                panel(Platform::Twitch, "https://www.twitch.tv/a"),
                panel(Platform::Kick, "https://kick.com/b"),
                panel(Platform::Twitch, "https://www.twitch.tv/c"),
            ]
        );

        // At most MAX_PAGES_PER_PLATFORM per platform.
        let mut slot = s(1, 1.0);
        slot.panels = (0..12)
            .map(|i| panel(Platform::Kick, &format!("https://kick.com/channel{i}")))
            .collect();
        let cfg = Config { slots: vec![slot], ..Config::default() }.normalized();
        assert_eq!(cfg.slots[0].panels.len(), MAX_PAGES_PER_PLATFORM);

        // Files written before panels were saved still load.
        let old: Config = serde_json::from_str(r#"{"slots":[{"id":2,"zoom":0.9}]}"#).unwrap();
        assert!(old.slots[0].panels.is_empty());
    }

    #[test]
    fn normalizes_bad_values() {
        let cfg = Config {
            slots: vec![
                s(3, 9.0),
                s(7, 1.0),
                s(1, f64::NAN),
                s(3, 1.0),
            ],
            focus: Some(7),
            ..Config::default()
        }
        .normalized();
        assert_eq!(
            cfg.slots,
            vec![s(1, 1.0), s(3, 2.0)]
        );
        // The shown slot was closed: the first open one shows.
        assert_eq!(cfg.focus, Some(1));
        assert_eq!(Config::default().normalized().focus, None);
    }

    #[test]
    fn slot_modes_load_and_stay_exclusive() {
        let cfg: Config = serde_json::from_str(
            r#"{"slots":[{"id":1,"zoom":1.0},{"id":2,"zoom":1.0,"game_only":true,"panels":[{"platform":"kick","url":"https://kick.com/a"}]},
                {"id":3,"zoom":1.0,"streams_only":true,"bonus_estimate":{"twitch":[1,0,0]}},{"id":4,"zoom":1.0,"streams_only":true,"game_only":true}]}"#,
        )
        .unwrap();
        let cfg = cfg.normalized();
        let modes: Vec<SlotMode> = cfg.slots.iter().map(SlotConfig::mode).collect();
        assert_eq!(modes, vec![SlotMode::Both, SlotMode::Game, SlotMode::Streams, SlotMode::Streams]);
        assert!(cfg.slots[1].panels.is_empty() && !cfg.slots[1].runs_streams());
        assert!(!cfg.slots[3].game_only);
        let mut slot = SlotConfig::new(1);
        slot.set_mode(SlotMode::Game);
        assert!(slot.game_only && !slot.streams_only);
        // The usual mode writes nothing new to the file.
        assert!(!serde_json::to_string(&SlotConfig::new(1)).unwrap().contains("_only"));
    }

    #[test]
    fn pausing_every_auto_hunt_keeps_each_accounts_rules() {
        let on = AutoHunt { on: true, pct: Some(100), of: XpOf::Trainer, above: best_xp(), below: outland_kills() };
        let off = AutoHunt { on: false, ..on };
        let mut cfg = Config { slots: vec![SlotConfig::new(1), SlotConfig::new(2), SlotConfig::new(3)], ..Config::default() };
        assert!(!cfg.any_auto_hunt());
        cfg.set_auto_hunt(1, on);
        cfg.set_auto_hunt(2, off);
        assert!(cfg.any_auto_hunt());
        cfg.auto_hunt_paused = true;
        assert_eq!(cfg.auto_hunt_now(1), Some(off));
        assert_eq!(cfg.slots[0].auto_hunt, Some(on));
        // Held by the pause isn't the same as turned off: account 2 stays off after it.
        assert!(cfg.auto_hunt_held(1));
        assert!(!cfg.auto_hunt_held(2));
        // Another account turned on while paused waits for the play button too.
        cfg.set_auto_hunt(2, on);
        assert!(cfg.auto_hunt_paused);
        cfg.auto_hunt_paused = false;
        assert_eq!(cfg.auto_hunt_now(1), Some(on));
        assert_eq!(cfg.auto_hunt_now(3), None);
        // All turned off while paused: the next one turned on starts right away.
        cfg.auto_hunt_paused = true;
        cfg.set_auto_hunt(1, off);
        cfg.set_auto_hunt(2, off);
        cfg.set_auto_hunt(1, on);
        assert_eq!(cfg.auto_hunt_now(1), Some(on));
        // Files from before the pause load, and an unused pause isn't written.
        assert!(!serde_json::to_string(&Config::default()).unwrap().contains("auto_hunt_paused"));
        assert!(!serde_json::from_str::<Config>("{}").unwrap().auto_hunt_paused);
    }

    #[test]
    fn auto_hunt_is_saved_and_old_files_still_load() {
        assert!(!serde_json::to_string(&SlotConfig::new(1)).unwrap().contains("auto_hunt"));
        let rules = AutoHunt { on: true, pct: Some(170), of: XpOf::Pokemon, above: best_xp(), below: outland_kills() };
        let slot = SlotConfig { auto_hunt: Some(rules), ..SlotConfig::new(1) };
        let text = serde_json::to_string(&slot).unwrap();
        assert!(text.contains(r#""below":{"goal":"kills","region":"outland"}"#));
        assert_eq!(serde_json::from_str::<SlotConfig>(&text).unwrap(), slot);
        // No % chosen stays that way; one out of range comes back in.
        let none: AutoHunt = serde_json::from_str(r#"{"on":true,"pct":null}"#).unwrap();
        assert_eq!((none.clamped().pct, none.above, none.below), (None, best_xp(), outland_kills()));
        // Never on without a %; locked while on; free to edit while off.
        assert!(!none.clamped().on);
        let other = AutoHunt { on: false, pct: Some(50), ..rules };
        assert_eq!(rules.changed(other), AutoHunt { on: false, ..rules });
        assert_eq!(other.changed(AutoHunt { on: true, pct: Some(60), ..rules }).pct, Some(60));
        assert!(!other.changed(AutoHunt { on: true, pct: None, ..rules }).on);
        assert_eq!(AutoHunt { pct: Some(0), ..rules }.clamped().pct, Some(1));
        assert_eq!(AutoHunt { pct: Some(9999), ..rules }.clamped().pct, Some(2000));
    }

    #[test]
    fn next_free_id_fills_gaps() {
        let cfg = Config {
            slots: vec![s(1, 1.0), s(3, 1.0)],
            ..Config::default()
        };
        assert_eq!(cfg.next_free_id(), Some(2));
    }
}

#[cfg(test)]
mod comfort_tests {
    use super::*;

    #[test]
    fn names_are_trimmed_and_capped() {
        assert_eq!(clean_name("  Main  "), Some("Main".into()));
        assert_eq!(clean_name("   "), None);
        assert_eq!(clean_name(&"x".repeat(60)).unwrap().chars().count(), MAX_NAME_CHARS);
    }

    #[test]
    fn old_grid_files_load_and_reload_is_normalized() {
        // A file from the grid days: the splitters are ignored, no focus = the first slot.
        let cfg: Config = serde_json::from_str(
            r#"{"slots":[{"id":2,"zoom":1.0},{"id":3,"zoom":1.0}],"grid_split":{"v":0.01,"h":2},"focus_split":-1,"auto_reload_minutes":7}"#,
        )
        .unwrap();
        let cfg = cfg.normalized();
        assert_eq!(cfg.focus, Some(2));
        assert_eq!(cfg.auto_reload_minutes, 0);
    }

    #[test]
    fn old_files_get_comfort_defaults() {
        let cfg: Config = serde_json::from_str(r#"{"slots":[{"id":1,"zoom":1.0}]}"#).unwrap();
        assert!(cfg.keep_awake);
        assert!(!cfg.toolbar_hidden);
        assert!(cfg.light_kick_background);
        assert_eq!(cfg.auto_reload_minutes, 0);
        assert_eq!(cfg.slots[0].name, None);
        assert!(!cfg.slots[0].muted);
    }
}

#[cfg(test)]
mod kick_tests {
    use super::*;

    #[test]
    fn priority_list_is_cleaned() {
        let raw: Vec<String> = ["  AxT ", "https://kick.com/tftoddy?ref=x", "@Matta", "axt", "ab", "bad name", "kick.com/rodil/videos"]
            .iter()
            .map(|s| s.to_string())
            .collect();
        assert_eq!(clean_kick_priority(&raw), vec!["axt", "tftoddy", "matta", "rodil"]);
        let many: Vec<String> = (0..40).map(|i| format!("channel{i}")).collect();
        assert_eq!(clean_kick_priority(&many).len(), MAX_KICK_PRIORITY);
    }

    #[test]
    fn bonus_and_priority_load_and_default_off() {
        let cfg: Config = serde_json::from_str(
            r#"{"slots":[{"id":1,"zoom":1.0,"kick_bonus":"capture"},{"id":2,"zoom":1.0,"bonus":"lure"},{"id":3,"zoom":1.0}],
                "kick_priority":["AXT","axt","matta"],"twitch_priority":["Rodil","twitch.tv/kennzy","abc"],"twitch_lives_per_slot":20,"kick_lives_per_slot":0}"#,
        )
        .unwrap();
        let cfg = cfg.normalized();
        // Files from before the split keep their choice, now on both platforms.
        assert_eq!(cfg.slots[0].bonus, PerPlatform::both(Some(Bonus::Capture)));
        assert_eq!(cfg.slots[1].bonus, PerPlatform::both(Some(Bonus::Lure)));
        assert_eq!(cfg.slots[2].bonus, PerPlatform::default());
        assert_eq!(cfg.kick_priority, vec!["axt", "matta"]);
        assert_eq!(cfg.twitch_priority, vec!["rodil", "kennzy"]);
        assert_eq!(cfg.twitch_lives_per_slot, MAX_PAGES_PER_PLATFORM as u8);
        assert_eq!(cfg.kick_lives_per_slot, 1);
        let many: Config = serde_json::from_str(r#"{"slots":[],"kick_lives_per_slot":5}"#).unwrap();
        assert_eq!(many.normalized().kick_lives_per_slot, MAX_KICK_LIVES);
        let saved = serde_json::to_string(&cfg).unwrap();
        assert!(saved.contains(r#""bonus":{"twitch":"capture","kick":"capture"}"#) && !saved.contains("kick_bonus"));
        // A slot with no bonus writes nothing.
        assert!(!serde_json::to_string(&cfg.slots[2]).unwrap().contains("bonus"));
        let fresh = Config::default();
        assert!(fresh.kick_priority.is_empty() && fresh.twitch_priority.is_empty());
        assert_eq!(fresh.twitch_lives_per_slot, DEFAULT_TWITCH_LIVES);
        let old: Config = serde_json::from_str(r#"{"slots":[]}"#).unwrap();
        assert_eq!(old.twitch_lives_per_slot, DEFAULT_TWITCH_LIVES);
        assert_eq!(old.kick_lives_per_slot, DEFAULT_KICK_LIVES);
        assert_eq!(fresh.kick_lives_per_slot, DEFAULT_KICK_LIVES);
    }
}

#[cfg(test)]
mod bonus_split_tests {
    use super::*;

    fn slot(json: &str) -> SlotConfig {
        serde_json::from_str(json).unwrap()
    }

    #[test]
    fn each_platform_keeps_its_own_bonus() {
        let s = slot(r#"{"id":1,"bonus":{"twitch":"capture","kick":"xp"}}"#);
        assert_eq!(s.bonus.get(Platform::Twitch), Some(Bonus::Capture));
        assert_eq!(s.bonus.get(Platform::Kick), Some(Bonus::Xp));
        // One platform only; the other is off.
        let s = slot(r#"{"id":1,"bonus":{"kick":"lure"}}"#);
        assert_eq!((s.bonus.twitch, s.bonus.kick), (None, Some(Bonus::Lure)));
        // Saved and loaded again unchanged.
        let mut s = SlotConfig::new(2);
        s.bonus.set(Platform::Twitch, Some(Bonus::Capture));
        assert_eq!(slot(&serde_json::to_string(&s).unwrap()), s);
    }

    #[test]
    fn old_single_bonus_goes_to_both() {
        assert_eq!(slot(r#"{"id":1,"bonus":"xp"}"#).bonus, PerPlatform::both(Some(Bonus::Xp)));
        assert_eq!(slot(r#"{"id":1,"kick_bonus":"lure"}"#).bonus, PerPlatform::both(Some(Bonus::Lure)));
        assert_eq!(slot(r#"{"id":1,"bonus":null}"#).bonus, PerPlatform::default());
    }

    #[test]
    fn goals_off_per_platform() {
        let s = slot(r#"{"id":1,"goals":{"list":[{"bonus":"xp","hours":48}],"off":{"twitch":true}}}"#);
        let goals = s.goals.unwrap();
        assert!(goals.off.get(Platform::Twitch) && !goals.off.get(Platform::Kick));
        // Older goals have no "off" and redeem on both; nothing is written while both are on.
        let old = slot(r#"{"id":1,"goals":{"list":[],"when_met":"save"}}"#).goals.unwrap();
        assert!(old.off.is_default());
        assert!(!serde_json::to_string(&old).unwrap().contains("off"));
    }
}

#[cfg(test)]
mod tray_tests {
    use super::*;

    #[test]
    fn only_close_goes_to_tray_by_default() {
        let old: Config = serde_json::from_str(r#"{"slots":[]}"#).unwrap();
        assert!(old.close_to_tray && !old.minimize_to_tray);
        let off: Config =
            serde_json::from_str(r#"{"close_to_tray":false,"minimize_to_tray":false}"#).unwrap();
        assert!(!off.close_to_tray && !off.minimize_to_tray);
    }
}
