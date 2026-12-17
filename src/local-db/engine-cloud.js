// Motor de banco em nuvem: as fichas ficam no Postgres (via API) e há uma
// cópia em memória para a tela responder na hora.
//
// Auto-save: cada alteração vai para a cache e para uma fila. A fila é
// enviada ~600 ms depois da última alteração. Se o servidor estiver
// "acordando" (plano gratuito do Render) ou sem internet, a fila fica guardada
// neste aparelho e é reenviada sozinha. Nada se perde ao fechar a aba.
//
// Sincronização: a cada poucos segundos, busca o que o resto do grupo mudou.

import { api, getSession, onSessionChange } from "./session";
import { serialize, deserialize } from "./serialize";

const PENDING_KEY = "aniquimator.pending";
const FLUSH_DELAY_MS = 600;
const POLL_MS = 5000;

const collections = new Map(); // nome -> { promise, docs: Map<id, json string> }
const listeners = new Set();
const statusListeners = new Set();
let status = { state: "idle", savedAt: null, error: null };

let pending = loadPending(); // chave "coleção/id" -> { collection, id, type, json }
const inflight = new Set(); // chaves sendo enviadas agora
const ackSeq = new Map(); // chave -> seq da nossa última gravação confirmada
let lastSeq = 0;
let flushTimer = null;
let retryDelay = 2000;
let flushing = false;
let pollTimer = null;
let groupsKey = null; // muda quando entra/sai de grupos ou um grupo é editado
const groupListeners = new Set();

const keyOf = (collection, id) => `${collection}/${id}`;

/* ---------------- Fila persistente ---------------- */

function loadPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING_KEY) || "{}");
  } catch (e) {
    return {};
  }
}

function savePending() {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(pending));
  } catch (e) {
    console.warn("Não foi possível guardar a fila de salvamento:", e);
  }
}

/* ---------------- Status ---------------- */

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

/* ---------------- Notificações ---------------- */

export function subscribe(collection, fn) {
  const entry = { collection, fn };
  listeners.add(entry);
  return () => listeners.delete(entry);
}

function notify(collection) {
  queueMicrotask(() =>
    listeners.forEach((l) => {
      if (l.collection === collection) l.fn();
    })
  );
}

function notifyAll() {
  queueMicrotask(() => listeners.forEach((l) => l.fn()));
}

/* ---------------- Leitura ---------------- */

function applyPendingTo(name, docs) {
  // Alterações ainda não enviadas valem mais que o que veio do servidor.
  Object.values(pending).forEach((p) => {
    if (p.collection !== name) return;
    if (p.type === "put") docs.set(p.id, p.json);
    else docs.delete(p.id);
  });
}

// A API do plano gratuito dorme quando parada; enquanto acorda (até ~1 min)
// as chamadas falham sem resposta ou com 502/503. Tenta de novo por até 2 min.
async function getWithWakeRetry(path) {
  const deadline = Date.now() + 120000;
  let delay = 2000;
  for (;;) {
    try {
      return await api("GET", path);
    } catch (e) {
      const waking = e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504;
      if (!waking || Date.now() + delay > deadline) throw e;
      setStatus({ state: "offline", error: null });
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 1.5, 8000);
    }
  }
}

function ensureCollection(name) {
  let entry = collections.get(name);
  if (!entry) {
    entry = { docs: new Map(), promise: null };
    entry.promise = getWithWakeRetry(`/api/docs/${encodeURIComponent(name)}`)
      .then((res) => {
        // Servidor acordou: tira o aviso "Aguardando servidor".
        if (status.state === "offline" && !Object.keys(pending).length) {
          setStatus({ state: "saved", savedAt: status.savedAt });
        }
        res.docs.forEach((d) => entry.docs.set(d.id, JSON.stringify(d.data)));
        applyPendingTo(name, entry.docs);
        if (!lastSeq) lastSeq = res.seq;
        startPolling();
      })
      .catch((e) => {
        collections.delete(name); // tenta de novo na próxima leitura
        throw e;
      });
    collections.set(name, entry);
  }
  return entry.promise.then(() => entry);
}

export async function readCollection(name) {
  const entry = await ensureCollection(name);
  return [...entry.docs.entries()].map(([id, json]) => ({ id, data: deserialize(json) }));
}

export async function readDoc(name, id) {
  const entry = await ensureCollection(name);
  const json = entry.docs.get(String(id));
  return json === undefined ? undefined : deserialize(json);
}

/* ---------------- Escrita ---------------- */

function setLocal(name, id, json) {
  const entry = collections.get(name);
  if (!entry) return;
  if (json === null) entry.docs.delete(id);
  else entry.docs.set(id, json);
}

function enqueue(item) {
  pending[keyOf(item.collection, item.id)] = item;
  savePending();
  setStatus({ state: "saving", error: null });
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, FLUSH_DELAY_MS);
}

export async function writeDoc(name, id, data) {
  const clean = { ...data };
  delete clean.id;
  const json = serialize(clean);
  id = String(id);
  await ensureCollection(name).catch(() => {});
  setLocal(name, id, json);
  enqueue({ collection: name, id, type: "put", json });
  notify(name);
}

export async function removeDoc(name, id) {
  id = String(id);
  await ensureCollection(name).catch(() => {});
  setLocal(name, id, null);
  enqueue({ collection: name, id, type: "delete" });
  notify(name);
}

async function reloadDoc(name, id) {
  try {
    const res = await api("GET", `/api/docs/${encodeURIComponent(name)}/${encodeURIComponent(id)}`);
    setLocal(name, id, res.doc ? JSON.stringify(res.doc.data) : null);
    notify(name);
  } catch (e) {
    /* fica como está */
  }
}

export async function flush() {
  if (flushing || !getSession()) return;
  clearTimeout(flushTimer);
  flushing = true;
  let failed = false;
  try {
    for (const key of Object.keys(pending)) {
      const item = pending[key];
      delete pending[key];
      inflight.add(key);
      const path = `/api/docs/${encodeURIComponent(item.collection)}/${encodeURIComponent(item.id)}`;
      try {
        const res =
          item.type === "put"
            ? await api("PUT", path, { data: JSON.parse(item.json) })
            : await api("DELETE", path);
        if (res?.seq) ackSeq.set(key, res.seq);
      } catch (e) {
        if (e.status === 403 || e.status === 400 || e.status === 413) {
          // Não adianta tentar de novo: avisa e volta a ficha ao que está no servidor.
          setStatus({ state: "error", error: e.message });
          if (!pending[key]) reloadDoc(item.collection, item.id);
        } else {
          // Sem conexão, servidor acordando, sessão expirada ou erro 5xx: guarda para depois.
          if (!pending[key]) pending[key] = item;
          failed = true;
          if (e.status === 401) break;
        }
      } finally {
        inflight.delete(key);
        savePending();
      }
      if (failed) break;
    }
  } finally {
    flushing = false;
  }

  if (failed) {
    setStatus({ state: "offline", error: null });
    flushTimer = setTimeout(flush, retryDelay);
    retryDelay = Math.min(retryDelay * 2, 30000);
  } else if (Object.keys(pending).length) {
    flushTimer = setTimeout(flush, FLUSH_DELAY_MS); // chegaram alterações durante o envio
  } else {
    retryDelay = 2000;
    if (status.state !== "error") setStatus({ state: "saved", savedAt: Date.now() });
  }
}

/** Espera tudo o que foi alterado chegar ao servidor (ou falha depois de `ms`). */
export async function settle(ms = 15000) {
  const until = Date.now() + ms;
  while (Object.keys(pending).length || flushing) {
    if (Date.now() > until) throw new Error("As alterações ainda não chegaram ao servidor.");
    await flush();
    await new Promise((r) => setTimeout(r, 150));
  }
}

/* ---------------- Sincronização com o grupo ---------------- */

/** Avisa quando seus grupos mudam (entrou, saiu, mestre editou). */
export function subscribeGroups(fn) {
  groupListeners.add(fn);
  return () => groupListeners.delete(fn);
}

// Recarrega as coleções abertas: entrar/sair de um grupo muda quais
// fichas você pode ver, inclusive fichas antigas que não "mudaram".
async function resyncAll() {
  for (const name of [...collections.keys()]) {
    try {
      const res = await api("GET", `/api/docs/${encodeURIComponent(name)}`);
      const entry = collections.get(name);
      if (!entry) continue;
      const docs = new Map();
      res.docs.forEach((d) => docs.set(d.id, JSON.stringify(d.data)));
      applyPendingTo(name, docs);
      entry.docs = docs;
      notify(name);
    } catch (e) {
      /* fica com o que tem; a próxima mudança tenta de novo */
    }
  }
}

function checkGroupsKey(key) {
  if (key === undefined || key === groupsKey) return;
  const first = groupsKey === null;
  groupsKey = key;
  if (first) return;
  resyncAll();
  groupListeners.forEach((fn) => fn());
}

/** Chamado pelas telas de grupo depois de entrar/sair/editar. */
export function groupsChanged() {
  groupsKey = null; // a próxima consulta só registra a chave nova
  resyncAll();
  groupListeners.forEach((fn) => fn());
}

async function poll() {
  if (!getSession() || document.visibilityState === "hidden" || !lastSeq) return;
  try {
    let more = true;
    const touched = new Set();
    while (more) {
      const res = await api("GET", `/api/changes?since=${lastSeq}`);
      res.changes.forEach((c) => {
        const key = keyOf(c.collection, c.id);
        if (pending[key] || inflight.has(key)) return; // edição local mais nova
        if ((ackSeq.get(key) || 0) >= c.seq) return; // eco da nossa gravação
        if (!collections.has(c.collection)) return; // coleção que esta tela não usa
        setLocal(c.collection, c.id, c.deleted ? null : JSON.stringify(c.data));
        touched.add(c.collection);
      });
      lastSeq = Math.max(lastSeq, res.seq);
      more = res.more;
      checkGroupsKey(res.groupsKey);
    }
    touched.forEach(notify);
  } catch (e) {
    /* tenta de novo no próximo ciclo */
  }
}

function startPolling() {
  if (pollTimer) return;
  pollTimer = setInterval(poll, POLL_MS);
}

if (typeof window !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      poll();
      flush();
    }
  });
  window.addEventListener("online", () => flush());
  // Envia o que ficou na fila de uma sessão anterior.
  setTimeout(() => {
    if (Object.keys(pending).length) {
      setStatus({ state: "saving" });
      flush();
    }
  }, 500);
}

onSessionChange((s) => {
  if (s) {
    flush();
    return;
  }
  // Saiu: limpa a cópia em memória (a fila fica guardada até entrar de novo).
  collections.clear();
  lastSeq = 0;
  groupsKey = null;
  notifyAll();
});

/* ---------------- Backup ---------------- */

export async function exportMine() {
  await flush();
  const res = await api("GET", "/api/export");
  return res.docs;
}

export async function importDocs(docs) {
  let imported = 0;
  let skipped = 0;
  // Em lotes, para não estourar o tamanho de uma requisição.
  for (let i = 0; i < docs.length; i += 25) {
    const res = await api("POST", "/api/import", { docs: docs.slice(i, i + 25) });
    imported += res.imported;
    skipped += res.skipped;
  }
  collections.clear();
  notifyAll();
  return { imported, skipped };
}
