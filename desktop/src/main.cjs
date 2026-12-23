// Aniquimator para Windows: abre o site num app próprio, com atualização
// automática, Discord Rich Presence e login pelo navegador.
const { app, BrowserWindow, Menu, Notification, Tray, clipboard, dialog, globalShortcut, ipcMain, nativeImage, net, screen, session, shell } = require("electron");
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const { createPresence } = require("./discord.cjs");
const { createLogin, linkFromArgs } = require("./login.cjs");
const { contextItems } = require("./menu.cjs");
const { cleanNotice, cleanRoute, badgeImage } = require("./notify.cjs");
const H = require("./helpers.cjs");

const SITE = (!app.isPackaged && process.env.ANIQ_SITE) || "https://aniquimator.onrender.com";
const ORIGIN = new URL(SITE).origin;
const SMOKE = process.argv.includes("--smoke-test");
const OFFLINE = path.join(__dirname, "offline.html");
const SPLASH = path.join(__dirname, "splash.html");
const CHECK_EVERY = 4 * 60 * 60 * 1000;
const OVERLAY = path.join(__dirname, "overlay.html");
const OBS_PORT = 47474;
// Aberto junto com o Windows: começa escondido (na bandeja) ou minimizado.
const HIDDEN = process.argv.includes("--oculto");

app.setAppUserModelId("com.aniquimator.desktop");
if (process.platform === "win32" && app.isPackaged) app.setAsDefaultProtocolClient("aniquimator");
if (!SMOKE && !app.requestSingleInstanceLock()) app.exit(0);

/* ---------- Barra de título integrada ----------
 * No Windows, a barra do sistema some e os botões de minimizar, maximizar e
 * fechar ficam por cima do site (titleBarOverlay). O topo do site vira a área
 * de arrastar, e a cor dos botões acompanha o tema (setTitleBar). A escolha
 * fica em prefs.frame e vale a partir da próxima abertura. */
const TITLE_H = 40;
const MINI_TITLE_H = 32; // a mini-janela também, com uma faixa mais baixa
let TITLE_BAR = false; // decidido ao criar a janela principal

/* ---------- Preferências (um JSON na pasta de dados do app) ---------- */

const FILE = () => path.join(app.getPath("userData"), "preferencias.json");
const DEFAULTS = { discord: true, discordName: true, discordInvite: false, notify: true, flash: true, bounds: null, maximized: false, readyVersion: null, miniBounds: null, miniPinned: true, tray: false, rollKey: "", beta: false, backupDir: "", lastBackup: 0, obs: false, frame: "integrated" };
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
  settings: { discord: prefs.discord, discordName: prefs.discordName, discordInvite: prefs.discordInvite, notify: prefs.notify, flash: prefs.flash, tray: prefs.tray, rollKey: prefs.rollKey, beta: prefs.beta, obs: prefs.obs, frame: prefs.frame },
  // Barra de título: "integrated" quando a janela atual foi aberta com ela (a escolha nova vale ao reiniciar).
  titleBar: { now: TITLE_BAR ? "integrated" : "native", height: TITLE_H, miniHeight: MINI_TITLE_H },
  mini: !!(mini && !mini.isDestroyed()),
  startup: app.isPackaged && app.getLoginItemSettings({ args: ["--oculto"] }).openAtLogin,
  shortcut: { keys: H.SHORTCUTS, ok: shortcutOk },
  backup: { dir: prefs.backupDir, last: prefs.lastBackup },
  obs: { url: `http://127.0.0.1:${OBS_PORT}/`, on: !!obsServer, error: obsError },
  displays: app.isReady() ? screen.getAllDisplays().length : 1,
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
  // Canal beta: também versões de teste (1.0.7-beta.1). Numa versão de teste, sempre.
  if (!app.getVersion().includes("-")) updater.allowPrerelease = prefs.beta;
  const openedAt = Date.now();
  const set = (patch) => {
    update = { ...update, ...patch };
    publish();
  };
  updater.on("checking-for-update", () => update.status !== "ready" && set({ status: "checking" }));
  // Barra de progresso no ícone da barra de tarefas enquanto baixa.
  const bar = (v) => win && !win.isDestroyed() && win.setProgressBar(v);
  updater.on("update-not-available", () => set({ status: "latest", version: null }));
  updater.on("update-available", (i) => set({ status: "downloading", version: i.version, percent: 0 }));
  updater.on("download-progress", (p) => {
    set({ percent: Math.round(p.percent) });
    bar(Math.max(0.01, p.percent / 100));
  });
  updater.on("error", () => {
    bar(-1);
    if (update.status !== "ready") set({ status: "error" });
  });
  updater.on("update-downloaded", (i) => {
    bar(-1);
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

function savedBounds(b = prefs.bounds, size = { width: 1280, height: 820 }) {
  if (!b) return size;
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
  if (SMOKE || HIDDEN || splash) return;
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
let revealed = false;
function reveal() {
  if (!win || SMOKE) return closeSplash();
  if (HIDDEN && !revealed) {
    // Aberto com o Windows: na bandeja fica escondido; sem bandeja, minimizado.
    revealed = true;
    if (!prefs.tray) win.minimize();
    return closeSplash();
  }
  revealed = true;
  if (!win.isVisible()) win.show();
  closeSplash();
}

function createWindow() {
  TITLE_BAR = process.platform === "win32" && prefs.frame !== "native";
  win = new BrowserWindow({
    ...savedBounds(),
    minWidth: 420,
    minHeight: 560,
    show: false,
    title: "Aniquimator",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#eff1ee",
    autoHideMenuBar: true,
    ...(TITLE_BAR ? { titleBarStyle: "hidden", titleBarOverlay: { color: "#eff1ee", symbolColor: "#1b1f1d", height: TITLE_H } } : {}),
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  if (prefs.maximized) win.maximize();
  const wc = win.webContents;
  win.once("ready-to-show", reveal);
  setTimeout(() => !revealed && reveal(), 20000); // o site não desenhou nada a tempo: mostra o que houver
  win.on("close", (e) => {
    savePrefs({ maximized: win.isMaximized(), bounds: win.getNormalBounds() });
    // Com a bandeja ligada, fechar só esconde: os avisos continuam chegando.
    if (prefs.tray && tray && !quitting) {
      e.preventDefault();
      win.hide();
      if (!prefs.trayTold && Notification.isSupported()) {
        savePrefs({ trayTold: true });
        new Notification({ title: "O Aniquimator continua aberto", body: "Ele fica no ícone perto do relógio. Para sair, clique com o botão direito nele.", icon: appIcon() }).show();
      }
    }
  });
  win.on("focus", () => win?.flashFrame(false));
  win.on("closed", () => {
    win = null;
    closeSplash();
    if (mini && !mini.isDestroyed()) mini.close(); // a mini-janela não fica sozinha
    for (const w of extras) if (!w.isDestroyed()) w.close();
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
    else {
      publish();
      if (files.length) toSite("file:ready");
    }
  });
  wc.on("context-menu", (_e, p) => {
    const nav = wc.navigationHistory;
    const online = isSite(wc.getURL());
    const items = contextItems(
      { ...p, pageURL: wc.getURL() }, // o endereço da tela atual, mesmo com o clique dentro de um quadro
      { canBack: online && nav.canGoBack(), canForward: online && nav.canGoForward(), fullscreen: win.isFullScreen(), online, siteLink: isSite(p.linkURL || "") },
      {
        spell: (w) => wc.replaceMisspelling(w),
        open: openOutside,
        copy: (text) => clipboard.writeText(text),
        copyImage: (x, y) => wc.copyImageAt(x, y),
        saveImage: (url) => wc.downloadURL(url),
        back: () => nav.goBack(),
        forward: () => nav.goForward(),
        reload: reloadPage,
        newWindow: (url) => openWindow(routeOf(url)),
      }
    );
    Menu.buildFromTemplate(items).popup({ window: win });
  });
  const first = H.routeFromArgs(process.argv);
  loadSite(first ? `#${first}` : "");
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

/** Segunda abertura do app: link de login, atalho do ícone, arquivo ou mini-janela. */
function handleArgs(argv) {
  const route = H.routeFromArgs(argv);
  const file = H.fileFromArgs(argv);
  if (argv.includes("--mini")) return openMini();
  if (argv.includes("--dados")) return openMini("dados");
  handleLink(linkFromArgs(argv));
  if (route) toSite("navigate", route);
  if (file) openFile(file);
}

/** Endereço do site → rota ("/groups/x"), ou "". */
function routeOf(url) {
  try {
    return isSite(url) ? cleanRoute(new URL(url).hash.slice(1)) : "";
  } catch {
    return "";
  }
}

/* ---------- Mini-janela: um painel pequeno que fica por cima das outras ---------- */

let mini = null;
function openMini(tab = "") {
  if (mini && !mini.isDestroyed()) {
    if (mini.isMinimized()) mini.restore();
    mini.show();
    mini.focus();
    if (tab) mini.webContents.send("mini:tab", tab);
    return;
  }
  mini = new BrowserWindow({
    ...savedBounds(prefs.miniBounds, { width: 320, height: 480 }),
    minWidth: 240,
    minHeight: 220,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: prefs.miniPinned,
    show: false,
    title: "Aniquimator · mini",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#eff1ee",
    autoHideMenuBar: true,
    ...(TITLE_BAR ? { titleBarStyle: "hidden", titleBarOverlay: { color: "#eff1ee", symbolColor: "#1b1f1d", height: MINI_TITLE_H } } : {}),
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  // "floating" fica acima das janelas comuns, mas abaixo de menus e avisos do sistema.
  if (prefs.miniPinned) mini.setAlwaysOnTop(true, "floating");
  const wc = mini.webContents;
  // Mesmas regras da janela principal: só o site navega dentro dela.
  wc.setWindowOpenHandler(({ url }) => {
    openOutside(url);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e, url) => {
    if (!isSite(url)) {
      e.preventDefault();
      openOutside(url);
    }
  });
  wc.on("will-attach-webview", (e) => e.preventDefault());
  mini.once("ready-to-show", () => mini?.show());
  mini.on("close", () => savePrefs({ miniBounds: mini.getNormalBounds() }));
  mini.on("closed", () => {
    mini = null;
    publish();
  });
  mini.loadURL(`${SITE}/#/mini${tab ? `?aba=${tab}` : ""}`).catch(() => {});
  publish();
}

/* ---------- Outras janelas: uma tela do site à parte e a tela para os jogadores ---------- */

const extras = new Set();
function siteWindow(opts, url) {
  if (extras.size >= 6) return null; // mais que isso é engano (vários cliques seguidos)
  const w = new BrowserWindow({
    minWidth: 360,
    minHeight: 300,
    show: false,
    title: "Aniquimator",
    icon: path.join(__dirname, "icon.png"),
    backgroundColor: "#eff1ee",
    autoHideMenuBar: true,
    ...opts,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: true },
  });
  const wc = w.webContents;
  wc.setWindowOpenHandler(({ url: u }) => {
    openOutside(u);
    return { action: "deny" };
  });
  wc.on("will-navigate", (e, u) => {
    if (!isSite(u)) {
      e.preventDefault();
      openOutside(u);
    }
  });
  wc.on("will-attach-webview", (e) => e.preventDefault());
  w.once("ready-to-show", () => w.show());
  extras.add(w);
  w.on("closed", () => extras.delete(w));
  w.loadURL(url).catch(() => {});
  return w;
}

/** Uma tela do site numa janela própria (ex.: a ficha do NPC num monitor, o combate no outro). */
function openWindow(route) {
  if (!route) return;
  const b = win && !win.isDestroyed() ? win.getNormalBounds() : null;
  const size = { width: 900, height: 760 };
  siteWindow(b ? { ...size, x: b.x + 40, y: b.y + 40 } : size, `${SITE}/?janela=extra#${route}`);
}

/** Tela para os jogadores: em tela cheia no outro monitor, se houver. */
function openTv(gid) {
  if (typeof gid !== "string" || !/^[A-Za-z0-9_-]{1,64}$/.test(gid)) return;
  const here = win && !win.isDestroyed() ? screen.getDisplayMatching(win.getBounds()) : screen.getPrimaryDisplay();
  const other = screen.getAllDisplays().find((d) => d.id !== here.id);
  const area = (other || here).bounds;
  const w = siteWindow({ x: area.x + 40, y: area.y + 40, width: Math.min(1280, area.width - 80), height: Math.min(800, area.height - 80), title: "Aniquimator · tela da mesa", backgroundColor: "#0b0d14" }, `${SITE}/?janela=tv#/tv/${gid}`);
  if (w && other) w.once("ready-to-show", () => w.setFullScreen(true));
}

/* ---------- Bandeja (ícone perto do relógio) ---------- */

let tray = null;
let quitting = false;
let sfxOn = true;
function applyTray() {
  if (!prefs.tray) {
    tray?.destroy();
    tray = null;
    return;
  }
  if (!tray) {
    tray = new Tray(appIcon().resize({ width: 16, height: 16 }));
    tray.setToolTip("Aniquimator");
    tray.on("click", focusWindow);
  }
  tray.setContextMenu(
    Menu.buildFromTemplate([
      { label: "Abrir o Aniquimator", click: focusWindow },
      { label: "Mini-janela", click: () => openMini() },
      { label: "Dados rápidos", click: () => openMini("dados") },
      { type: "separator" },
      { label: "Sons do site", type: "checkbox", checked: sfxOn, click: (i) => ((sfxOn = i.checked), toSite("sfx", i.checked)) },
      { type: "separator" },
      {
        label: "Sair",
        click: () => {
          quitting = true;
          app.quit();
        },
      },
    ])
  );
}

/* ---------- Atalho em qualquer lugar: dados rápidos ---------- */

let shortcutOk = true;
function applyShortcut() {
  globalShortcut.unregisterAll();
  shortcutOk = true;
  if (prefs.rollKey && H.SHORTCUTS.includes(prefs.rollKey)) shortcutOk = globalShortcut.register(prefs.rollKey, () => openMini("dados")); // false: outro programa já usa
  publish();
}

/* ---------- Arquivos abertos com dois cliques (.aniq) ---------- */

const files = [];
function openFile(p) {
  try {
    const st = fs.statSync(p);
    if (!st.isFile() || st.size > 5_000_000) return;
    files.push({ name: path.basename(p), text: fs.readFileSync(p, "utf8") });
    if (files.length > 5) files.shift();
    focusWindow();
    toSite("file:ready");
  } catch {
    /* arquivo sumiu ou sem permissão */
  }
}

/* ---------- Backup numa pasta do PC ---------- */

async function pickBackupDir() {
  const r = await dialog.showOpenDialog(win, { title: "Pasta para os backups do Aniquimator", defaultPath: prefs.backupDir || path.join(app.getPath("documents"), "Aniquimator"), properties: ["openDirectory", "createDirectory"] });
  if (!r.canceled && r.filePaths[0]) savePrefs({ backupDir: r.filePaths[0] });
  publish();
  return snapshot();
}
function saveBackup(bytes) {
  if (!prefs.backupDir || !(bytes instanceof Uint8Array) || !bytes.length || bytes.length > 200_000_000) return null;
  try {
    fs.mkdirSync(prefs.backupDir, { recursive: true });
    const name = `aniquimator-backup-${new Date().toISOString().slice(0, 10)}.sqlite`;
    fs.writeFileSync(path.join(prefs.backupDir, name), bytes);
    // Guarda as 14 mais novas; só mexe nos arquivos que o próprio app criou.
    for (const old of H.oldBackups(fs.readdirSync(prefs.backupDir))) fs.rmSync(path.join(prefs.backupDir, old), { force: true });
    savePrefs({ lastBackup: Date.now() });
    publish();
    return name;
  } catch {
    return null;
  }
}

/* ---------- Fonte para o OBS: só neste PC (127.0.0.1) ---------- */

let obsServer = null;
let obsError = false;
let overlay = { rolls: [], battle: null };
function applyObs() {
  if (prefs.obs && !obsServer) {
    obsError = false;
    obsServer = http.createServer((req, res) => {
      if (!H.localHost(req.headers.host, OBS_PORT)) {
        res.writeHead(403);
        return res.end();
      }
      const p = (req.url || "/").split("?")[0];
      if (p === "/") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
        return res.end(fs.readFileSync(OVERLAY));
      }
      if (p === "/estado") {
        res.writeHead(200, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" });
        return res.end(JSON.stringify(overlay));
      }
      res.writeHead(404);
      res.end();
    });
    obsServer.on("error", () => {
      obsServer = null;
      obsError = true; // porta ocupada
      publish();
    });
    obsServer.listen(OBS_PORT, "127.0.0.1", publish);
  } else if (!prefs.obs && obsServer) {
    obsServer.close();
    obsServer = null;
    publish();
  }
}
function setOverlay(data) {
  if (!prefs.obs || !data || typeof data !== "object") return;
  const text = JSON.stringify(data);
  if (text.length <= 60_000) overlay = JSON.parse(text);
}

/* ---------- Avisos do Windows ---------- */

const notices = new Set(); // segura a referência até fechar (senão o aviso some antes do clique)
const appIcon = () => nativeImage.createFromPath(path.join(__dirname, "icon.png"));
async function pictureOf(url) {
  if (!url) return appIcon();
  try {
    const res = await net.fetch(url, { credentials: "omit", signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") || "";
    if (!res.ok || !type.startsWith("image/") || Number(res.headers.get("content-length") || 0) > 1_000_000) return appIcon();
    const buf = Buffer.from(await res.arrayBuffer());
    const img = buf.length <= 1_000_000 ? nativeImage.createFromBuffer(buf) : null;
    return img && !img.isEmpty() ? img.resize({ width: 96, height: 96, quality: "good" }) : appIcon();
  } catch {
    return appIcon();
  }
}
/** Só avisa com a janela principal fora da frente: à vista, o aviso do site basta. */
async function notify(raw) {
  const n = cleanNotice(raw);
  if (!n || !win || (win.isFocused() && !win.isMinimized())) return false;
  if (n.flash) flash();
  if (!prefs.notify || !Notification.isSupported()) return false;
  const note = new Notification({ title: n.title, body: n.body, icon: await pictureOf(n.picture) });
  notices.add(note);
  const drop = () => notices.delete(note);
  note.on("close", drop);
  note.on("failed", drop);
  note.on("click", () => {
    drop();
    focusWindow();
    toSite("notify:click", n.key);
  });
  note.show();
  return true;
}
/** Ícone piscando na barra de tarefas até a pessoa voltar para a janela. */
function flash() {
  if (prefs.flash && win && !win.isFocused()) win.flashFrame(true);
}

/* ---------- Mensagens vindas do site ---------- */

const trusted = (e) => e.senderFrame && e.senderFrame === e.sender.mainFrame && isSite(e.senderFrame.url);
const handle = (channel, fn) => ipcMain.handle(channel, (e, arg) => (trusted(e) ? fn(arg) : null));

ipcMain.on("app:version", (e) => (e.returnValue = app.getVersion()));
handle("login:start", () => shell.openExternal(login.start()));
handle("state:get", () => snapshot());
handle("settings:set", (patch) => {
  const next = {};
  for (const k of ["discord", "discordName", "discordInvite", "notify", "flash", "tray", "beta", "obs"]) if (typeof patch?.[k] === "boolean") next[k] = patch[k];
  if (patch?.rollKey === "" || H.SHORTCUTS.includes(patch?.rollKey)) next.rollKey = patch.rollKey;
  if (["integrated", "native"].includes(patch?.frame)) next.frame = patch.frame;
  savePrefs(next);
  if ("discord" in next) discord.configure({ enabled: next.discord });
  if ("tray" in next) applyTray();
  if ("rollKey" in next) applyShortcut();
  if ("obs" in next) applyObs();
  if ("beta" in next && updater && !app.getVersion().includes("-")) {
    updater.allowPrerelease = next.beta;
    updater.checkForUpdates().catch(() => {});
  }
  publish();
  return snapshot();
});
handle("notify", (n) => notify(n));
// Cor dos botões da janela, para combinar com o topo do site (cores #rrggbb).
// Vale para a janela que pediu: a principal ou a mini-janela.
ipcMain.handle("titlebar", (e, c) => {
  if (!trusted(e) || !TITLE_BAR) return false;
  const target = [win, mini].find((w) => w && !w.isDestroyed() && w.webContents === e.sender);
  const ok = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  if (!target || !ok(c?.color) || !ok(c?.symbol)) return false;
  target.setTitleBarOverlay({ color: c.color, symbolColor: c.symbol, height: target === mini ? MINI_TITLE_H : TITLE_H });
  return true;
});
handle("relaunch", () => {
  quitting = true;
  app.relaunch();
  app.exit(0);
});
handle("attention", () => flash());
handle("badge", (b) => {
  if (!win || process.platform !== "win32") return;
  const count = Math.max(0, Math.min(999, Number(b?.count) || 0));
  const img = count ? badgeImage(b?.image) : null;
  win.setOverlayIcon(img ? nativeImage.createFromDataURL(img) : null, count ? `${count} não lidas` : "");
});
handle("mini:open", () => openMini());
handle("mini:pin", (on) => {
  savePrefs({ miniPinned: !!on });
  if (mini && !mini.isDestroyed()) mini.setAlwaysOnTop(!!on, "floating");
  return !!on;
});
handle("mini:pinned", () => prefs.miniPinned);
handle("show", (route) => {
  const r = cleanRoute(route);
  focusWindow();
  if (r) toSite("navigate", r);
});
handle("startup:set", (on) => {
  if (app.isPackaged) app.setLoginItemSettings({ openAtLogin: !!on, args: ["--oculto"] });
  publish();
  return snapshot();
});
handle("recent", (list) => {
  if (process.platform !== "win32" || !app.isPackaged) return;
  try {
    app.setJumpList(H.jumpList(H.cleanRecent(list), process.execPath));
  } catch {
    /* a pessoa tirou um item da lista: o Windows recusa até a próxima mudança */
  }
});
handle("window:open", (route) => openWindow(cleanRoute(route)));
handle("tv:open", (gid) => openTv(gid));
handle("sfx", (on) => {
  sfxOn = on !== false;
  if (tray) applyTray();
});
handle("file:take", () => files.shift() || null);
handle("backup:pick", () => pickBackupDir());
handle("backup:off", () => {
  savePrefs({ backupDir: "" });
  publish();
  return snapshot();
});
handle("backup:open", () => prefs.backupDir && shell.openPath(prefs.backupDir));
handle("backup:save", (bytes) => saveBackup(bytes));
handle("overlay", (data) => setOverlay(data));
handle("update:check", () => updater?.checkForUpdates().then(() => null, () => null));
handle("update:install", () => {
  if (update.status === "ready") updater.quitAndInstall(true, true);
});
ipcMain.on("discord:activity", (e, a) => {
  if (trusted(e)) discord.setActivity(a && typeof a === "object" ? { details: String(a.details || ""), state: String(a.state || ""), image: String(a.image || ""), imageText: String(a.imageText || ""), since: Number(a.since) || 0, party: Array.isArray(a.party) ? a.party.slice(0, 2).map(Number) : null, partyId: String(a.partyId || ""), invite: prefs.discordInvite ? String(a.invite || "") : "" } : null);
});

/* ---------- Início ---------- */

const role = (r, accelerator) => ({ role: r, ...(accelerator ? { accelerator } : {}) });
app.on("second-instance", (_e, argv) => handleArgs(argv));
app.on("window-all-closed", () => app.quit());
app.on("before-quit", () => {
  quitting = true;
  discord.stop();
});
app.on("will-quit", () => globalShortcut.unregisterAll());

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
  applyTray();
  applyShortcut();
  applyObs();
  const file = H.fileFromArgs(process.argv);
  if (file) openFile(file);
  if (process.argv.includes("--mini")) openMini();
  if (process.argv.includes("--dados")) openMini("dados");
});
