// Discord Rich Presence pelo canal local do próprio Discord (named pipe no
// Windows, socket no Linux). Mesmo protocolo de desktop/src/discord.cjs: só o
// Application ID, que é público, e nenhum token. Se o Discord estiver
// fechado, tenta de novo a cada 20 s.
use serde_json::{json, Value};
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{Duration, Instant, SystemTime, UNIX_EPOCH};
use tokio::io::{AsyncRead, AsyncReadExt, AsyncWrite, AsyncWriteExt};
use tokio::sync::{mpsc, watch};

const HANDSHAKE: i32 = 0;
const FRAME: i32 = 1;
const CLOSE: i32 = 2;
const PING: i32 = 3;
const PONG: i32 = 4;
const RETRY: Duration = Duration::from_secs(20);
const MIN_GAP: Duration = Duration::from_secs(4); // o Discord aceita poucas trocas por minuto

#[derive(Clone, Default, PartialEq)]
pub struct Config {
    pub client_id: String,
    pub enabled: bool,
}

pub struct Presence {
    cfg: watch::Sender<Config>,
    act: watch::Sender<Option<Value>>,
    state: watch::Receiver<&'static str>,
}

pub fn now_ms() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_millis() as u64).unwrap_or(0)
}

impl Presence {
    /// Começa desligado. `on_state` recebe off | unconfigured | waiting | refused | connected.
    pub fn start(site: String, on_state: impl Fn() + Send + Sync + 'static) -> Self {
        let (cfg, cfg_rx) = watch::channel(Config::default());
        let (act, act_rx) = watch::channel(None);
        let (state_tx, state) = watch::channel("off");
        let mut watch_state = state.clone();
        tauri::async_runtime::spawn(async move {
            while watch_state.changed().await.is_ok() {
                on_state();
            }
        });
        tauri::async_runtime::spawn(run(site, cfg_rx, act_rx, state_tx));
        Presence { cfg, act, state }
    }

    pub fn state(&self) -> &'static str {
        *self.state.borrow()
    }

    pub fn configure(&self, client_id: Option<String>, enabled: Option<bool>) {
        self.cfg.send_if_modified(|c| {
            let mut next = c.clone();
            if let Some(id) = client_id {
                let ok = (15..=22).contains(&id.len()) && id.bytes().all(|b| b.is_ascii_digit());
                next.client_id = if ok { id } else { String::new() };
            }
            if let Some(on) = enabled {
                next.enabled = on;
            }
            let changed = next != *c;
            *c = next;
            changed
        });
    }

    pub fn set_activity(&self, a: Option<Value>) {
        let _ = self.act.send(a);
    }
}

trait Io: AsyncRead + AsyncWrite + Unpin + Send {}
impl<T: AsyncRead + AsyncWrite + Unpin + Send> Io for T {}

#[cfg(windows)]
async fn connect(i: u8) -> std::io::Result<Box<dyn Io>> {
    let p = format!(r"\\.\pipe\discord-ipc-{i}");
    Ok(Box::new(tokio::net::windows::named_pipe::ClientOptions::new().open(p)?))
}

#[cfg(unix)]
async fn connect(i: u8) -> std::io::Result<Box<dyn Io>> {
    let dir = std::env::var("XDG_RUNTIME_DIR").or_else(|_| std::env::var("TMPDIR")).unwrap_or_else(|_| "/tmp".into());
    Ok(Box::new(tokio::net::UnixStream::connect(format!("{dir}/discord-ipc-{i}")).await?))
}

/// Operação (4 bytes), tamanho (4 bytes) e JSON.
fn encode(op: i32, data: &Value) -> Vec<u8> {
    let body = serde_json::to_vec(data).unwrap_or_default();
    let mut out = Vec::with_capacity(8 + body.len());
    out.extend_from_slice(&op.to_le_bytes());
    out.extend_from_slice(&(body.len() as i32).to_le_bytes());
    out.extend_from_slice(&body);
    out
}

static NONCE: AtomicU64 = AtomicU64::new(0);
fn activity_frame(activity: Value) -> Vec<u8> {
    let nonce = format!("{}-{}", now_ms(), NONCE.fetch_add(1, Ordering::Relaxed));
    encode(FRAME, &json!({ "cmd": "SET_ACTIVITY", "args": { "pid": std::process::id(), "activity": activity }, "nonce": nonce }))
}

/// Textos do Discord têm de 2 a 128 caracteres.
fn clip(v: &Value) -> Option<String> {
    let s: String = v.as_str().unwrap_or("").split_whitespace().collect::<Vec<_>>().join(" ").chars().take(128).collect();
    (s.chars().count() >= 2).then_some(s)
}

fn safe_url(v: &Value) -> Option<String> {
    let s = v.as_str()?;
    (s.len() <= 256 && s.starts_with("https://") && !s.chars().any(|c| c.is_whitespace() || "\"'<>".contains(c))).then(|| s.to_string())
}

/// Mesmo formato de buildActivity em desktop/src/discord.cjs.
pub fn build_activity(a: &Value, started_at: u64, site: &str) -> Value {
    let logo = format!("{site}/logo512.png");
    let now = now_ms();
    let since = a["since"].as_f64().unwrap_or(0.0) as u64;
    let start = if since > now.saturating_sub(86_400_000) && since <= now + 60_000 { since } else { started_at };
    let party = a["party"].as_array().filter(|p| p.len() == 2).and_then(|p| {
        let cur = p[0].as_f64()?.floor() as i64;
        let max = p[1].as_f64()?.floor() as i64;
        (cur >= 1 && max >= cur && max <= 99).then_some([cur, max])
    });
    let invite = safe_url(&a["invite"]).filter(|u| u.starts_with(&format!("{site}/#/join/")));
    let face = safe_url(&a["image"]);
    let mut out = json!({ "timestamps": { "start": start }, "instance": false });
    if let Some(d) = clip(&a["details"]) {
        out["details"] = d.into();
    }
    if let Some(s) = clip(&a["state"]) {
        out["state"] = s.into();
    }
    if let Some(size) = party {
        let id: String = a["partyId"].as_str().filter(|s| !s.is_empty()).unwrap_or("mesa").chars().take(64).collect();
        out["party"] = json!({ "id": id, "size": size });
    }
    out["assets"] = match face {
        Some(f) => {
            let mut x = json!({ "large_image": f, "small_image": logo, "small_text": "Aniquimator" });
            if let Some(t) = clip(&a["imageText"]) {
                x["large_text"] = t.into();
            }
            x
        }
        None => json!({ "large_image": logo, "large_text": "Aniquimator" }),
    };
    let open = json!({ "label": "Abrir o Aniquimator", "url": site });
    out["buttons"] = match invite {
        Some(j) => json!([{ "label": "Pedir para entrar na mesa", "url": j }, open]),
        None => json!([open]),
    };
    out
}

enum End {
    Changed,
    Refused,
    Lost,
    Closed,
}

async fn run(site: String, mut cfg_rx: watch::Receiver<Config>, mut act_rx: watch::Receiver<Option<Value>>, state: watch::Sender<&'static str>) {
    let started = now_ms();
    loop {
        let cfg = cfg_rx.borrow_and_update().clone();
        if !cfg.enabled || cfg.client_id.is_empty() {
            let _ = state.send(if cfg.enabled { "unconfigured" } else { "off" });
            if cfg_rx.changed().await.is_err() {
                return;
            }
            continue;
        }
        if *state.borrow() != "refused" {
            let _ = state.send("waiting");
        }
        match session(&site, started, &cfg, &mut cfg_rx, &mut act_rx, &state).await {
            End::Changed => continue,
            End::Closed => return,
            End::Refused => {
                let _ = state.send("refused");
            }
            End::Lost => {
                let _ = state.send("waiting");
            }
        }
        tokio::select! {
            _ = tokio::time::sleep(RETRY) => {}
            r = cfg_rx.changed() => if r.is_err() { return },
        }
    }
}

async fn session(site: &str, started: u64, cfg: &Config, cfg_rx: &mut watch::Receiver<Config>, act_rx: &mut watch::Receiver<Option<Value>>, state: &watch::Sender<&'static str>) -> End {
    let mut io = None;
    for i in 0..10 {
        if let Ok(s) = connect(i).await {
            io = Some(s);
            break;
        }
    }
    let Some(io) = io else { return End::Lost };
    let (mut r, mut w) = tokio::io::split(io);
    if w.write_all(&encode(HANDSHAKE, &json!({ "v": 1, "client_id": cfg.client_id }))).await.is_err() {
        return End::Lost;
    }
    // Leitura numa tarefa à parte: as mensagens completas chegam pelo canal.
    let (tx, mut rx) = mpsc::channel::<(i32, Value)>(16);
    let reader = tauri::async_runtime::spawn(async move {
        let mut head = [0u8; 8];
        loop {
            if r.read_exact(&mut head).await.is_err() {
                break;
            }
            let op = i32::from_le_bytes(head[0..4].try_into().unwrap());
            let size = i32::from_le_bytes(head[4..8].try_into().unwrap());
            if !(0..=1 << 20).contains(&size) {
                break;
            }
            let mut body = vec![0u8; size as usize];
            if r.read_exact(&mut body).await.is_err() {
                break;
            }
            let data = serde_json::from_slice(&body).unwrap_or(Value::Null);
            if tx.send((op, data)).await.is_err() {
                break;
            }
        }
    });
    let mut ready = false;
    let mut pending = true;
    let mut last = Instant::now() - MIN_GAP;
    let end = loop {
        let wait = (last + MIN_GAP).saturating_duration_since(Instant::now());
        tokio::select! {
            m = rx.recv() => match m {
                None => break End::Lost,
                Some((PING, data)) => if w.write_all(&encode(PONG, &data)).await.is_err() { break End::Lost },
                Some((CLOSE, _)) => break End::Refused,
                Some((_, data)) => if data["evt"] == "READY" {
                    ready = true;
                    let _ = state.send("connected");
                },
            },
            r = act_rx.changed() => {
                if r.is_err() { break End::Closed }
                pending = true;
            }
            r = cfg_rx.changed() => {
                if r.is_err() { break End::Closed }
                if *cfg_rx.borrow() != *cfg {
                    // Limpa a atividade antes de desligar ou trocar.
                    let _ = w.write_all(&activity_frame(Value::Null)).await;
                    break End::Changed;
                }
            }
            _ = tokio::time::sleep(wait), if ready && pending => {
                pending = false;
                last = Instant::now();
                let a = act_rx.borrow_and_update().clone();
                let frame = activity_frame(a.map(|a| build_activity(&a, started, site)).unwrap_or(Value::Null));
                if w.write_all(&frame).await.is_err() { break End::Lost }
            }
        }
    };
    reader.abort();
    let _ = w.shutdown().await;
    end
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn atividade_com_foto_e_convite() {
        let site = "https://aniquimator.onrender.com";
        let a = json!({ "details": "  Na ficha   de Kaito ", "state": "x", "image": "https://i.example/k.png", "imageText": "Kaito", "party": [2, 5], "partyId": "g1", "invite": format!("{site}/#/join/abc"), "since": 0 });
        let out = build_activity(&a, 1000, site);
        assert_eq!(out["details"], "Na ficha de Kaito");
        assert!(out.get("state").is_none());
        assert_eq!(out["assets"]["large_image"], "https://i.example/k.png");
        assert_eq!(out["party"]["size"], json!([2, 5]));
        assert_eq!(out["buttons"].as_array().unwrap().len(), 2);
        assert_eq!(out["timestamps"]["start"], 1000);
    }

    #[test]
    fn convite_de_outro_site_e_ignorado() {
        let out = build_activity(&json!({ "invite": "https://mal.example/#/join/x", "party": [9, 2] }), 1, "https://aniquimator.onrender.com");
        assert_eq!(out["buttons"].as_array().unwrap().len(), 1);
        assert!(out.get("party").is_none());
    }

    #[test]
    fn quadro_tem_cabecalho_de_8_bytes() {
        let f = encode(PING, &json!({}));
        assert_eq!(&f[0..4], &3i32.to_le_bytes());
        assert_eq!(&f[4..8], &2i32.to_le_bytes());
    }
}
