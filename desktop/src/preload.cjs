// Ponte mínima entre o site e o app. O site não recebe acesso ao Node.
const { contextBridge, ipcRenderer } = require("electron");

const on = (channel) => (fn) => {
  const h = (_e, data) => fn(data);
  ipcRenderer.on(channel, h);
  return () => ipcRenderer.removeListener(channel, h);
};

contextBridge.exposeInMainWorld("aniqDesktop", {
  version: ipcRenderer.sendSync("app:version"),
  login: () => ipcRenderer.invoke("login:start"),
  onLogin: on("login:code"),
  getState: () => ipcRenderer.invoke("state:get"),
  onState: on("state"),
  setSettings: (patch) => ipcRenderer.invoke("settings:set", patch),
  setActivity: (activity) => ipcRenderer.send("discord:activity", activity),
  notify: (n) => ipcRenderer.invoke("notify", n),
  onNotifyClick: on("notify:click"),
  attention: () => ipcRenderer.invoke("attention"),
  setBadge: (count, image) => ipcRenderer.invoke("badge", { count, image }),
  openMini: () => ipcRenderer.invoke("mini:open"),
  setMiniPinned: (on) => ipcRenderer.invoke("mini:pin", on),
  miniPinned: () => ipcRenderer.invoke("mini:pinned"),
  show: (route) => ipcRenderer.invoke("show", route),
  onNavigate: on("navigate"),
  checkUpdate: () => ipcRenderer.invoke("update:check"),
  installUpdate: () => ipcRenderer.invoke("update:install"),
});
