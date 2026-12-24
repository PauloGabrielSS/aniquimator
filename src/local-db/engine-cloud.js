// Motor de banco em nuvem: as fichas ficam no Postgres (via API) e há uma
// cópia em memória para a tela responder na hora.
//
// Auto-save: cada alteração vai para a cache e para uma fila. A fila é
// enviada ~600 ms depois da última alteração. Se o servidor estiver
// "acordando" (plano gratuito do Render) ou sem internet, a fila fica guardada
// neste aparelho e é reenviada sozinha. Nada se perde ao fechar a aba.
//
// Fichas de personagem podem ser editadas pelo dono e pelo mestre ao mesmo tempo:
// cada gravação leva a versão de onde partiu e, se a ficha mudou, as edições são juntadas.
//
// Sem internet: cada coleção aberta tem uma cópia no IndexedDB. Se o servidor não
// responde, a tela abre com a cópia e a coleção é recarregada assim que ele voltar.
//
// Sincronização: a cada poucos segundos, busca o que o resto do grupo mudou.

import { noteChecks } from "./checks";
import { noteFlashes } from "./flashes";
import { noteTables } from "./table";
import { api, getSession, noReply, onSessionChange, takeMissed } from "./session";
import { noteFail, onBack } from "./connection";
import { dropCopies, dropCopy, getCopy, putCopy } from "./offline-store";
import { serialize, deserialize } from "./serialize";
import { merge3, same } from "./merge";

const MERGED = "player-personal";
const PENDING_KEY = "aniquimator.pending";
const SPILL_KEY = "pending";
const FLUSH_DELAY_MS = 600;
const POLL_MS = 5000;
const COPY_WAIT_MS = 4000; // espera pelo servidor antes de usar a cópia do aparelho
const COPY_DELAY_MS = 5000;

const collections = new Map(); // nome -> { promise, ready, docs: Map<id, json string> }
const listeners = new Set();
const statusListeners = new Set();
let status = { state: "idle", savedAt: null, error: null };

const bases = new Map(); // ficha -> { seq, json } como o servidor tinha quando a edição começou
let spilled = false;
let pending = loadPending(); // chave "coleção/id" -> { collection, id, type, json }
const inflight = new Map(); // chave -> alteração sendo enviada agora
const sent = new Map(); // chave -> { seq, item }: nossa última gravação confirmada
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
    const saved = JSON.parse(localStorage.getItem(PENDING_KEY) || "{}");
    Object.entries(saved).forEach(([key, { base, ...item }]) => {
      if (base) bases.set(key, base);
      saved[key] = item;
    });
    return saved;
  } catch (e) {
    return {};
  }
}

/** A fila como fica guardada, só com as chaves pedidas (todas, sem `keys`). */
function pendingOut(keys) {
  const out = {};
  Object.entries(pending).forEach(([key, item]) => {
    if (keys && !keys.has(key)) return;
    const base = bases.get(key);
    // Fichas enormes vão sem a cópia de partida, para caber no aparelho.
    out[key] = base ? { ...item, base: { seq: base.seq, ...(base.json?.length < 200000 && { json: base.json }) } } : item;
  });
  return out;
}

// De quem é a fila guardada. Com várias contas no aparelho, a fila de uma
// nunca pode ser enviada com o login de outra: fica guardada à parte até
// aquela conta voltar.
const OWNER_KEY = "aniquimator.pending.owner";
const stashKey = (uid) => `pending@${uid}`;
function queueOwner() {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch (e) {
    return null;
  }
}
function setQueueOwner(uid) {
  try {
    if (uid) localStorage.setItem(OWNER_KEY, uid);
    else localStorage.removeItem(OWNER_KEY);
  } catch (e) {
    /* opcional */
  }
}

function savePending() {
  try {
    const out = pendingOut();
    const uid = getSession()?.user?.uid;
    if (uid && Object.keys(out).length && !adopting) setQueueOwner(uid);
    try {
      localStorage.setItem(PENDING_KEY, JSON.stringify(out));
      if (spilled) dropCopy(SPILL_KEY);
      spilled = false;
    } catch (e) {
      // Não coube no localStorage: a fila inteira vai para o IndexedDB.
      localStorage.removeItem(PENDING_KEY);
      spilled = true;
      putCopy(SPILL_KEY, out);
    }
  } catch (e) {
    console.warn("Não foi possível guardar a fila de salvamento:", e);
  }
}

// Fila que não coube no localStorage da última vez.
const fromSpill = new Set();
const restored = getCopy(SPILL_KEY).then((saved) => {
  if (!saved) return;
  spilled = true;
  Object.entries(saved).forEach(([key, { base, ...item }]) => {
    if (pending[key]) return;
    if (base) bases.set(key, base);
    pending[key] = item;
    fromSpill.add(key);
  });
});

/**
 * Liga a fila à conta que está entrando: o que sobrou de outra conta vai para
 * a reserva dela, e o que esta conta deixou guardado antes volta para a fila.
 */
let adopting = null;
function adopt() {
  const uid = getSession()?.user?.uid;
  if (!uid) return Promise.resolve();
  const before = new Set(Object.keys(pending)); // o que já estava antes desta conta mexer
  adopting = (async () => {
    await restored;
    fromSpill.forEach((k) => before.add(k));
    const was = queueOwner();
    if (was && was !== uid) {
      const theirs = pendingOut(new Set([...before].filter((k) => pending[k])));
      if (Object.keys(theirs).length) {
        const old = (await getCopy(stashKey(was))) || {};
        await putCopy(stashKey(was), { ...old, ...theirs });
        Object.keys(theirs).forEach((k) => {
          delete pending[k];
          bases.delete(k);
        });
      }
      const mine = await getCopy(stashKey(uid));
      if (mine) {
        Object.entries(mine).forEach(([key, { base, ...item }]) => {
          if (pending[key]) return;
          if (base) bases.set(key, base);
          pending[key] = item;
        });
        await dropCopy(stashKey(uid));
      }
    }
    setQueueOwner(uid);
  })()
    .catch((e) => console.warn("Não foi possível separar a fila de salvamento por conta:", e))
    .finally(() => {
      adopting = null;
      savePending();
    });
  return adopting;
}
adopt();

/** Quantas alterações ainda não chegaram ao servidor. */
export const pendingCount = () => new Set([...Object.keys(pending), ...inflight.keys()]).size;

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

/** Anota a versão do servidor; a de uma edição ainda não enviada não muda. */
function setBase(name, id, seq, json) {
  const key = keyOf(name, id);
  if (name === MERGED && seq && !pending[key] && !inflight.has(key)) bases.set(key, { seq, json });
}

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
async function getWithWakeRetry(path, keepTrying = () => false) {
  const deadline = Date.now() + 120000;
  let delay = 2000;
  for (;;) {
    try {
      return await api("GET", path);
    } catch (e) {
      if (!noReply(e) || (Date.now() + delay > deadline && !keepTrying())) throw e;
      setStatus({ state: "offline", error: null });
      await new Promise((r) => setTimeout(r, delay));
      delay = Math.min(delay * 1.5, keepTrying() ? 20000 : 8000);
    }
  }
}

/** Troca os documentos da coleção pelos que vieram do servidor (`seq`: de quando é a resposta). */
function putFresh(name, entry, { docs: list, seq }) {
  const docs = new Map();
  list.forEach((d) => {
    const json = JSON.stringify(d.data);
    docs.set(d.id, json);
    if ((ackSeq.get(keyOf(name, d.id)) || 0) <= d.seq) setBase(name, d.id, d.seq, json);
  });
  // O que confirmamos depois dessa resposta, ou ainda estamos enviando, não aparece nela.
  const apply = (item) => {
    if (item.collection !== name) return;
    if (item.type === "put") docs.set(item.id, item.json);
    else docs.delete(item.id);
  };
  sent.forEach((s) => s.seq > seq && apply(s.item));
  inflight.forEach(apply);
  applyPendingTo(name, docs);
  entry.docs = docs;
  entry.ready = true;
  keepCopy(name);
}

async function loadFresh(name, entry) {
  const res = await getWithWakeRetry(`/api/docs/${encodeURIComponent(name)}`, () => entry.fromCopy && collections.get(name) === entry);
  // Servidor acordou: tira o aviso "Aguardando servidor".
  if (status.state === "offline" && !Object.keys(pending).length) setStatus({ state: "saved", savedAt: status.savedAt });
  if (collections.get(name) !== entry) return;
  putFresh(name, entry, res);
  if (!lastSeq) lastSeq = res.seq;
  startPolling();
  if (entry.fromCopy) notify(name); // a tela já estava aberta com a cópia
  entry.fromCopy = false;
}

async function loadFirst(name, entry) {
  let failure = null;
  const fresh = loadFresh(name, entry).then(
    () => "ok",
    (e) => {
      failure = e;
      return "failed";
    }
  );
  await restored;
  const copy = await getCopy(copyKey(name));
  if (copy) {
    const wait = navigator.onLine === false ? 300 : COPY_WAIT_MS;
    const first = await Promise.race([fresh, new Promise((r) => setTimeout(() => r("slow"), wait))]);
    if (first === "slow" || (first === "failed" && noReply(failure))) {
      useCopyOf(name, entry, copy);
      noteFail();
      return;
    }
  }
  if ((await fresh) === "failed") throw failure;
}

function ensureCollection(name) {
  let entry = collections.get(name);
  if (!entry) {
    entry = { docs: new Map(), promise: null, ready: false, fromCopy: false };
    collections.set(name, entry);
    entry.promise = loadFirst(name, entry).catch((e) => {
      if (collections.get(name) === entry) collections.delete(name); // tenta de novo na próxima leitura
      throw e;
    });
  }
  return entry.promise.then(() => entry);
}

/* ---------------- Cópia no aparelho ---------------- */

const copyKey = (name) => `docs|${getSession()?.user?.uid}|${name}`;
const copyTimers = new Map();

/** Agenda a gravação da cópia: as edições seguidas viram uma gravação só. */
function keepCopy(name) {
  if (!copyTimers.has(name)) copyTimers.set(name, setTimeout(() => writeCopy(name), COPY_DELAY_MS));
}

function writeCopy(name) {
  clearTimeout(copyTimers.get(name));
  copyTimers.delete(name);
  const entry = collections.get(name);
  if (!entry?.ready || !getSession()) return;
  // Versão de partida de cada ficha, para juntar edições. Só guarda o texto quando ele difere.
  const from = {};
  if (name === MERGED) {
    entry.docs.forEach((json, id) => {
      const base = bases.get(keyOf(name, id));
      if (base) from[id] = base.json === json ? { seq: base.seq } : base;
    });
  }
  putCopy(copyKey(name), { at: Date.now(), docs: [...entry.docs], from });
}

function useCopyOf(name, entry, copy) {
  const docs = new Map(copy.docs);
  docs.forEach((json, id) => {
    const base = copy.from[id];
    if (base) setBase(name, id, base.seq, base.json ?? json);
  });
  applyPendingTo(name, docs);
  entry.docs = docs;
  entry.ready = true;
  entry.fromCopy = true;
}

// O que o site promete sem internet precisa já ter sido baixado: uma vez por dia,
// carrega as coleções que a pessoa não abriu.
const PROMISED = ["player-personal", "npc-personal", "encounters", "gm-tools", "pc-folders", "rolls-prepared"];
async function warmCopies() {
  for (const name of PROMISED) {
    if (!getSession() || collections.has(name)) continue;
    const copy = await getCopy(copyKey(name));
    if (copy && Date.now() - copy.at < 86400000) continue;
    await ensureCollection(name).catch(() => {});
  }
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
  keepCopy(name);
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
    const json = res.doc ? JSON.stringify(res.doc.data) : null;
    if (json) setBase(name, id, res.doc.seq, json);
    setLocal(name, id, json);
    notify(name);
  } catch (e) {
    /* fica como está */
  }
}

/**
 * O servidor recusou porque a ficha mudou (o mestre ou o dono mexeu, ou outro
 * aparelho): junta as duas edições e deixa o resultado na fila.
 */
function mergeConflict(key, item, theirs) {
  const base = bases.get(key);
  const mine = pending[key] || item;
  bases.set(key, { seq: theirs.seq, json: JSON.stringify(theirs.data) });
  if (mine.type !== "put") return;
  let data;
  if (base?.json) data = merge3(JSON.parse(base.json), JSON.parse(mine.json), theirs.data);
  else if (theirs.owner === getSession()?.user?.uid) data = JSON.parse(mine.json); // sem a cópia de partida, vale a do dono
  else {
    data = theirs.data;
    setStatus({ state: "error", error: "A ficha mudou enquanto você estava sem conexão. Suas últimas mudanças não foram salvas." });
  }
  const json = JSON.stringify(data);
  setLocal(item.collection, item.id, json);
  if (same(data, theirs.data)) delete pending[key];
  else pending[key] = { ...mine, json };
  ackSeq.set(key, Math.max(ackSeq.get(key) || 0, theirs.seq));
  notify(item.collection);
}

export async function flush() {
  if (adopting) {
    adopting.then(() => flush());
    return;
  }
  if (flushing || !getSession()) return;
  clearTimeout(flushTimer);
  flushing = true;
  let failed = false;
  try {
    for (const key of Object.keys(pending)) {
      const item = pending[key];
      delete pending[key];
      inflight.set(key, item);
      const path = `/api/docs/${encodeURIComponent(item.collection)}/${encodeURIComponent(item.id)}`;
      try {
        const res =
          item.type === "put"
            ? await api("PUT", path, { data: JSON.parse(item.json), base: bases.get(key)?.seq })
            : await api("DELETE", path);
        if (res?.seq) {
          ackSeq.set(key, res.seq);
          sent.set(key, { seq: res.seq, item });
        }
        if (item.collection === MERGED) {
          if (item.type === "put" && res?.seq) bases.set(key, { seq: res.seq, json: item.json });
          else bases.delete(key);
        }
      } catch (e) {
        if (e.status === 409 && e.data?.doc && item.type === "put") {
          mergeConflict(key, item, e.data.doc);
        } else if (e.status === 403 || e.status === 400 || e.status === 413) {
          // Não adianta tentar de novo: avisa e volta a ficha ao que está no servidor.
          setStatus({ state: "error", error: e.message });
          if (!pending[key]) setTimeout(() => reloadDoc(item.collection, item.id), 0);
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
      putFresh(name, entry, res);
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
        const json = c.deleted ? null : JSON.stringify(c.data);
        if (json) setBase(c.collection, c.id, c.seq, json);
        setLocal(c.collection, c.id, json);
        touched.add(c.collection);
      });
      lastSeq = Math.max(lastSeq, res.seq);
      more = res.more;
      checkGroupsKey(res.groupsKey);
      noteChecks(res.checks);
      noteFlashes(res.flashes);
      noteTables(res.tables);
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
  const leave = () => [...copyTimers.keys()].forEach(writeCopy);
  document.addEventListener("visibilitychange", () => document.visibilityState === "hidden" && leave());
  window.addEventListener("pagehide", leave);
  window.addEventListener("online", () => flush());
  onBack(() => {
    retryDelay = 2000;
    flush();
    // Grupos, classes ou diário vieram da cópia (ou nem vieram): busca de novo.
    if (takeMissed()) groupsChanged();
  });
  setTimeout(() => navigator.onLine !== false && warmCopies(), 20000);
  // Envia o que ficou na fila de uma sessão anterior.
  setTimeout(async () => {
    await restored;
    if (Object.keys(pending).length) {
      setStatus({ state: "saving" });
      flush();
    }
  }, 500);
}

onSessionChange((s) => {
  if (s) {
    adopt().then(() => flush());
    return;
  }
  // Saiu: limpa a cópia em memória (a fila fica guardada até entrar de novo).
  copyTimers.forEach((t) => clearTimeout(t));
  copyTimers.clear();
  dropCopies("docs|");
  collections.clear();
  bases.clear();
  sent.clear();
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
