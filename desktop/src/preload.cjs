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
  checkUpdate: () => ipcRenderer.invoke("update:check"),
  installUpdate: () => ipcRenderer.invoke("update:install"),
});
