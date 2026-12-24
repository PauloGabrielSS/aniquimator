// Ponte entre o site e o app (mesmos nomes de desktop/src/preload.cjs). Roda
// em toda página da janela, mas só vale no site publicado: em qualquer outro
// endereço não cria nada. O Rust troca __SITE__ e __VERSION__ ao montar.
(() => {
  window.__ANIQ_SITE__ = "__SITE__";
  if (location.origin !== new URL("__SITE__").origin || window.aniqDesktop) return;
  const call = (cmd, args) => window.__TAURI_INTERNALS__.invoke(cmd, args || {});
  // O app manda avisos com window.__aniqPush(canal, dados).
  const listeners = new Map();
  Object.defineProperty(window, "__aniqPush", {
    value: (channel, data) => {
      for (const fn of listeners.get(channel) || []) {
        try {
          fn(data);
        } catch (e) {
          console.error(e);
        }
      }
    },
  });
  const on = (channel) => (fn) => {
    if (!listeners.has(channel)) listeners.set(channel, new Set());
    listeners.get(channel).add(fn);
    return () => listeners.get(channel).delete(fn);
  };
  const quiet = (p) => p.catch(() => null);
  window.aniqDesktop = Object.freeze({
    version: "__VERSION__",
    engine: "tauri",
    login: () => call("login_start"),
    onLogin: on("login:code"),
    getState: () => quiet(call("state_get")),
    onState: on("state"),
    setSettings: (patch) => quiet(call("settings_set", { patch })),
    setActivity: (activity) => void quiet(call("discord_activity", { activity: activity || null })),
    notify: (n) => quiet(call("notify", { n })),
    onNotifyClick: on("notify:click"),
    attention: () => quiet(call("attention")),
    setBadge: (count, image) => quiet(call("badge", { count: Number(count) || 0, image: image || null })),
    openMini: (tab) => quiet(call("mini_open", { tab: tab || null })),
    setMiniPinned: (pinned) => quiet(call("mini_pin", { on: !!pinned })),
    miniPinned: () => quiet(call("mini_pinned")),
    show: (route) => quiet(call("show", { route: String(route || "") })),
    onNavigate: on("navigate"),
    onMiniTab: on("mini:tab"),
    openWindow: (route) => quiet(call("window_open", { route: String(route || "") })),
    openTv: (groupId) => quiet(call("tv_open", { gid: String(groupId || "") })),
    relaunch: () => quiet(call("relaunch")),
    checkUpdate: () => quiet(call("update_check")),
    installUpdate: () => quiet(call("update_install")),
  });
})();
