// Motor de banco local: SQLite (sql.js / WebAssembly) rodando no navegador.
// O arquivo .sqlite inteiro é guardado no IndexedDB após cada alteração.
// Nenhum servidor é necessário.

import initSqlJs from "sql.js";
import wasmUrl from "sql.js/dist/sql-wasm.wasm?url";
import { serialize, deserialize } from "./serialize";

const IDB_NAME = "aniquimator";
const IDB_STORE = "sqlite";
const IDB_KEY = "main";
const PERSIST_DELAY_MS = 250;

let dbPromise = null;
let db = null;
let persistTimer = null;
let dirty = false;
const listeners = new Set();
const statusListeners = new Set();
let status = { state: "idle", savedAt: null, error: null };
const channel =
  typeof BroadcastChannel !== "undefined"
    ? new BroadcastChannel("aniquimator-db")
    : null;

/* ---------------- IndexedDB (arquivo do banco) ---------------- */

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(IDB_STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet() {
  const idb = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, "readonly");
    const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut(bytes) {
  const idb = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = idb.transaction(IDB_STORE, "readwrite");
    tx.objectStore(IDB_STORE).put(bytes, IDB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/* ---------------- Inicialização ---------------- */

let SQL = null;

function createSchema(database) {
  database.run(`
    CREATE TABLE IF NOT EXISTS docs (
      collection TEXT NOT NULL,
      id TEXT NOT NULL,
      data TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      PRIMARY KEY (collection, id)
    );
    CREATE INDEX IF NOT EXISTS idx_docs_collection ON docs(collection);
  `);
}

async function loadFromStorage() {
  const saved = await idbGet();
  const database = saved ? new SQL.Database(new Uint8Array(saved)) : new SQL.Database();
  createSchema(database);
  return database;
}

export function getDb() {
  if (!dbPromise) {
    dbPromise = (async () => {
      SQL = await initSqlJs({ locateFile: () => wasmUrl });
      db = await loadFromStorage();
      try {
        // Pede ao navegador para não apagar os dados quando faltar espaço.
        await navigator.storage?.persist?.();
      } catch (e) {
        /* opcional */
      }
      return db;
    })();
  }
  return dbPromise;
}

/* ---------------- Status de salvamento ---------------- */

function setStatus(next) {
  status = { ...status, ...next };
  statusListeners.forEach((fn) => fn(status));
}

export function getSaveStatus() {
  return status;
}

export function subscribeSaveStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

/* ---------------- Persistência ---------------- */

async function persistNow() {
  if (!db || !dirty) return;
  clearTimeout(persistTimer);
  persistTimer = null;
  dirty = false;
  try {
    await idbPut(db.export());
    setStatus({ state: "saved", savedAt: Date.now(), error: null });
    channel?.postMessage({ type: "changed" });
  } catch (e) {
    dirty = true;
    console.error("Falha ao salvar o banco local:", e);
    setStatus({ state: "error", error: String(e?.message || e) });
  }
}

function schedulePersist() {
  dirty = true;
  setStatus({ state: "saving" });
  clearTimeout(persistTimer);
  persistTimer = setTimeout(persistNow, PERSIST_DELAY_MS);
}

export function flush() {
  return persistNow();
}

if (typeof window !== "undefined") {
  // Garante a gravação ao trocar de aba, minimizar ou fechar a página.
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") persistNow();
  });
  window.addEventListener("pagehide", () => persistNow());
}

// Outra aba salvou: recarrega o banco e atualiza as telas.
channel?.addEventListener("message", async (ev) => {
  if (ev.data?.type !== "changed" || !SQL) return;
  if (dirty) await persistNow();
  const fresh = await loadFromStorage();
  db?.close();
  db = fresh;
  dbPromise = Promise.resolve(db);
  notifyAll();
});

/* ---------------- Notificação de mudanças ---------------- */

export function subscribe(collection, fn) {
  const entry = { collection, fn };
  listeners.add(entry);
  return () => listeners.delete(entry);
}

function notify(collection) {
  // Microtask: as telas recebem os dados novos antes do próximo evento de teclado.
  queueMicrotask(() => {
    listeners.forEach((l) => {
      if (l.collection === collection) l.fn();
    });
  });
}

function notifyAll() {
  queueMicrotask(() => listeners.forEach((l) => l.fn()));
}

/* ---------------- Operações ---------------- */

export async function readCollection(collection) {
  const database = await getDb();
  const stmt = database.prepare("SELECT id, data FROM docs WHERE collection = ?");
  const out = [];
  try {
    stmt.bind([collection]);
    while (stmt.step()) {
      const row = stmt.getAsObject();
      out.push({ id: row.id, data: deserialize(row.data) });
    }
  } finally {
    stmt.free();
  }
  return out;
}

export async function readDoc(collection, id) {
  const database = await getDb();
  const stmt = database.prepare("SELECT data FROM docs WHERE collection = ? AND id = ?");
  try {
    stmt.bind([collection, String(id)]);
    if (stmt.step()) return deserialize(stmt.getAsObject().data);
    return undefined;
  } finally {
    stmt.free();
  }
}

export async function writeDoc(collection, id, data) {
  const database = await getDb();
  const now = Date.now();
  const clean = { ...data };
  delete clean.id; // o id fica na coluna própria e é reinserido na leitura
  database.run(
    `INSERT INTO docs (collection, id, data, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    [collection, String(id), serialize(clean), now, now]
  );
  schedulePersist();
  notify(collection);
}

export async function removeDoc(collection, id) {
  const database = await getDb();
  database.run("DELETE FROM docs WHERE collection = ? AND id = ?", [collection, String(id)]);
  schedulePersist();
  notify(collection);
}

/* ---------------- Backup ---------------- */

export async function exportDatabase() {
  const database = await getDb();
  return database.export();
}

// Junta outro banco (ex.: de alguém do grupo) ao seu, sem apagar nada.
// Se a mesma ficha existir nos dois, fica a versão editada por último.
export async function mergeDatabase(bytes) {
  const database = await getDb();
  const incoming = new SQL.Database(new Uint8Array(bytes));
  let count = 0;
  try {
    const res = incoming.exec(
      "SELECT collection, id, data, created_at, updated_at FROM docs"
    );
    const rows = res.length ? res[0].values : [];
    database.run("BEGIN");
    for (const [collection, id, data, createdAt, updatedAt] of rows) {
      database.run(
        `INSERT INTO docs (collection, id, data, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(collection, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at
         WHERE excluded.updated_at > docs.updated_at`,
        [collection, id, data, createdAt, updatedAt]
      );
      count++;
    }
    database.run("COMMIT");
  } catch (e) {
    try {
      database.run("ROLLBACK");
    } catch (_) {
      /* sem transação aberta */
    }
    throw new Error("Este arquivo não é um banco do Aniquimator.");
  } finally {
    incoming.close();
  }
  dirty = true;
  await persistNow();
  notifyAll();
  return count;
}

export async function importDatabase(bytes) {
  await getDb();
  const incoming = new SQL.Database(new Uint8Array(bytes));
  // Confere se é um banco deste app antes de substituir.
  const check = incoming.exec(
    "SELECT name FROM sqlite_master WHERE type='table' AND name='docs'"
  );
  if (!check.length) {
    incoming.close();
    throw new Error("Este arquivo não é um banco do Aniquimator.");
  }
  createSchema(incoming);
  db.close();
  db = incoming;
  dbPromise = Promise.resolve(db);
  dirty = true;
  await persistNow();
  notifyAll();
}
