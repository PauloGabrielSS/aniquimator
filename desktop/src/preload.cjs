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
  setTitleBar: (colors) => ipcRenderer.invoke("titlebar", colors),
  relaunch: () => ipcRenderer.invoke("relaunch"),
  onNotifyClick: on("notify:click"),
  attention: () => ipcRenderer.invoke("attention"),
  setBadge: (count, image) => ipcRenderer.invoke("badge", { count, image }),
  openMini: () => ipcRenderer.invoke("mini:open"),
  setMiniPinned: (on) => ipcRenderer.invoke("mini:pin", on),
  miniPinned: () => ipcRenderer.invoke("mini:pinned"),
  show: (route) => ipcRenderer.invoke("show", route),
  onMiniTab: on("mini:tab"),
  setStartup: (on2) => ipcRenderer.invoke("startup:set", on2),
  setRecent: (list) => ipcRenderer.invoke("recent", list),
  openWindow: (route) => ipcRenderer.invoke("window:open", route),
  openTv: (groupId) => ipcRenderer.invoke("tv:open", groupId),
  setSfx: (on2) => ipcRenderer.invoke("sfx", on2),
  onSfx: on("sfx"),
  onFileReady: on("file:ready"),
  takeFile: () => ipcRenderer.invoke("file:take"),
  pickBackupDir: () => ipcRenderer.invoke("backup:pick"),
  backupOff: () => ipcRenderer.invoke("backup:off"),
  openBackupDir: () => ipcRenderer.invoke("backup:open"),
  saveBackup: (bytes) => ipcRenderer.invoke("backup:save", bytes),
  setOverlay: (data) => ipcRenderer.invoke("overlay", data),
  onNavigate: on("navigate"),
  checkUpdate: () => ipcRenderer.invoke("update:check"),
  installUpdate: () => ipcRenderer.invoke("update:install"),
});
