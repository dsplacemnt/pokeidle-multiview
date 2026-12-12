//! "Away" instead of minimized or hidden in the tray: the main window stays shown but moves
//! off-screen. WebView2 stops rendering the pages of a minimized or hidden window, and a Twitch
//! player that loads or restarts then never starts again (Kick's does), so the health checks
//! reloaded those pages all night long. Off-screen, every page keeps running as if watched.
//!
//! To Windows the away window is still a normal, restored window, which used to bring it back
//! on its own: Windows hands the focus to it when the last other window is minimized or closed,
//! and "minimize all" (Win+M) minimized it. So while away:
//! - it can't be activated (WS_EX_NOACTIVATE: Windows never hands it the focus), and focus that
//!   reaches it anyway never brings it back;
//! - minimized by anything, it just goes back off-screen;
//! - its taskbar button is a stand-in: a small window of its own that really is minimized
//!   (Windows never hands the focus to those either). Restoring the stand-in (its taskbar button,
//!   Alt+Tab) brings the main window back; closing it closes the main window. It's kept on the
//!   main window's screen: with several, Windows can show a button only on the taskbar of the
//!   screen its window is on.
//!
//! In the tray there's no taskbar button at all; the tray icon brings the window back. Either
//! way the window returns where it was, with the same size and maximized state.

use std::ffi::c_void;
use std::sync::atomic::{AtomicBool, AtomicUsize, Ordering};
use std::sync::Mutex;

use tauri::{Manager, Window};

// Filled in by Windows (a Win32 layout): not every field is read.
#[allow(dead_code)]
#[repr(C)]
#[derive(Clone, Copy, Default)]
struct Point {
    x: i32,
    y: i32,
}

// Filled in by Windows (a Win32 layout): not every field is read.
#[allow(dead_code)]
#[repr(C)]
#[derive(Clone, Copy, Default)]
struct WinRect {
    left: i32,
    top: i32,
    right: i32,
    bottom: i32,
}

#[repr(C)]
#[derive(Clone, Copy, Default)]
struct WindowPlacement {
    length: u32,
    flags: u32,
    show_cmd: u32,
    min_position: Point,
    max_position: Point,
    normal_position: WinRect,
}

type WndProc = unsafe extern "system" fn(*mut c_void, u32, usize, isize) -> isize;

#[repr(C)]
struct WndClassExW {
    size: u32,
    style: u32,
    wnd_proc: WndProc,
    cls_extra: i32,
    wnd_extra: i32,
    instance: *mut c_void,
    icon: *mut c_void,
    cursor: *mut c_void,
    background: *mut c_void,
    menu_name: *const u16,
    class_name: *const u16,
    icon_small: *mut c_void,
}

#[link(name = "user32")]
unsafe extern "system" {
    fn GetWindowPlacement(hwnd: *mut c_void, placement: *mut WindowPlacement) -> i32;
    fn SetWindowPlacement(hwnd: *mut c_void, placement: *const WindowPlacement) -> i32;
    fn ShowWindow(hwnd: *mut c_void, cmd: i32) -> i32;
    fn IsIconic(hwnd: *mut c_void) -> i32;
    fn SetWindowPos(
        hwnd: *mut c_void,
        after: *mut c_void,
        x: i32,
        y: i32,
        cx: i32,
        cy: i32,
        flags: u32,
    ) -> i32;
    fn GetForegroundWindow() -> *mut c_void;
    fn SetForegroundWindow(hwnd: *mut c_void) -> i32;
    fn GetShellWindow() -> *mut c_void;
    fn GetWindowLongPtrW(hwnd: *mut c_void, index: i32) -> isize;
    fn SetWindowLongPtrW(hwnd: *mut c_void, index: i32, value: isize) -> isize;
    fn RegisterClassExW(class: *const WndClassExW) -> u16;
    fn CreateWindowExW(
        ex_style: u32,
        class_name: *const u16,
        title: *const u16,
        style: u32,
        x: i32,
        y: i32,
        w: i32,
        h: i32,
        parent: *mut c_void,
        menu: *mut c_void,
        instance: *mut c_void,
        param: *mut c_void,
    ) -> *mut c_void;
    fn DefWindowProcW(hwnd: *mut c_void, msg: u32, wparam: usize, lparam: isize) -> isize;
    fn SendMessageW(hwnd: *mut c_void, msg: u32, wparam: usize, lparam: isize) -> isize;
    fn GetClassLongPtrW(hwnd: *mut c_void, index: i32) -> usize;
}

#[link(name = "kernel32")]
unsafe extern "system" {
    fn GetModuleHandleW(name: *const u16) -> *mut c_void;
}

/// SetWindowPos "insert after": the bottom of the window stack.
const HWND_BOTTOM: *mut c_void = 1 as *mut c_void;

const SW_HIDE: i32 = 0;
const SW_SHOWNORMAL: u32 = 1;
const SW_SHOWMINIMIZED: u32 = 2;
const SW_SHOWMAXIMIZED: u32 = 3;
const SW_SHOWNOACTIVATE: u32 = 4;
const SW_MINIMIZE: i32 = 6;
const SW_SHOWMINNOACTIVE: i32 = 7;
const WPF_RESTORETOMAXIMIZED: u32 = 2;
const SWP_NOSIZE: u32 = 0x0001;
const SWP_NOMOVE: u32 = 0x0002;
const SWP_NOACTIVATE: u32 = 0x0010;
const GWL_EXSTYLE: i32 = -20;
const WS_EX_NOACTIVATE: isize = 0x0800_0000;
const WS_EX_APPWINDOW: u32 = 0x0004_0000;
const WS_OVERLAPPEDWINDOW: u32 = 0x00CF_0000;
const WM_CLOSE: u32 = 0x0010;
const WM_QUERYOPEN: u32 = 0x0013;
const WM_SYSCOMMAND: u32 = 0x0112;
const WM_GETICON: u32 = 0x007F;
const WM_SETICON: u32 = 0x0080;
const SC_RESTORE: usize = 0xF120;
const ICON_SMALL: usize = 0;
const ICON_BIG: usize = 1;
const GCLP_HICON: i32 = -14;
const GCLP_HICONSM: i32 = -34;

/// Far left of any screen setup (Windows parks minimized windows at -32000).
const AWAY_X: i32 = -30000;

struct Away {
    /// Where the window was (its normal rect) and whether it was maximized.
    placement: WindowPlacement,
    maximized: bool,
    /// Sent to the tray (no taskbar button) rather than minimized.
    tray: bool,
}

static AWAY: Mutex<Option<Away>> = Mutex::new(None);
/// Set while the window is being moved, so the resize events this causes are ignored.
static MOVING: AtomicBool = AtomicBool::new(false);

fn hwnd(window: &Window) -> Option<*mut c_void> {
    window.hwnd().ok().map(|h| h.0)
}

fn placement(hwnd: *mut c_void) -> Option<WindowPlacement> {
    let mut wp = WindowPlacement {
        length: size_of::<WindowPlacement>() as u32,
        ..Default::default()
    };
    (unsafe { GetWindowPlacement(hwnd, &mut wp) } != 0).then_some(wp)
}

/// Whether the window is away (off-screen, standing for minimized or in the tray).
pub fn is_away() -> bool {
    AWAY.lock().unwrap().is_some()
}

/// Whether the window is being moved away or back right now.
pub fn moving() -> bool {
    MOVING.load(Ordering::SeqCst)
}

/// Whether the window is away in the tray (no taskbar button).
pub fn in_tray() -> bool {
    AWAY.lock().unwrap().as_ref().is_some_and(|a| a.tray)
}

/// Restored (not maximized, not activated) and moved off-screen, at the bottom of the window
/// stack. Windows keeps a placement's rect on a screen, a plain move it doesn't, hence both.
fn park(hwnd: *mut c_void, wp: WindowPlacement) {
    let mut normal = wp;
    normal.flags = 0;
    normal.show_cmd = SW_SHOWNOACTIVATE;
    unsafe {
        SetWindowPlacement(hwnd, &normal);
        SetWindowPos(hwnd, HWND_BOTTOM, AWAY_X, wp.normal_position.top, 0, 0, SWP_NOSIZE | SWP_NOACTIVATE);
    }
}

fn set_no_activate(hwnd: *mut c_void, on: bool) {
    unsafe {
        let ex = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
        let next = if on { ex | WS_EX_NOACTIVATE } else { ex & !WS_EX_NOACTIVATE };
        if next != ex {
            SetWindowLongPtrW(hwnd, GWL_EXSTYLE, next);
        }
    }
}

/// Moves the window off-screen. `tray`: no taskbar button; otherwise the stand-in's. Already
/// away: the taskbar button follows `tray`, and a window something minimized (Win+M) goes back
/// off-screen instead of coming back.
pub fn send(window: &Window, tray: bool) {
    let Some(hwnd) = hwnd(window) else { return };
    MOVING.store(true, Ordering::SeqCst);
    // No lock is held across the window calls below: they send events that read this state.
    let already = {
        let mut away = AWAY.lock().unwrap();
        away.as_mut().map(|a| a.tray = tray).is_some()
    };
    let iconic = unsafe { IsIconic(hwnd) } != 0;
    if !already {
        if let Some(wp) = placement(hwnd) {
            let maximized = if iconic || wp.show_cmd == SW_SHOWMINIMIZED {
                wp.flags & WPF_RESTORETOMAXIMIZED != 0
            } else {
                window.is_maximized().unwrap_or(false)
            };
            *AWAY.lock().unwrap() = Some(Away {
                placement: wp,
                maximized,
                tray,
            });
            if !iconic && window.is_visible().unwrap_or(false) {
                // Minimizing first hands the focus to the window behind, like a real minimize
                // (otherwise the keyboard would still type into the window nobody sees).
                unsafe { ShowWindow(hwnd, SW_MINIMIZE) };
            }
            set_no_activate(hwnd, true);
            park(hwnd, wp);
        }
    } else if iconic {
        if let Some(wp) = placement(hwnd) {
            set_no_activate(hwnd, true);
            park(hwnd, wp);
            println!("[window] minimized while away: back off-screen");
        }
    }
    // The taskbar button is the stand-in's (minimized) or none (tray).
    let _ = window.set_skip_taskbar(true);
    stand_in(window, !tray);
    // With no other window to take it, a minimized window stays the active one: the keyboard
    // would type into a window nobody sees.
    refuse_focus(window);
    MOVING.store(false, Ordering::SeqCst);
    if !already || iconic {
        println!("[window] away (tray: {tray})");
    }
}

/// Brings the window back where it was (no-op when it isn't away). Returns whether it was.
pub fn bring_back(window: &Window) -> bool {
    let taken = AWAY.lock().unwrap().take();
    let Some(a) = taken else { return false };
    MOVING.store(true, Ordering::SeqCst);
    stand_in(window, false);
    if let Some(hwnd) = hwnd(window) {
        set_no_activate(hwnd, false);
        let mut wp = a.placement;
        wp.flags = 0;
        wp.show_cmd = if a.maximized {
            SW_SHOWMAXIMIZED
        } else {
            SW_SHOWNORMAL
        };
        unsafe { SetWindowPlacement(hwnd, &wp) };
    }
    let _ = window.set_skip_taskbar(false);
    let _ = window.set_focus();
    MOVING.store(false, Ordering::SeqCst);
    println!("[window] back");
    true
}

/// Focus that reached the away window anyway (WS_EX_NOACTIVATE keeps Windows from handing it
/// on, but a page can still take it): the window stays away and the focus goes to the desktop,
/// as if it were really minimized (otherwise typing would go into a window nobody sees).
pub fn refuse_focus(window: &Window) {
    let Some(hwnd) = hwnd(window) else { return };
    unsafe {
        if GetForegroundWindow() == hwnd {
            let desktop = GetShellWindow();
            let ok = !desktop.is_null() && SetForegroundWindow(desktop) != 0;
            println!("[window] focus to the desktop: {}", if ok { "ok" } else { "refused by Windows" });
        }
        SetWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE);
    }
}

/// The maximized state to save while away (the off-screen window itself isn't maximized).
pub fn saved_maximized() -> Option<bool> {
    AWAY.lock().unwrap().as_ref().map(|a| a.maximized)
}

// ---------------------------------------------------------------- the taskbar stand-in

/// The stand-in window (0 = not made yet), and the main window it stands for.
static STAND_IN: AtomicUsize = AtomicUsize::new(0);
static MAIN: Mutex<Option<Window>> = Mutex::new(None);

fn wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

/// Shows the stand-in minimized (its taskbar button) or hides it. Only on the UI thread.
fn stand_in(window: &Window, shown: bool) {
    let mut hwnd = STAND_IN.load(Ordering::SeqCst) as *mut c_void;
    if !shown {
        if !hwnd.is_null() {
            unsafe { ShowWindow(hwnd, SW_HIDE) };
        }
        return;
    }
    *MAIN.lock().unwrap() = Some(window.clone());
    if hwnd.is_null() {
        hwnd = create_stand_in(window);
        if hwnd.is_null() {
            // No stand-in: the main window keeps its own button, as before.
            eprintln!("[window] could not make the taskbar stand-in");
            let _ = window.set_skip_taskbar(false);
            return;
        }
        STAND_IN.store(hwnd as usize, Ordering::SeqCst);
    }
    // Where the main window was, before the button shows: left where it was made, the button
    // could land on another screen's taskbar, as if the app had gone to the tray.
    let main_at = AWAY.lock().unwrap().as_ref().map(|a| a.placement);
    unsafe {
        if let Some(mut wp) = main_at {
            wp.flags = 0;
            wp.show_cmd = SW_HIDE as u32;
            SetWindowPlacement(hwnd, &wp);
        }
        ShowWindow(hwnd, SW_SHOWMINNOACTIVE);
    }
}

fn create_stand_in(window: &Window) -> *mut c_void {
    let Some(main) = hwnd(window) else { return std::ptr::null_mut() };
    let class = wide("PokeIdleMultiviewTaskbar");
    let title = wide(&window.title().unwrap_or_else(|_| "PokeIdle Multiview".into()));
    unsafe {
        let instance = GetModuleHandleW(std::ptr::null());
        // The app's icons, from the main window.
        let mut big = SendMessageW(main, WM_GETICON, ICON_BIG, 0) as *mut c_void;
        if big.is_null() {
            big = GetClassLongPtrW(main, GCLP_HICON) as *mut c_void;
        }
        let mut small = SendMessageW(main, WM_GETICON, ICON_SMALL, 0) as *mut c_void;
        if small.is_null() {
            small = GetClassLongPtrW(main, GCLP_HICONSM) as *mut c_void;
        }
        let wc = WndClassExW {
            size: size_of::<WndClassExW>() as u32,
            style: 0,
            wnd_proc: stand_in_proc,
            cls_extra: 0,
            wnd_extra: 0,
            instance,
            icon: big,
            cursor: std::ptr::null_mut(),
            background: std::ptr::null_mut(),
            menu_name: std::ptr::null(),
            class_name: class.as_ptr(),
            icon_small: small,
        };
        // Registering twice fails harmlessly (the class is already there).
        RegisterClassExW(&wc);
        let hwnd = CreateWindowExW(
            WS_EX_APPWINDOW,
            class.as_ptr(),
            title.as_ptr(),
            WS_OVERLAPPEDWINDOW,
            AWAY_X,
            0,
            320,
            200,
            std::ptr::null_mut(),
            std::ptr::null_mut(),
            instance,
            std::ptr::null_mut(),
        );
        if !hwnd.is_null() {
            if !big.is_null() {
                SendMessageW(hwnd, WM_SETICON, ICON_BIG, big as isize);
            }
            if !small.is_null() {
                SendMessageW(hwnd, WM_SETICON, ICON_SMALL, small as isize);
            }
        }
        hwnd
    }
}

/// The stand-in never opens: asked to (its taskbar button, Alt+Tab), it brings the main window
/// back instead; closed (the taskbar's "Close window"), it closes the main window.
unsafe extern "system" fn stand_in_proc(hwnd: *mut c_void, msg: u32, wparam: usize, lparam: isize) -> isize {
    let restore = msg == WM_QUERYOPEN || (msg == WM_SYSCOMMAND && wparam & 0xFFF0 == SC_RESTORE);
    if restore || msg == WM_CLOSE {
        let main = MAIN.lock().unwrap().clone();
        if let Some(main) = main {
            let app = main.app_handle().clone();
            // After this message is handled: bringing the window back hides the stand-in.
            let _ = app.run_on_main_thread(move || {
                if restore {
                    println!("[window] taskbar button: back");
                    crate::tray::show_main(main.app_handle());
                } else {
                    println!("[window] taskbar button: close");
                    let _ = main.close();
                }
            });
        }
        return 0;
    }
    unsafe { DefWindowProcW(hwnd, msg, wparam, lparam) }
}
