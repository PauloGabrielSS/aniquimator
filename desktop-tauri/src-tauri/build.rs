// Gera as permissões dos comandos do app (allow-<comando>), usadas em
// capabilities/site.json: só o site publicado pode chamar estes comandos.
const COMMANDS: &[&str] = &[
    "state_get", "settings_set", "login_start", "discord_activity", "notify", "attention", "badge",
    "mini_open", "mini_pin", "mini_pinned", "show", "window_open", "tv_open", "update_check", "update_install", "relaunch",
];

fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(tauri_build::AppManifest::new().commands(COMMANDS))).expect("falha no tauri-build");
}
