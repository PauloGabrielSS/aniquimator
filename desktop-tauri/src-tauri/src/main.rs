// Aniquimator Beta para Windows, em Tauri: abre o site publicado numa janela
// própria (WebView2 do Windows), com login pelo navegador, Discord Rich
// Presence, avisos do Windows, mini-janela e atualização pelos Releases do
// repositório do beta. Fica instalado ao lado do app em Electron (desktop/):
// nome, identificador e protocolo de login são outros.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod discord;
mod update;

use base64::Engine;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use sha2::{Digest, Sha256};
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::{LazyLock, Mutex};
use std::time::{Duration, Instant};
use tauri::webview::{NewWindowResponse, PageLoadEvent};
use tauri::window::Color;
use tauri::{AppHandle, Manager, RunEvent, Url, UserAttentionType, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent, Wry};
use tauri_plugin_opener::OpenerExt;

const DEFAULT_SITE: &str = "https://aniquimator.onrender.com";
const SCHEME: &str = "aniquimator-beta";
const BRIDGE: &str = include_str!("bridge.js");
const CHECK_EVERY: Duration = Duration::from_secs(4 * 60 * 60);
const BG: Color = Color(0xef, 0xf1, 0xee, 0xff);

/// O site publicado. Só em build de desenvolvimento dá para trocar (ANIQ_SITE=http://localhost:3000).
static SITE: LazyLock<String> = LazyLock::new(|| {
    let dev = cfg!(debug_assertions).then(|| std::env::var("ANIQ_SITE").ok()).flatten();
    dev.filter(|s| s.starts_with("http")).unwrap_or_else(|| DEFAULT_SITE.into()).trim_end_matches('/').to_string()
});

fn is_site(u: &Url) -> bool {
    Url::parse(&SITE).map(|s| s.origin() == u.origin()).unwrap_or(false)
}

/// A página local de espera (dist/index.html).
fn is_local(u: &Url) -> bool {
    u.scheme() == "tauri" || u.host_str() == Some("tauri.localhost") || u.scheme() == "about"
}

/* ---------- Preferências (um JSON na pasta de configuração do app) ---------- */

#[derive(Serialize, Deserialize, Clone)]
#[serde(default, rename_all = "camelCase")]
struct Prefs {
    discord: bool,
    discord_name: bool,
    discord_invite: bool,
    notify: bool,
    flash: bool,
    mini_pinned: bool,
}

impl Default for Prefs {
    fn default() -> Self {
        Prefs { discord: true, discord_name: true, discord_invite: false, notify: true, flash: true, mini_pinned: true }
    }
}

fn prefs_file(app: &AppHandle) -> Option<std::path::PathBuf> {
    app.path().app_config_dir().ok().map(|d| d.join("preferencias.json"))
}

fn load_prefs(app: &AppHandle) -> Prefs {
    prefs_file(app).and_then(|p| std::fs::read_to_string(p).ok()).and_then(|t| serde_json::from_str(&t).ok()).unwrap_or_default()
}

fn save_prefs(app: &AppHandle, p: &Prefs) {
    if let Some(f) = prefs_file(app) {
        if let Some(dir) = f.parent() {
            let _ = std::fs::create_dir_all(dir);
        }
        let _ = std::fs::write(f, serde_json::to_string(p).unwrap_or_default()); // sem permissão: vale só nesta sessão
    }
}

/* ---------- Estado do app ---------- */

struct Shared {
    prefs: Mutex<Prefs>,
    update: Mutex<update::Update>,
    presence: discord::Presence,
    /// verificador do login em andamento e quando começou (vale 10 min)
    login: Mutex<Option<(String, Instant)>>,
    windows: AtomicU32,
}

fn shared(app: &AppHandle) -> tauri::State<'_, Shared> {
    app.state::<Shared>()
}

fn version(app: &AppHandle) -> String {
    app.package_info().version.to_string()
}

fn snapshot(app: &AppHandle) -> Value {
    let s = shared(app);
    let p = s.prefs.lock().unwrap().clone();
    let displays = app.get_webview_window("main").and_then(|w| w.available_monitors().ok()).map_or(1, |m| m.len().max(1));
    json!({
        "version": version(app),
        "engine": "tauri",
        "settings": { "discord": p.discord, "discordName": p.discord_name, "discordInvite": p.discord_invite, "notify": p.notify, "flash": p.flash },
        "mini": app.get_webview_window("mini").is_some(),
        "displays": displays,
        "discord": s.presence.state(),
        "update": s.update.lock().unwrap().clone(),
    })
}

/// Manda um aviso para a ponte (window.__aniqPush) de uma janela que está no site.
fn push(w: &WebviewWindow, channel: &str, data: &Value) {
    if w.url().map(|u| is_site(&u)).unwrap_or(false) {
        let _ = w.eval(format!("window.__aniqPush&&window.__aniqPush({},{})", json!(channel), data));
    }
}

fn publish(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        push(&w, "state", &snapshot(app));
    }
}

/// Só o site publicado, na janela de cima, chama os comandos.
fn trusted(w: &WebviewWindow) -> bool {
    w.url().map(|u| is_site(&u)).unwrap_or(false)
}

/// Caminho do site ("/groups/abc"), sem esquema nem host: a janela só troca de tela.
fn clean_route(r: &str) -> Option<String> {
    let ok = r.len() <= 300 && r.starts_with('/') && !r.starts_with("//") && r.chars().all(|c| c.is_ascii_alphanumeric() || "/_-.?=&%".contains(c));
    ok.then(|| r.to_string())
}

fn text(v: &Value, max: usize) -> String {
    v.as_str().unwrap_or("").split_whitespace().collect::<Vec<_>>().join(" ").chars().take(max).collect()
}

/* ---------- Janelas ---------- */

fn open_outside(app: &AppHandle, u: &Url) {
    if matches!(u.scheme(), "http" | "https" | "mailto") {
        let _ = app.opener().open_url(u.as_str(), None::<&str>);
    }
}

fn bridge_script(app: &AppHandle) -> String {
    BRIDGE.replace("__SITE__", &SITE).replace("__VERSION__", &version(app))
}

/// Janela com as regras de sempre: só o site (e a página de espera) navegam
/// dentro dela; o resto abre no navegador.
fn builder<'a>(app: &'a AppHandle, label: &str, url: WebviewUrl, title: &str) -> WebviewWindowBuilder<'a, Wry, AppHandle> {
    let nav = app.clone();
    let popup = app.clone();
    WebviewWindowBuilder::new(app, label, url)
        .title(title)
        .background_color(BG)
        .initialization_script(bridge_script(app))
        .on_navigation(move |u| {
            if is_site(u) || is_local(u) {
                return true;
            }
            open_outside(&nav, u);
            false
        })
        .on_new_window(move |u, _| {
            open_outside(&popup, &u);
            NewWindowResponse::Deny
        })
}

fn smoke() -> bool {
    std::env::args().any(|a| a == "--smoke-test")
}

fn create_main(app: &AppHandle) -> tauri::Result<WebviewWindow> {
    let w = builder(app, "main", WebviewUrl::App("index.html".into()), "Aniquimator Beta")
        .inner_size(1280.0, 820.0)
        .min_inner_size(420.0, 560.0)
        .on_page_load(|w, p| {
            if p.event() != PageLoadEvent::Finished || !is_site(p.url()) {
                return;
            }
            if smoke() {
                // O teste só passa se a ponte chegar ao app: getState → state_get encerra com sucesso.
                let _ = w.eval("setTimeout(()=>window.aniqDesktop&&window.aniqDesktop.getState(),1000)");
            } else {
                publish(w.app_handle());
            }
        })
        .build()?;
    let app2 = app.clone();
    w.on_window_event(move |e| {
        if let WindowEvent::Destroyed = e {
            // A mini-janela e as outras não ficam sozinhas.
            for (label, other) in app2.webview_windows() {
                if label != "main" {
                    let _ = other.close();
                }
            }
        }
    });
    Ok(w)
}

fn focus_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.unminimize();
        let _ = w.show();
        let _ = w.set_focus();
    }
}

fn open_mini(app: &AppHandle, tab: Option<String>) {
    let tab = tab.filter(|t| t.len() <= 20 && t.chars().all(|c| c.is_ascii_alphanumeric()));
    if let Some(m) = app.get_webview_window("mini") {
        let _ = m.unminimize();
        let _ = m.show();
        let _ = m.set_focus();
        if let Some(t) = tab {
            push(&m, "mini:tab", &json!(t));
        }
        return;
    }
    let pinned = shared(app).prefs.lock().unwrap().mini_pinned;
    let q = tab.map(|t| format!("?aba={t}")).unwrap_or_default();
    let Ok(url) = Url::parse(&format!("{}/#/mini{q}", *SITE)) else { return };
    let built = builder(app, "mini", WebviewUrl::External(url), "Aniquimator · mini")
        .inner_size(320.0, 480.0)
        .min_inner_size(240.0, 220.0)
        .maximizable(false)
        .always_on_top(pinned)
        .build();
    if let Ok(m) = built {
        let app2 = app.clone();
        m.on_window_event(move |e| {
            if let WindowEvent::Destroyed = e {
                publish(&app2);
            }
        });
    }
    publish(app);
}

/// Uma tela do site numa janela própria; no máximo 6 ao mesmo tempo.
fn extra_window(app: &AppHandle, kind: &str, url: String, title: &str) -> Option<WebviewWindow> {
    let open = app.webview_windows().keys().filter(|l| l.starts_with("extra-") || l.starts_with("tv-")).count();
    if open >= 6 {
        return None;
    }
    let n = shared(app).windows.fetch_add(1, Ordering::Relaxed);
    let url = Url::parse(&url).ok()?;
    builder(app, &format!("{kind}-{n}"), WebviewUrl::External(url), title).inner_size(900.0, 760.0).min_inner_size(360.0, 300.0).build().ok()
}

/* ---------- Login pelo navegador ---------- */

fn b64(bytes: &[u8]) -> String {
    base64::engine::general_purpose::URL_SAFE_NO_PAD.encode(bytes)
}

fn handle_link(app: &AppHandle, link: &str) {
    let Ok(u) = Url::parse(link) else { return };
    if u.scheme() != SCHEME || u.host_str() != Some("login") {
        return;
    }
    focus_main(app);
    let code = u.query_pairs().find(|(k, _)| k == "code").map(|(_, v)| v.to_string()).unwrap_or_default();
    let ok = (20..=200).contains(&code.len()) && code.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    let pending = shared(app).login.lock().unwrap().take();
    if let (true, Some((verifier, at))) = (ok, pending) {
        if at.elapsed() < Duration::from_secs(600) {
            if let Some(w) = app.get_webview_window("main") {
                push(&w, "login:code", &json!({ "code": code, "verifier": verifier }));
            }
        }
    }
}

/* ---------- Atualização ---------- */

fn set_update(app: &AppHandle, status: &'static str, version: Option<String>, percent: u32) {
    *shared(app).update.lock().unwrap() = update::Update { status, version, percent };
    publish(app);
}

async fn check_update(app: AppHandle) {
    if matches!(shared(&app).update.lock().unwrap().status, "dev" | "checking" | "downloading" | "ready" | "installing") {
        return;
    }
    set_update(&app, "checking", None, 0);
    let Ok(current) = semver::Version::parse(&version(&app)) else { return set_update(&app, "error", None, 0) };
    match update::find(&current).await {
        Err(_) => set_update(&app, "error", None, 0),
        Ok(None) => set_update(&app, "latest", None, 0),
        Ok(Some(found)) => {
            let v = found.version.to_string();
            set_update(&app, "downloading", Some(v.clone()), 0);
            let progress_app = app.clone();
            let progress_v = v.clone();
            match update::download(&found, move |p| set_update(&progress_app, "downloading", Some(progress_v.clone()), p)).await {
                Ok(_) => set_update(&app, "ready", Some(v), 100),
                Err(_) => set_update(&app, "error", None, 0),
            }
        }
    }
}

/* ---------- Comandos chamados pelo site (bridge.js) ---------- */

#[tauri::command]
fn state_get(app: AppHandle, w: WebviewWindow) -> Option<Value> {
    if smoke() && trusted(&w) {
        println!("smoke ok {}", version(&app));
        app.exit(0);
    }
    trusted(&w).then(|| snapshot(&app))
}

#[tauri::command]
fn settings_set(app: AppHandle, w: WebviewWindow, patch: Value) -> Option<Value> {
    if !trusted(&w) {
        return None;
    }
    let s = shared(&app);
    let mut discord = None;
    {
        let mut p = s.prefs.lock().unwrap();
        let get = |k: &str| patch.get(k).and_then(Value::as_bool);
        if let Some(v) = get("discord") {
            p.discord = v;
            discord = Some(v);
        }
        if let Some(v) = get("discordName") {
            p.discord_name = v;
        }
        if let Some(v) = get("discordInvite") {
            p.discord_invite = v;
        }
        if let Some(v) = get("notify") {
            p.notify = v;
        }
        if let Some(v) = get("flash") {
            p.flash = v;
        }
        save_prefs(&app, &p);
    }
    if discord.is_some() {
        s.presence.configure(None, discord);
    }
    publish(&app);
    Some(snapshot(&app))
}

#[tauri::command]
fn login_start(app: AppHandle, w: WebviewWindow) {
    if !trusted(&w) {
        return;
    }
    let mut buf = [0u8; 32];
    if getrandom::fill(&mut buf).is_err() {
        return;
    }
    let verifier = b64(&buf);
    let challenge = b64(&Sha256::digest(verifier.as_bytes()));
    *shared(&app).login.lock().unwrap() = Some((verifier, Instant::now()));
    let _ = app.opener().open_url(format!("{}/#/desktop-login?c={challenge}&app=beta", *SITE), None::<&str>);
}

#[tauri::command]
fn discord_activity(app: AppHandle, w: WebviewWindow, activity: Option<Value>) {
    if !trusted(&w) {
        return;
    }
    let s = shared(&app);
    let invite = s.prefs.lock().unwrap().discord_invite;
    let a = activity.filter(Value::is_object).map(|mut a| {
        if !invite {
            a["invite"] = Value::Null;
        }
        a
    });
    s.presence.set_activity(a);
}

/// Só avisa com a janela principal fora da frente: à vista, o aviso do site basta.
#[tauri::command]
fn notify(app: AppHandle, w: WebviewWindow, n: Value) -> bool {
    if !trusted(&w) {
        return false;
    }
    let title = text(&n["title"], 120);
    let Some(main) = app.get_webview_window("main") else { return false };
    if title.is_empty() || (main.is_focused().unwrap_or(false) && !main.is_minimized().unwrap_or(false)) {
        return false;
    }
    let p = shared(&app).prefs.lock().unwrap().clone();
    if n["flash"] == true && p.flash {
        let _ = main.request_user_attention(Some(UserAttentionType::Informational));
    }
    if !p.notify {
        return false;
    }
    show_notice(&app, title, text(&n["body"], 240), text(&n["key"], 160))
}

#[cfg(windows)]
fn show_notice(app: &AppHandle, title: String, body: String, key: String) -> bool {
    use tauri_winrt_notification::Toast;
    let id = if cfg!(debug_assertions) { Toast::POWERSHELL_APP_ID.to_string() } else { app.config().identifier.clone() };
    let app = app.clone();
    // A notificação precisa continuar viva para o clique chegar até aqui.
    std::thread::spawn(move || {
        let click = app.clone();
        let toast = Toast::new(&id).title(&title).text1(&body).on_activated(move |_| {
            focus_main(&click);
            if let Some(w) = click.get_webview_window("main") {
                push(&w, "notify:click", &json!(key));
            }
            Ok(())
        });
        if toast.show().is_ok() {
            std::thread::sleep(Duration::from_secs(600));
        }
    });
    true
}

#[cfg(not(windows))]
fn show_notice(_: &AppHandle, _: String, _: String, _: String) -> bool {
    false
}

#[tauri::command]
fn attention(app: AppHandle, w: WebviewWindow) {
    if !trusted(&w) || !shared(&app).prefs.lock().unwrap().flash {
        return;
    }
    if let Some(main) = app.get_webview_window("main") {
        if !main.is_focused().unwrap_or(false) {
            let _ = main.request_user_attention(Some(UserAttentionType::Informational));
        }
    }
}

/// Bolinha do contador desenhada pelo site (PNG pequeno) por cima do ícone na barra de tarefas.
#[tauri::command]
fn badge(app: AppHandle, w: WebviewWindow, count: f64, image: Option<String>) {
    if !trusted(&w) {
        return;
    }
    #[cfg(windows)]
    {
        let Some(main) = app.get_webview_window("main") else { return };
        let png = image
            .filter(|_| count >= 1.0)
            .filter(|i| i.len() <= 20_000)
            .and_then(|i| i.strip_prefix("data:image/png;base64,").map(String::from))
            .and_then(|b| base64::engine::general_purpose::STANDARD.decode(b).ok());
        let icon = png.as_deref().and_then(|b| tauri::image::Image::from_bytes(b).ok());
        let _ = main.set_overlay_icon(icon);
    }
    #[cfg(not(windows))]
    let _ = (app, count, image);
}

#[tauri::command]
fn mini_open(app: AppHandle, w: WebviewWindow, tab: Option<String>) {
    if trusted(&w) {
        open_mini(&app, tab);
    }
}

#[tauri::command]
fn mini_pin(app: AppHandle, w: WebviewWindow, on: bool) -> bool {
    if !trusted(&w) {
        return false;
    }
    let s = shared(&app);
    let mut p = s.prefs.lock().unwrap();
    p.mini_pinned = on;
    save_prefs(&app, &p);
    if let Some(m) = app.get_webview_window("mini") {
        let _ = m.set_always_on_top(on);
    }
    on
}

#[tauri::command]
fn mini_pinned(app: AppHandle) -> bool {
    shared(&app).prefs.lock().unwrap().mini_pinned
}

#[tauri::command]
fn show(app: AppHandle, w: WebviewWindow, route: String) {
    if !trusted(&w) {
        return;
    }
    focus_main(&app);
    if let (Some(r), Some(main)) = (clean_route(&route), app.get_webview_window("main")) {
        push(&main, "navigate", &json!(r));
    }
}

#[tauri::command]
fn window_open(app: AppHandle, w: WebviewWindow, route: String) {
    if let (true, Some(r)) = (trusted(&w), clean_route(&route)) {
        extra_window(&app, "extra", format!("{}/?janela=extra#{r}", *SITE), "Aniquimator Beta");
    }
}

/// Tela para os jogadores: em tela cheia no outro monitor, se houver.
#[tauri::command]
fn tv_open(app: AppHandle, w: WebviewWindow, gid: String) {
    let ok = (1..=64).contains(&gid.len()) && gid.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if !trusted(&w) || !ok {
        return;
    }
    let here = w.current_monitor().ok().flatten();
    let other = w.available_monitors().unwrap_or_default().into_iter().find(|m| here.as_ref().map_or(false, |h| h.position() != m.position()));
    if let Some(tv) = extra_window(&app, "tv", format!("{}/?janela=tv#/tv/{gid}", *SITE), "Aniquimator · tela da mesa") {
        let _ = tv.set_background_color(Some(Color(0x0b, 0x0d, 0x14, 0xff)));
        if let Some(m) = other {
            let p = m.position();
            let _ = tv.set_position(tauri::PhysicalPosition::new(p.x + 40, p.y + 40));
            let _ = tv.set_fullscreen(true);
        }
    }
}

#[tauri::command]
async fn update_check(app: AppHandle, w: WebviewWindow) -> Result<(), ()> {
    if trusted(&w) {
        check_update(app).await;
    }
    Ok(())
}

#[tauri::command]
fn update_install(app: AppHandle, w: WebviewWindow) {
    if !trusted(&w) || shared(&app).update.lock().unwrap().status != "ready" {
        return;
    }
    set_update(&app, "installing", None, 100);
    update::run_installer(true);
    app.exit(0);
}

#[tauri::command]
fn relaunch(app: AppHandle, w: WebviewWindow) {
    if trusted(&w) {
        app.restart();
    }
}

/* ---------- Início ---------- */

async fn load_discord_id(app: AppHandle) {
    let id = async {
        let r = reqwest::Client::new().get(format!("{}/desktop.json", *SITE)).timeout(Duration::from_secs(20)).send().await.ok()?;
        let cfg: Value = r.json().await.ok()?;
        cfg["discordClientId"].as_str().map(String::from)
    }
    .await;
    let s = shared(&app);
    let on = s.prefs.lock().unwrap().discord;
    s.presence.configure(Some(id.unwrap_or_default()), Some(on));
}

fn main() {
    let builder = tauri::Builder::default()
        // Primeiro plugin: uma segunda abertura (link de login, atalho) vai para a janela que já está aberta.
        .plugin(tauri_plugin_single_instance::init(|app, argv, _| {
            match argv.iter().find(|a| a.starts_with(&format!("{SCHEME}://"))) {
                Some(link) => handle_link(app, link),
                None => focus_main(app),
            }
        }))
        .plugin(tauri_plugin_deep_link::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_window_state::Builder::default().with_filter(|label| label == "main" || label == "mini").build())
        .invoke_handler(tauri::generate_handler![
            state_get, settings_set, login_start, discord_activity, notify, attention, badge, mini_open, mini_pin, mini_pinned, show, window_open, tv_open, update_check, update_install, relaunch
        ])
        .setup(|app| {
            let handle = app.handle().clone();
            let prefs = load_prefs(&handle);
            let on_state = handle.clone();
            let dev = cfg!(debug_assertions) || smoke();
            app.manage(Shared {
                prefs: Mutex::new(prefs),
                update: Mutex::new(update::Update { status: if dev { "dev" } else { "idle" }, version: None, percent: 0 }),
                presence: discord::Presence::start(SITE.clone(), move || publish(&on_state)),
                login: Mutex::new(None),
                windows: AtomicU32::new(0),
            });
            #[cfg(windows)]
            {
                use tauri_plugin_deep_link::DeepLinkExt;
                let _ = app.deep_link().register_all(); // garante o protocolo mesmo sem o instalador
                let links = handle.clone();
                app.deep_link().on_open_url(move |e| {
                    for u in e.urls() {
                        handle_link(&links, u.as_str());
                    }
                });
            }
            create_main(&handle)?;
            if smoke() {
                std::thread::spawn(|| {
                    std::thread::sleep(Duration::from_secs(90));
                    eprintln!("smoke falhou: demorou demais");
                    std::process::exit(1);
                });
                return Ok(());
            }
            tauri::async_runtime::spawn(load_discord_id(handle.clone()));
            if !dev {
                let up = handle.clone();
                tauri::async_runtime::spawn(async move {
                    tokio::time::sleep(Duration::from_secs(10)).await;
                    loop {
                        check_update(up.clone()).await;
                        tokio::time::sleep(CHECK_EVERY).await;
                    }
                });
            }
            Ok(())
        });
    let app = builder.build(tauri::generate_context!()).expect("não deu para abrir o Aniquimator Beta");
    app.run(|app, e| {
        if let RunEvent::Exit = e {
            // Baixou e não instalou: instala em silêncio ao fechar; na próxima abertura já é a nova.
            if shared(app).update.lock().unwrap().status == "ready" {
                update::run_installer(false);
            }
        }
    });
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rotas() {
        assert_eq!(clean_route("/groups/abc?x=1").as_deref(), Some("/groups/abc?x=1"));
        assert!(clean_route("//mal.example").is_none());
        assert!(clean_route("https://mal.example").is_none());
        assert!(clean_route("/a b").is_none());
    }

    #[test]
    fn site_e_local() {
        assert!(is_site(&Url::parse("https://aniquimator.onrender.com/#/x").unwrap()));
        assert!(!is_site(&Url::parse("https://aniquimator.onrender.com.mal.example/").unwrap()));
        assert!(is_local(&Url::parse("http://tauri.localhost/index.html").unwrap()));
        assert!(!is_local(&Url::parse("https://mal.example/").unwrap()));
    }
}
