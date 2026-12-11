//! "/hunt for PokeIdle" straight from the Chrome Web Store, for players who don't have it in a
//! browser. Off by default (⚙ → Automations). When on, the app asks the store's update server
//! (the one Chrome itself asks) for the newest version a minute after starting and then every 6
//! hours, downloads the package (.crx) when there's a newer one, checks it the way Chrome does
//! (the store's SHA-256 and the developer's RSA signature, made with the key behind the
//! extension's id) and unpacks it into its own folder. The slots load extensions when they're
//! created, so a new copy is used from the next start (Settings offers "Restart now").
//! Nothing is redistributed: every player downloads the published extension themselves.

use std::path::{Path, PathBuf};
use std::sync::{mpsc, Mutex, OnceLock};
use std::time::Duration;

use rsa::pkcs1v15::{Signature, VerifyingKey};
use rsa::pkcs8::DecodePublicKey;
use rsa::sha2::{Digest, Sha256};
use rsa::signature::Verifier;
use serde::Serialize;
use tauri::{AppHandle, Emitter, Manager};

use crate::hunt::{cmp_versions, manifest_version, HUNT_EXTENSION_ID};

/// The app's own copy lives in `<app data>/hunt-store/<version>/`.
pub const FOLDER: &str = "hunt-store";
/// The Chrome version sent with the check: the store answers with the newest version of the
/// extension that runs on it (WebView2 follows Chrome's versions).
const PROD_VERSION: &str = "140.0.0.0";
const FIRST_CHECK: Duration = Duration::from_secs(60);
const EVERY: Duration = Duration::from_secs(6 * 3600);
/// No real extension package comes near this (the /hunt one is ~250 KB).
const MAX_SIZE: u64 = 30 * 1024 * 1024;

/// What Settings shows.
#[derive(Serialize, Clone, Default)]
pub struct StoreView {
    /// "Download /hunt from the Chrome Web Store" is on.
    pub on: bool,
    /// The version the slots run now, and where it came from ("store", "browser", "custom").
    pub loaded: Option<String>,
    pub source: Option<&'static str>,
    /// The version in the app's own copy.
    pub installed: Option<String>,
    pub checking: bool,
    /// Last finished check (ms since 1970, PC clock) and its error, if it failed.
    pub checked_at: Option<i64>,
    pub error: Option<String>,
    /// The next start would load a different /hunt (newer, or from elsewhere): restart for it.
    pub pending: bool,
}

#[derive(Default)]
struct Status {
    loaded: Option<String>,
    source: Option<&'static str>,
    checking: bool,
    checked_at: Option<i64>,
    error: Option<String>,
}

fn status() -> std::sync::MutexGuard<'static, Status> {
    static STATUS: OnceLock<Mutex<Status>> = OnceLock::new();
    STATUS.get_or_init(|| Mutex::new(Status::default())).lock().unwrap()
}

static WAKE: OnceLock<Mutex<mpsc::Sender<()>>> = OnceLock::new();

/// What the slots got at startup.
pub fn set_loaded(source: Option<&'static str>, version: Option<String>) {
    let mut s = status();
    s.source = source;
    s.loaded = version;
}

/// The newest copy the app downloaded: its folder and version. One without the developer key
/// (unpacked by a test build) doesn't count: it would load with another id; it is downloaded again.
pub fn installed(dir: &Path) -> Option<(PathBuf, String)> {
    let entries = std::fs::read_dir(dir).ok()?;
    entries
        .flatten()
        .filter(|e| !e.file_name().to_string_lossy().starts_with('.'))
        .filter(|e| has_key(&e.path()))
        .filter_map(|e| Some((e.path(), manifest_version(&e.path())?)))
        .max_by(|a, b| cmp_versions(&a.1, &b.1))
}

/// Which /hunt to load: the app's own copy (when the option is on) or a browser's, whichever is
/// newer (the app's own on a tie). Returns its folder, where it came from and its version.
pub fn choose(base: &Path, on: bool) -> Option<(PathBuf, &'static str, Option<String>)> {
    let own = if on { installed(&base.join(FOLDER)).map(|(p, v)| (p, "store", Some(v))) } else { None };
    let browser = crate::hunt::resolve_hunt_extension_dir().map(|p| {
        let v = manifest_version(&p);
        (p, "browser", v)
    });
    match (own, browser) {
        (Some(o), Some(b)) => {
            let newer = cmp_versions(b.2.as_deref().unwrap_or(""), o.2.as_deref().unwrap_or("")).is_gt();
            Some(if newer { b } else { o })
        }
        (o, b) => o.or(b),
    }
}

fn is_on(app: &AppHandle) -> bool {
    app.state::<Mutex<crate::AppState>>().lock().unwrap().config.hunt_store
}

fn base(app: &AppHandle) -> Option<PathBuf> {
    app.path().app_local_data_dir().ok()
}

pub fn view(app: &AppHandle) -> StoreView {
    let on = is_on(app);
    let base = base(app);
    let installed = base.as_ref().and_then(|b| installed(&b.join(FOLDER))).map(|(_, v)| v);
    let s = status();
    // Only a different version is worth a restart (the same one from elsewhere isn't). Custom
    // (MULTIVIEW_EXTENSION_DIR) is a test setup: nothing to restart for.
    let pending = s.source != Some("custom")
        && base.as_ref().is_some_and(|b| {
            let next = choose(b, on).map(|(_, _, version)| version);
            next != s.source.map(|_| s.loaded.clone())
        });
    StoreView {
        on,
        loaded: s.loaded.clone(),
        source: s.source,
        installed,
        checking: s.checking,
        checked_at: s.checked_at,
        error: s.error.clone(),
        pending,
    }
}

fn publish(app: &AppHandle) {
    let _ = app.emit("hunt-store", view(app));
}

/// Starts the checks: a minute after starting, then every 6 hours, and whenever `check_now` asks.
pub fn start(app: &AppHandle) {
    let (tx, rx) = mpsc::channel::<()>();
    let _ = WAKE.set(Mutex::new(tx));
    let app = app.clone();
    std::thread::spawn(move || {
        let mut wait = FIRST_CHECK;
        loop {
            let asked = match rx.recv_timeout(wait) {
                Ok(()) => true,
                Err(mpsc::RecvTimeoutError::Timeout) => false,
                Err(mpsc::RecvTimeoutError::Disconnected) => return,
            };
            wait = EVERY;
            if asked || is_on(&app) {
                run_check(&app);
            }
        }
    });
}

/// Checks now (the option was turned on, or "Check now" in Settings).
pub fn check_now() {
    if let Some(tx) = WAKE.get() {
        let _ = tx.lock().unwrap().send(());
    }
}

fn run_check(app: &AppHandle) {
    let Some(dir) = base(app).map(|b| b.join(FOLDER)) else { return };
    status().checking = true;
    publish(app);
    let result = check_and_install(&dir);
    {
        let mut s = status();
        s.checking = false;
        s.checked_at = Some(crate::now_ms());
        s.error = result.as_ref().err().cloned();
    }
    match &result {
        Ok(Some(version)) => println!("[hunt] downloaded /hunt {version} from the Chrome Web Store (used from the next start)"),
        Ok(None) => println!("[hunt] the Chrome Web Store has no newer /hunt"),
        Err(e) => println!("[hunt] Chrome Web Store check failed: {e}"),
    }
    publish(app);
}

/// Asks the store, and downloads, checks and unpacks a newer version. Returns it, or None when
/// the app's copy is already the newest.
fn check_and_install(dir: &Path) -> Result<Option<String>, String> {
    let current = installed(dir).map(|(_, v)| v);
    let Some(latest) = latest_version(current.as_deref())? else { return Ok(None) };
    let bytes = download(&latest.url)?;
    let hash = hex(&Sha256::digest(&bytes));
    if !latest.sha256.is_empty() && !hash.eq_ignore_ascii_case(&latest.sha256) {
        return Err(format!("the download doesn't match the store's SHA-256 ({hash})"));
    }
    let (archive, key) = verify_crx(&bytes, HUNT_EXTENSION_ID)?;
    install(archive, key, dir, &latest.version)?;
    Ok(Some(latest.version))
}

pub struct Latest {
    pub version: String,
    pub url: String,
    pub sha256: String,
}

fn update_url(current: Option<&str>) -> String {
    format!(
        "https://clients2.google.com/service/update2/crx?response=updatecheck&acceptformat=crx3&prodversion={PROD_VERSION}&x=id%3D{HUNT_EXTENSION_ID}%26v%3D{}%26uc",
        current.unwrap_or("0.0.0")
    )
}

fn latest_version(current: Option<&str>) -> Result<Option<Latest>, String> {
    let body = crate::net::agent()
        .get(&update_url(current))
        .header("User-Agent", crate::net::USER_AGENT)
        .call()
        .map_err(|e| e.to_string())?
        .body_mut()
        .read_to_string()
        .map_err(|e| e.to_string())?;
    let latest = parse_update(&body)?;
    // The store says "noupdate" when the version sent is the newest; never go back either.
    Ok(latest.filter(|l| current.is_none_or(|c| cmp_versions(&l.version, c).is_gt())))
}

/// Reads the update server's answer: `<updatecheck status="ok" version=… codebase=…
/// hash_sha256=…/>`, or status "noupdate".
pub fn parse_update(xml: &str) -> Result<Option<Latest>, String> {
    let start = xml.find("<updatecheck").ok_or("the store's answer has no updatecheck")?;
    let tag = &xml[start..start + xml[start..].find('>').ok_or("the store's answer is cut short")?];
    let attr = |name: &str| {
        let key = format!(" {name}=\"");
        let from = tag.find(&key)? + key.len();
        Some(tag[from..from + tag[from..].find('"')?].replace("&amp;", "&"))
    };
    match attr("status").as_deref() {
        Some("noupdate") => Ok(None),
        Some("ok") => {
            let version = attr("version").ok_or("the store's answer has no version")?;
            let url = attr("codebase").ok_or("the store's answer has no download link")?;
            if !url.starts_with("https://") {
                return Err("the store's download link isn't https".into());
            }
            Ok(Some(Latest { version, url, sha256: attr("hash_sha256").unwrap_or_default() }))
        }
        other => Err(format!("the store answered {}", other.unwrap_or("nothing"))),
    }
}

fn download(url: &str) -> Result<Vec<u8>, String> {
    crate::net::agent()
        .get(url)
        .header("User-Agent", crate::net::USER_AGENT)
        .call()
        .map_err(|e| e.to_string())?
        .body_mut()
        .with_config()
        .limit(MAX_SIZE)
        .read_to_vec()
        .map_err(|e| e.to_string())
}

fn hex(bytes: &[u8]) -> String {
    bytes.iter().map(|b| format!("{b:02x}")).collect()
}

/// Chromium's extension id: the first 16 bytes of a hash, each half-byte as a letter a–p.
pub fn id_from_crx_id(crx_id: &[u8]) -> String {
    crx_id.iter().flat_map(|b| [b >> 4, b & 15]).map(|n| (b'a' + n) as char).collect()
}

fn varint(b: &[u8], i: &mut usize) -> Option<u64> {
    let mut value = 0u64;
    for shift in (0..64).step_by(7) {
        let byte = *b.get(*i)?;
        *i += 1;
        value |= u64::from(byte & 0x7f) << shift;
        if byte & 0x80 == 0 {
            return Some(value);
        }
    }
    None
}

/// The length-delimited fields of a protobuf message (the only kind CRX3 headers use for what
/// is read here), others skipped.
fn fields(b: &[u8]) -> Option<Vec<(u64, &[u8])>> {
    let mut out = Vec::new();
    let mut i = 0;
    while i < b.len() {
        let key = varint(b, &mut i)?;
        match key & 7 {
            0 => {
                varint(b, &mut i)?;
            }
            1 => i += 8,
            5 => i += 4,
            2 => {
                let len = usize::try_from(varint(b, &mut i)?).ok()?;
                out.push((key >> 3, b.get(i..i.checked_add(len)?)?));
                i += len;
            }
            _ => return None,
        }
    }
    (i == b.len()).then_some(out)
}

/// Checks a CRX3 package as Chrome does and returns its zip: the header names the extension's
/// id (`crx_id`), and one RSA proof must come from the key that id is made from and sign the
/// header data and the zip. Fails unless that id is `id`. Also returns that key (DER), which
/// Chrome writes into the unpacked manifest as "key" so the extension keeps its id.
pub fn verify_crx<'a>(crx: &'a [u8], id: &str) -> Result<(&'a [u8], &'a [u8]), String> {
    if crx.len() < 12 || &crx[..4] != b"Cr24" {
        return Err("not an extension package".into());
    }
    if u32::from_le_bytes(crx[4..8].try_into().unwrap()) != 3 {
        return Err("not a CRX3 package".into());
    }
    let header_len = u32::from_le_bytes(crx[8..12].try_into().unwrap()) as usize;
    let header = crx.get(12..12 + header_len).ok_or("the package is cut short")?;
    let archive = &crx[12 + header_len..];
    let header = fields(header).ok_or("the package's header can't be read")?;
    let signed = header.iter().find(|(n, _)| *n == 10000).map(|(_, v)| *v).ok_or("the package has no signed data")?;
    let crx_id = fields(signed)
        .and_then(|f| f.into_iter().find(|(n, _)| *n == 1).map(|(_, v)| v))
        .ok_or("the package doesn't say which extension it is")?;
    if id_from_crx_id(crx_id) != id {
        return Err(format!("the package is another extension ({})", id_from_crx_id(crx_id)));
    }
    let mut message = b"CRX3 SignedData\x00".to_vec();
    message.extend_from_slice(&(signed.len() as u32).to_le_bytes());
    message.extend_from_slice(signed);
    message.extend_from_slice(archive);
    for (_, proof) in header.iter().filter(|(n, _)| *n == 2) {
        let Some(parts) = fields(proof) else { continue };
        let part = |n: u64| parts.iter().find(|(k, _)| *k == n).map(|(_, v)| *v);
        let (Some(key), Some(signature)) = (part(1), part(2)) else { continue };
        // The developer's key: the one the extension's id is made from.
        if Sha256::digest(key)[..16] != *crx_id {
            continue;
        }
        let der = key;
        let key = rsa::RsaPublicKey::from_public_key_der(key).map_err(|e| format!("the developer key can't be read: {e}"))?;
        let signature = Signature::try_from(signature).map_err(|e| e.to_string())?;
        return VerifyingKey::<Sha256>::new(key)
            .verify(&message, &signature)
            .map(|()| (archive, der))
            .map_err(|_| "the developer's signature doesn't match".to_string());
    }
    Err("the package isn't signed by the extension's developer".into())
}

/// Writes the developer key into the manifest as "key" (base64 DER), as Chrome does when it
/// installs: an unpacked extension's id comes from that key, or else from its folder's path,
/// which would give the copy another id (and storage) than the published extension.
fn add_key(manifest: &Path, key: &[u8]) -> Result<(), String> {
    let text = std::fs::read_to_string(manifest).map_err(|e| e.to_string())?;
    let mut json: serde_json::Value = serde_json::from_str(text.trim_start_matches('\u{feff}')).map_err(|e| format!("manifest.json: {e}"))?;
    let obj = json.as_object_mut().ok_or("manifest.json isn't an object")?;
    obj.insert("key".into(), serde_json::Value::String(base64(key)));
    std::fs::write(manifest, serde_json::to_string_pretty(&json).map_err(|e| e.to_string())?).map_err(|e| e.to_string())
}

/// The copy's manifest has the developer key.
fn has_key(dir: &Path) -> bool {
    std::fs::read_to_string(dir.join("manifest.json"))
        .ok()
        .and_then(|t| serde_json::from_str::<serde_json::Value>(t.trim_start_matches('\u{feff}')).ok())
        .is_some_and(|m| m.get("key").and_then(|k| k.as_str()).is_some_and(|k| !k.is_empty()))
}

pub fn base64(bytes: &[u8]) -> String {
    const ABC: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let n = (u32::from(chunk[0]) << 16) | (u32::from(*chunk.get(1).unwrap_or(&0)) << 8) | u32::from(*chunk.get(2).unwrap_or(&0));
        for i in 0..4 {
            out.push(if i <= chunk.len() { ABC[(n >> (18 - 6 * i) & 63) as usize] as char } else { '=' });
        }
    }
    out
}

/// Unpacks the zip into `<dir>/<version>` (through a temporary folder, so a half-written copy
/// is never picked) and removes older copies.
fn install(archive: &[u8], key: &[u8], dir: &Path, version: &str) -> Result<(), String> {
    let io = |e: std::io::Error| e.to_string();
    std::fs::create_dir_all(dir).map_err(io)?;
    let tmp = dir.join(format!(".new-{version}"));
    let _ = std::fs::remove_dir_all(&tmp);
    let mut zip = zip::ZipArchive::new(std::io::Cursor::new(archive)).map_err(|e| e.to_string())?;
    for i in 0..zip.len() {
        let mut file = zip.by_index(i).map_err(|e| e.to_string())?;
        let rel = file.enclosed_name().ok_or_else(|| format!("unsafe path in the package: {}", file.name()))?;
        let out = tmp.join(rel);
        if file.is_dir() {
            std::fs::create_dir_all(&out).map_err(io)?;
        } else {
            if let Some(parent) = out.parent() {
                std::fs::create_dir_all(parent).map_err(io)?;
            }
            let mut w = std::fs::File::create(&out).map_err(io)?;
            std::io::copy(&mut file, &mut w).map_err(io)?;
        }
    }
    let unpacked = manifest_version(&tmp).ok_or("the package has no manifest.json")?;
    add_key(&tmp.join("manifest.json"), key)?;
    if unpacked != version {
        println!("[hunt] the store said {version}, the package says {unpacked}");
    }
    let target = dir.join(&unpacked);
    let _ = std::fs::remove_dir_all(&target);
    std::fs::rename(&tmp, &target).map_err(io)?;
    for entry in std::fs::read_dir(dir).map_err(io)?.flatten() {
        if entry.path() != target {
            let _ = std::fs::remove_dir_all(entry.path());
        }
    }
    Ok(())
}

/// Restarts the app so the slots load the new copy (saves the streams like the runtime update).
pub fn restart(app: &AppHandle) {
    crate::remember_panels_known(app);
    crate::applog::closing("restarting to load the downloaded /hunt");
    app.restart();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_update_answer() {
        let ok = r#"<gupdate><app appid="x" status="ok"><updatecheck codebase="https://example.com/a.crx?x=1&amp;y=2" hash_sha256="ab12" status="ok" version="1.0.31"/></app></gupdate>"#;
        let l = parse_update(ok).unwrap().unwrap();
        assert_eq!((l.version.as_str(), l.url.as_str(), l.sha256.as_str()), ("1.0.31", "https://example.com/a.crx?x=1&y=2", "ab12"));
        assert!(parse_update(r#"<app status="ok"><updatecheck status="noupdate"/></app>"#).unwrap().is_none());
        assert!(parse_update(r#"<updatecheck status="error-unknownApplication"/>"#).is_err());
        assert!(parse_update(r#"<updatecheck status="ok" version="1" codebase="http://x"/>"#).is_err());
    }

    #[test]
    fn base64_matches_the_standard() {
        assert_eq!(base64(b""), "");
        assert_eq!(base64(b"f"), "Zg==");
        assert_eq!(base64(b"fo"), "Zm8=");
        assert_eq!(base64(b"foo"), "Zm9v");
        assert_eq!(base64(b"foobar"), "Zm9vYmFy");
    }

    #[test]
    fn crx_ids_become_letters() {
        assert_eq!(id_from_crx_id(&[0x00, 0x1f, 0xf0]), "aabppa");
    }

    #[test]
    fn rejects_what_isnt_a_crx3() {
        assert!(verify_crx(b"PK\x03\x04", HUNT_EXTENSION_ID).is_err());
        let mut v2 = b"Cr24".to_vec();
        v2.extend_from_slice(&2u32.to_le_bytes());
        v2.extend_from_slice(&0u32.to_le_bytes());
        assert!(verify_crx(&v2, HUNT_EXTENSION_ID).is_err());
    }

    #[test]
    fn protobuf_fields_are_read_and_bounded() {
        // field 1 (bytes "ab"), field 2 varint 5, field 10000 (bytes "z").
        let msg = [0x0a, 0x02, b'a', b'b', 0x10, 0x05, 0x82, 0xf1, 0x04, 0x01, b'z'];
        let f = fields(&msg).unwrap();
        assert_eq!(f, vec![(1, &b"ab"[..]), (10000, &b"z"[..])]);
        assert!(fields(&[0x0a, 0x05, b'a']).is_none());
    }

    /// A real package: HUNT_CRX=<path to a downloaded .crx> cargo test -- --ignored real_crx
    #[test]
    #[ignore]
    fn real_crx_verifies() {
        let path = std::env::var("HUNT_CRX").expect("HUNT_CRX");
        let bytes = std::fs::read(path).unwrap();
        let (zip, key) = verify_crx(&bytes, HUNT_EXTENSION_ID).unwrap();
        let mut tampered = bytes.clone();
        let last = tampered.len() - 1;
        tampered[last] ^= 1;
        assert!(verify_crx(&tampered, HUNT_EXTENSION_ID).is_err());
        let dir = std::env::temp_dir().join(format!("hunt-store-test-{}", std::process::id()));
        install(zip, key, &dir, "0").unwrap();
        assert!(has_key(&installed(&dir).unwrap().0));
        let (_, version) = installed(&dir).unwrap();
        println!("unpacked {version}");
        std::fs::remove_dir_all(dir).unwrap();
    }
}
