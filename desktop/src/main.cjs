// Aniquimator para Windows: abre o site num app próprio, com atualização
// automática, Discord Rich Presence e login pelo navegador.
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, net, screen, session, shell } = require("electron");
const fs = require("node:fs");
const path = require("node:path");
const { createPresence } = require("./discord.cjs");
const { createLogin, linkFromArgs } = require("./login.cjs");
const { contextItems } = require("./menu.cjs");

const SITE = (!app.isPackaged && process.env.ANIQ_SITE) || "https://aniquimator.onrender.com";
const ORIGIN = new URL(SITE).origin;
const SMOKE = process.argv.includes("--smoke-test");
const OFFLINE = path.join(__dirname, "offline.html");
const SPLASH = path.join(__dirname, "splash.html");
const CHECK_EVERY = 4 * 60 * 60 * 1000;

app.setAppUserModelId("com.aniquimator.desktop");
if (process.platform === "win32" && app.isPackaged) app.setAsDefaultProtocolClient("aniquimator");
if (!SMOKE && !app.requestSingleInstanceLock()) app.exit(0);

/* ---------- Preferências (um JSON na pasta de dados do app) ---------- */

const FILE = () => path.join(app.getPath("userData"), "preferencias.json");
const DEFAULTS = { discord: true, discordName: true, bounds: null, maximized: false, readyVersion: null };
let prefs = { ...DEFAULTS };
function loadPrefs() {
  try {
    prefs = { ...DEFAULTS, ...JSON.parse(fs.readFileSync(FILE(), "utf8")) };
  } catch {
    /* primeira vez, ou arquivo estragado: usa o padrão */
  }
}
function savePrefs(patch) {
  prefs = { ...prefs, ...patch };
  try {
    fs.writeFileSync(FILE(), JSON.stringify(prefs));
  } catch {
    /* sem permissão de escrita: vale só nesta sessão */
  }
}

/* ---------- Estado mostrado em "App para Windows" no site ---------- */

let win = null;
let update = { status: app.isPackaged ? "idle" : "dev", version: null, percent: 0 };
const login = createLogin({ site: SITE });
const discord = createPresence({ site: SITE, onState: () => publish() });

const snapshot = () => ({
  version: app.getVersion(),
  settings: { discord: prefs.discord, discordName: prefs.discordName },
  discord: discord.state,
  update,
});
const toSite = (channel, data) => {
  if (win && !win.isDestroyed() && isSite(win.webContents.getURL())) win.webContents.send(channel, data);
};
const publish = () => toSite("state", snapshot());

function isSite(url) {
  try {
    return new URL(url).origin === ORIGIN;
  } catch {
    return false;
  }
}

/* ---------- Atualização ---------- */

let updater = null;
function startUpdates() {
  if (!app.isPackaged || SMOKE) return;
  updater = require("electron-updater").autoUpdater;
  updater.autoDownload = true;
  updater.autoInstallOnAppQuit = true; // instala ao fechar: na próxima abertura já é a nova
  const openedAt = Date.now();
  const set = (patch) => {
    update = { ...update, ...patch };
    publish();
  };
  updater.on("checking-for-update", () => update.status !== "ready" && set({ status: "checking" }));
  updater.on("update-not-available", () => set({ status: "latest", version: null }));
  updater.on("update-available", (i) => set({ status: "downloading", version: i.version, percent: 0 }));
  updater.on("download-progress", (p) => set({ percent: Math.round(p.percent) }));
  updater.on("error", () => update.status !== "ready" && set({ status: "error" }));
  updater.on("update-downloaded", (i) => {
    set({ status: "ready", version: i.version, percent: 100 });
    // Já tinha baixado antes e não instalou (o PC foi desligado com o app
    // aberto, por exemplo): instala agora, enquanto ainda está abrindo.
    if (prefs.readyVersion === i.version && Date.now() - openedAt < 15000) {
      savePrefs({ readyVersion: null }); // só uma tentativa, para nunca entrar em repetição
      updater.quitAndInstall(true, true);
    } else savePrefs({ readyVersion: i.version });
  });
  const check = () => updater.checkForUpdates().catch(() => {});
  check();
  setInterval(check, CHECK_EVERY);
}

/* ---------- Discord ---------- */

async function loadDiscordId() {
  try {
    const res = await net.fetch(`${SITE}/desktop.json`, { cache: "no-store" });
    const cfg = res.ok ? await res.json() : {};
    discord.configure({ clientId: String(cfg.discordClientId || ""), enabled: prefs.discord });
  } catch {
    discord.configure({ clientId: "", enabled: prefs.discord });
  }
}

/* ---------- Janela ---------- */

function savedBounds() {
  const b = prefs.bounds;
  if (!b) return { width: 1280, height: 820 };
  const visible = screen.getAllDisplays().some(({ workArea: a }) => b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y >= a.y - 10 && b.y < a.y + a.height - 80);
  return visible ? b : { width: b.width, height: b.height };
}

function openOutside(url) {
  if (/^(https?|mailto):/i.test(url)) shell.openExternal(url);
}

let retryTimer = null;
function loadSite(hash = "") {
  clearTimeout(retryTimer);
  win?.loadURL(`${SITE}/${hash}`).catch(() => {}); // a falha é tratada em did-fail-load
}

/** Na página de "sem internet", recarregar é tentar o site de novo. */
function reloadPage() {
  if (!win) return;
  if (isSite(win.webContents.getURL())) win.webContents.reload();
  else loadSite();
}

/* ---------- Tela de espera: o emblema no meio da tela enquanto o site carrega ---------- */
let splash = null;
function openSplash() {
  if (SMOKE || splash) return;
  splash = new BrowserWindow({
    width: 240,
    height: 240,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    resizable: false,
    movable: true,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    skipTaskbar: false,
    alwaysOnTop: true,
    center: true,
    show: false,
    title: "Aniquimator",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false, javascript: false },
  });
  splash.once("ready-to-show", () => splash?.show());
  splash.on("closed", () => (splash = null));
  splash.loadFile(SPLASH).catch(() => {});
}
function closeSplash() {
  if (splash && !splash.isDestroyed()) splash.destroy();
  splash = null;
}

/** Mostra a janela principal (no máximo uma vez) e fecha a tela de espera. */
function reveal() {
  if (!win || SMOKE) return closeSplash();
  if (!win.isVisible()) win.show();
  closeSplash();
}

function createWindow() {
  win = new BrowserWindow({
    ...savedBounds(),
    minWidth: 420,
    minHeight: 560,
    show: false,
    title: "Aniquimator",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#eff1ee",
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  if (prefs.maximized) win.maximize();
  const wc = win.webContents;
  win.once("ready-to-show", reveal);
  setTimeout(reveal, 20000); // o site não desenhou nada a tempo: mostra o que houver
  win.on("close", () => savePrefs({ maximized: win.isMaximized(), bounds: win.getNormalBounds() }));
  win.on("closed", () => {
    win = null;
    closeSplash();
  });

  wc.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e, url) => {
    if (url === "aniquimator://retry") {
      e.preventDefault();
      loadSite();
    } else if (!isSite(url)) {
      e.preventDefault();
      openOutside(url);
    }
  });
  wc.on("will-attach-webview", (e) => e.preventDefault());
  // O site pede confirmação ao sair com algo por salvar; aqui a pergunta é do app.
  wc.on("will-prevent-unload", (e) => {
    const r = dialog.showMessageBoxSync(win, { type: "question", title: "Aniquimator", message: "Há alterações que ainda não terminaram de salvar.", buttons: ["Continuar aqui", "Sair mesmo assim"], defaultId: 0, cancelId: 0, noLink: true });
    if (r === 1) e.preventDefault();
  });
  wc.on("did-fail-load", (_e, code, _desc, url, isMain) => {
    if (!isMain || code === -3 || url.startsWith("file:")) return; // -3 = navegação trocada
    if (SMOKE) return finishSmoke(false, `falha ao carregar (${code})`);
    win?.loadFile(OFFLINE);
    retryTimer = setTimeout(() => loadSite(), 15000);
  });
  wc.on("did-finish-load", () => {
    if (SMOKE) finishSmoke(true);
    else publish();
  });
  wc.on("context-menu", (_e, p) => {
    const nav = wc.navigationHistory;
    const online = isSite(wc.getURL());
    const items = contextItems(
      { ...p, pageURL: wc.getURL() }, // o endereço da tela atual, mesmo com o clique dentro de um quadro
      { canBack: online && nav.canGoBack(), canForward: online && nav.canGoForward(), fullscreen: win.isFullScreen(), online },
      {
        spell: (w) => wc.replaceMisspelling(w),
        open: openOutside,
        copy: (text) => clipboard.writeText(text),
        copyImage: (x, y) => wc.copyImageAt(x, y),
        saveImage: (url) => wc.downloadURL(url),
        back: () => nav.goBack(),
        forward: () => nav.goForward(),
        reload: reloadPage,
      }
    );
    Menu.buildFromTemplate(items).popup({ window: win });
  });
  loadSite();
}

function finishSmoke(ok, why = "") {
  console.log(ok ? `smoke ok ${app.getVersion()}` : `smoke falhou: ${why}`);
  app.exit(ok ? 0 : 1);
}

function focusWindow() {
  if (!win) return createWindow();
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
  closeSplash();
}

function handleLink(link) {
  focusWindow();
  const done = link && login.finish(link);
  if (done) toSite("login:code", done);
}

/* ---------- Mensagens vindas do site ---------- */

const trusted = (e) => e.senderFrame && e.senderFrame === e.sender.mainFrame && isSite(e.senderFrame.url);
const handle = (channel, fn) => ipcMain.handle(channel, (e, arg) => (trusted(e) ? fn(arg) : null));

ipcMain.on("app:version", (e) => (e.returnValue = app.getVersion()));
handle("login:start", () => shell.openExternal(login.start()));
handle("state:get", () => snapshot());
handle("settings:set", (patch) => {
  const next = {};
  for (const k of ["discord", "discordName"]) if (typeof patch?.[k] === "boolean") next[k] = patch[k];
  savePrefs(next);
  if ("discord" in next) discord.configure({ enabled: next.discord });
  publish();
  return snapshot();
});
handle("update:check", () => updater?.checkForUpdates().then(() => null, () => null));
handle("update:install", () => {
  if (update.status === "ready") updater.quitAndInstall(true, true);
});
ipcMain.on("discord:activity", (e, a) => {
  if (trusted(e)) discord.setActivity(a && typeof a === "object" ? { details: String(a.details || ""), state: String(a.state || ""), image: String(a.image || ""), imageText: String(a.imageText || "") } : null);
});

/* ---------- Início ---------- */

const role = (r, accelerator) => ({ role: r, ...(accelerator ? { accelerator } : {}) });
app.on("second-instance", (_e, argv) => handleLink(linkFromArgs(argv)));
app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => discord.stop());

app.whenReady().then(() => {
  loadPrefs();
  const s = session.defaultSession;
  const ALLOW = new Set(["clipboard-sanitized-write", "clipboard-read", "notifications", "fullscreen"]);
  s.setPermissionRequestHandler((wc, perm, done) => done(isSite(wc.getURL()) && ALLOW.has(perm)));
  if (process.platform !== "darwin") s.setSpellCheckerLanguages(["pt-BR", "en-US"]);
  // Menu escondido (Alt mostra): mantém os atalhos de recarregar, zoom e tela cheia.
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      { label: "Exibir", submenu: [{ label: "Recarregar", accelerator: "CommandOrControl+R", click: reloadPage }, { label: "Recarregar", accelerator: "F5", visible: false, click: reloadPage }, { ...role("resetZoom"), label: "Tamanho normal" }, { ...role("zoomIn"), label: "Aumentar" }, { ...role("zoomIn", "CommandOrControl+="), visible: false }, { ...role("zoomOut"), label: "Diminuir" }, { type: "separator" }, { ...role("togglefullscreen"), label: "Tela cheia" }, { ...role("toggleDevTools"), label: "Ferramentas do desenvolvedor" }] },
    ])
  );
  openSplash();
  createWindow();
  if (SMOKE) {
    setTimeout(() => finishSmoke(false, "demorou demais"), 90000);
    return;
  }
  loadDiscordId();
  startUpdates();
});
