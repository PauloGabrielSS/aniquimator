// Backup no Google Drive da própria pessoa, feito direto do navegador.
//
// - Usa o login do Google só para dar permissão ao Drive (escopo drive.file:
//   o app só enxerga os arquivos que ele mesmo criou, nada mais do Drive).
// - Guarda dois arquivos na raiz do Drive, marcados com appProperties para serem
//   encontrados em qualquer aparelho: o backup (.sqlite) e as mesmas fichas no
//   formato do Fultimator (.zip), para jogar se o Aniquimator sair do ar.
// - Não passa pelo nosso servidor e não usa armazenamento pago.

import { buildBackup } from "@local-db/backup";

export const DRIVE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
export const DRIVE_AVAILABLE = !!DRIVE_CLIENT_ID;

const SCOPE = "https://www.googleapis.com/auth/drive.file";
const BACKUP = { mark: "backup", name: "Aniquimator - backup.sqlite", mimeType: "application/x-sqlite3", description: "Backup das fichas do Aniquimator" };
const PLAN_B = { mark: "fultimator", name: "Aniquimator - para o Fultimator.zip", mimeType: "application/zip", description: "Fichas do Aniquimator no formato do Fultimator. Leia o LEIA-ME.txt" };
const LS = {
  connected: "aniquimator.drive.connected",
  auto: "aniquimator.drive.auto",
  last: "aniquimator.drive.last",
  hint: "aniquimator.drive.hint",
};

const read = (k) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k, v) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* sem armazenamento */
  }
};

/* ---------- estado observável ---------- */

// Token de acesso (vale ~1 h). Fica na sessão da aba para sobreviver a recarregar a página.
let token = (() => {
  try {
    const t = JSON.parse(sessionStorage.getItem("aniquimator.drive.token") || "null");
    return t && t.expires_at > Date.now() + 30_000 ? t : null;
  } catch {
    return null;
  }
})();
const keepToken = (t) => {
  try {
    if (t) sessionStorage.setItem("aniquimator.drive.token", JSON.stringify(t));
    else sessionStorage.removeItem("aniquimator.drive.token");
  } catch {
    /* ignora */
  }
};
const listeners = new Set();
export const driveState = () => ({
  available: DRIVE_AVAILABLE,
  connected: read(LS.connected) === "1",
  authorized: !!token && token.expires_at > Date.now() + 30_000,
  auto: read(LS.auto) !== "0",
  last: read(LS.last) ? JSON.parse(read(LS.last)) : null,
  email: read(LS.hint) || null,
});
const emit = () => listeners.forEach((fn) => fn(driveState()));
export function subscribeDrive(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/* ---------- Google Identity Services ---------- */

let gisPromise = null;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!gisPromise) {
    gisPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        gisPromise = null;
        reject(new Error("Não foi possível carregar o login do Google."));
      };
      document.head.appendChild(s);
    });
  }
  return gisPromise;
}

/**
 * Pede (ou renova) a permissão do Drive. Precisa vir de um clique na
 * primeira vez; depois o Google costuma renovar sem perguntar de novo.
 */
export async function authorize({ silent = false } = {}) {
  if (!DRIVE_AVAILABLE) throw new Error("Backup no Google Drive ainda não está configurado neste site.");
  if (token && token.expires_at > Date.now() + 30_000) return token.access_token;
  await loadGis();
  return new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: DRIVE_CLIENT_ID,
      scope: SCOPE,
      hint: read(LS.hint) || undefined,
      prompt: silent ? "" : read(LS.connected) === "1" ? "" : "consent",
      callback: (resp) => {
        if (resp.error) {
          reject(new Error(resp.error === "access_denied" ? "Permissão negada." : resp.error_description || resp.error));
          return;
        }
        token = { access_token: resp.access_token, expires_at: Date.now() + (resp.expires_in || 3600) * 1000 };
        keepToken(token);
        write(LS.connected, "1");
        emit();
        fetchEmail().catch(() => {});
        resolve(token.access_token);
      },
      error_callback: (err) => reject(new Error(err?.type === "popup_closed" ? "A janela do Google foi fechada." : "Não foi possível conectar ao Google.")),
    });
    client.requestAccessToken();
  });
}

async function api(path, init = {}) {
  const t = await authorize();
  const res = await fetch(`https://www.googleapis.com${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${t}`, ...(init.headers || {}) },
  });
  if (res.status === 401) {
    token = null;
    keepToken(null);
    emit();
    throw new Error("A permissão do Google expirou. Conecte de novo.");
  }
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Google Drive respondeu ${res.status}. ${body.slice(0, 120)}`);
  }
  return res;
}

async function fetchEmail() {
  const res = await api("/drive/v3/about?fields=user(emailAddress)");
  const { user } = await res.json();
  if (user?.emailAddress) {
    write(LS.hint, user.emailAddress);
    emit();
  }
}

async function findFile(kind) {
  const q = encodeURIComponent(`appProperties has { key='aniquimator' and value='${kind.mark}' } and trashed = false`);
  const res = await api(`/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime desc&pageSize=1&fields=files(id,name,modifiedTime,size)`);
  const { files } = await res.json();
  return files?.[0] || null;
}

/** Info do backup que está no Drive (ou null). */
export async function getRemoteBackup() {
  return findFile(BACKUP);
}

/** Cria ou substitui um dos nossos arquivos no Drive. */
async function upload(kind, bytes) {
  const existing = await findFile(kind);
  const { mark, name, mimeType, description } = kind;
  const meta = existing ? { name } : { name, mimeType, appProperties: { aniquimator: mark }, description };
  const boundary = "aniq" + Math.random().toString(36).slice(2);
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n`,
    `--${boundary}\r\nContent-Type: ${mimeType}\r\n\r\n`,
    bytes,
    `\r\n--${boundary}--`,
  ]);
  const res = await api(`/upload/drive/v3/files${existing ? `/${existing.id}` : ""}?uploadType=multipart&fields=id,modifiedTime,size`, {
    method: existing ? "PATCH" : "POST",
    headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
    body,
  });
  return res.json();
}

/**
 * Envia o backup atual e a cópia para o Fultimator. A cópia é um extra: se ela
 * falhar, o backup continua valendo e `planB` volta falso. `made` evita montar de novo.
 */
export async function saveToDrive(made) {
  const { bytes, count, docs } = made || (await buildBackup());
  const file = await upload(BACKUP, bytes);
  let planB = false;
  try {
    const { buildFultimatorZip } = await import("./fultimator");
    const zip = await buildFultimatorZip(docs);
    if (zip.players || zip.npcs) await upload(PLAN_B, zip.bytes);
    planB = true;
  } catch {
    /* tenta de novo no próximo backup */
  }
  const last = { at: file.modifiedTime || new Date().toISOString(), size: Number(file.size) || bytes.length, count, planB };
  write(LS.last, JSON.stringify(last));
  lastSignature = planB ? signature(bytes) : null;
  emit();
  return last;
}

/** Baixa o backup do Drive (bytes do arquivo .sqlite). */
export async function loadFromDrive() {
  const file = await findFile(BACKUP);
  if (!file) throw new Error("Ainda não há backup no seu Google Drive.");
  const res = await api(`/drive/v3/files/${file.id}?alt=media`);
  return { bytes: new Uint8Array(await res.arrayBuffer()), file };
}

export function setAutoBackup(on) {
  write(LS.auto, on ? "1" : "0");
  emit();
}

export function disconnectDrive() {
  try {
    if (token && window.google?.accounts?.oauth2) window.google.accounts.oauth2.revoke(token.access_token, () => {});
  } catch {
    /* ignora */
  }
  token = null;
  keepToken(null);
  write(LS.connected, null);
  write(LS.hint, null);
  write(LS.last, null);
  emit();
}

/* ---------- backup automático ---------- */

let lastSignature = null;
function signature(bytes) {
  // Soma rápida para saber se algo mudou desde o último envio.
  let h = bytes.length;
  for (let i = 0; i < bytes.length; i += 97) h = (h * 31 + bytes[i]) | 0;
  return h;
}

let autoTimer = null;
let running = false;
async function autoTick() {
  const st = driveState();
  if (!st.available || !st.connected || !st.auto || !st.authorized || running) return;
  running = true;
  try {
    const made = await buildBackup();
    if (signature(made.bytes) !== lastSignature) await saveToDrive(made);
  } catch {
    /* tenta de novo na próxima vez */
  } finally {
    running = false;
  }
}

/** Liga o backup automático: a cada 5 min e ao sair/ocultar a aba, se algo mudou. */
export function startAutoBackup() {
  if (autoTimer || !DRIVE_AVAILABLE) return;
  autoTimer = setInterval(autoTick, 5 * 60 * 1000);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") autoTick();
  });
}
