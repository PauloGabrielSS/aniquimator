// Atualização do beta: procura nos Releases do repositório do beta, baixa o
// instalador, confere o SHA-256 publicado junto e instala ao fechar o app (ou
// na hora, pelo botão "Reiniciar agora" do site).
use serde::Serialize;
use serde_json::Value;
use sha2::{Digest, Sha256};
use std::path::PathBuf;

pub const REPO: &str = "PauloGabrielSS/aniquimator-beta";
pub const EXE: &str = "Aniquimator-Beta-Setup.exe";

#[derive(Clone, Serialize)]
pub struct Update {
    /// dev | idle | checking | latest | downloading | ready | error
    pub status: &'static str,
    pub version: Option<String>,
    pub percent: u32,
}

pub struct Found {
    pub version: semver::Version,
    exe: String,
    sha: String,
}

fn client() -> reqwest::Client {
    reqwest::Client::builder().user_agent(concat!("Aniquimator-Beta/", env!("CARGO_PKG_VERSION"))).timeout(std::time::Duration::from_secs(120)).build().unwrap_or_default()
}

/// A versão mais nova publicada (com instalador e SHA-256), se for mais nova que esta.
pub async fn find(current: &semver::Version) -> Result<Option<Found>, String> {
    let url = format!("https://api.github.com/repos/{REPO}/releases?per_page=15");
    let list: Value = client().get(url).header("accept", "application/vnd.github+json").send().await.map_err(|e| e.to_string())?.error_for_status().map_err(|e| e.to_string())?.json().await.map_err(|e| e.to_string())?;
    let mut best: Option<Found> = None;
    for r in list.as_array().into_iter().flatten() {
        if r["draft"] == true {
            continue;
        }
        let Some(v) = r["tag_name"].as_str().and_then(|t| semver::Version::parse(t.trim_start_matches('v')).ok()) else { continue };
        let asset = |name: &str| r["assets"].as_array().into_iter().flatten().find(|a| a["name"] == name).and_then(|a| a["browser_download_url"].as_str()).map(String::from);
        let (Some(exe), Some(sha)) = (asset(EXE), asset(&format!("{EXE}.sha256"))) else { continue };
        if v > *current && best.as_ref().map_or(true, |b| v > b.version) {
            best = Some(Found { version: v, exe, sha });
        }
    }
    Ok(best)
}

pub fn installer_path() -> PathBuf {
    std::env::temp_dir().join("aniquimator-beta-atualizacao.exe")
}

/// Baixa e confere. `progress` recebe de 0 a 100.
pub async fn download(f: &Found, progress: impl Fn(u32)) -> Result<PathBuf, String> {
    let c = client();
    let want = c.get(&f.sha).send().await.map_err(|e| e.to_string())?.error_for_status().map_err(|e| e.to_string())?.text().await.map_err(|e| e.to_string())?;
    let want = want.split_whitespace().next().unwrap_or("").to_ascii_lowercase();
    if want.len() != 64 {
        return Err("SHA-256 inválido".into());
    }
    let mut res = c.get(&f.exe).send().await.map_err(|e| e.to_string())?.error_for_status().map_err(|e| e.to_string())?;
    let total = res.content_length().unwrap_or(0);
    if total > 200_000_000 {
        return Err("instalador grande demais".into());
    }
    let mut bytes = Vec::with_capacity(total as usize);
    let mut shown = 0;
    while let Some(chunk) = res.chunk().await.map_err(|e| e.to_string())? {
        bytes.extend_from_slice(&chunk);
        if bytes.len() > 200_000_000 {
            return Err("instalador grande demais".into());
        }
        if total > 0 {
            let p = (bytes.len() as u64 * 100 / total) as u32;
            if p != shown {
                shown = p;
                progress(p);
            }
        }
    }
    let got: String = Sha256::digest(&bytes).iter().map(|b| format!("{b:02x}")).collect();
    if got != want {
        return Err("o arquivo baixado não confere".into());
    }
    let path = installer_path();
    std::fs::write(&path, &bytes).map_err(|e| e.to_string())?;
    Ok(path)
}

/// Roda o instalador. `now`: com barra de progresso e abre o app no fim; senão, em silêncio.
pub fn run_installer(now: bool) {
    let path = installer_path();
    if !path.exists() {
        return;
    }
    let args: &[&str] = if now { &["/P", "/R", "/UPDATE"] } else { &["/S", "/UPDATE"] };
    let _ = std::process::Command::new(path).args(args).spawn();
}
