// Substituto local de "firebase/firestore". Mantém a mesma API usada pelo app,
// mas guarda tudo no SQLite do navegador (veja engine.js).

import { readCollection, readDoc, writeDoc, removeDoc, subscribe } from "./engine";
import { runQuery, DOCUMENT_ID } from "./query";
import { Timestamp, cloneValue } from "./serialize";

export { Timestamp };

const FIRESTORE = { type: "firestore", local: true };

export function getFirestore() {
  return FIRESTORE;
}

function newId() {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

function joinPath(parts) {
  return parts
    .filter((p) => p !== undefined && p !== null)
    .map(String)
    .join("/")
    .split("/")
    .filter(Boolean);
}

function makeCollectionRef(path) {
  return { type: "collection", path, id: path.split("/").pop(), firestore: FIRESTORE };
}

function makeDocRef(collectionPath, id) {
  return {
    type: "document",
    collection: collectionPath,
    id: String(id),
    path: `${collectionPath}/${id}`,
    firestore: FIRESTORE,
    parent: makeCollectionRef(collectionPath),
  };
}

export function collection(parent, ...pathSegments) {
  const base = parent?.type === "document" ? [parent.path] : [];
  return makeCollectionRef(joinPath([...base, ...pathSegments]).join("/"));
}

export function doc(parent, ...pathSegments) {
  if (parent?.type === "collection") {
    const id = pathSegments.length ? joinPath(pathSegments).join("/") : newId();
    return makeDocRef(parent.path, id);
  }
  const segs = joinPath(pathSegments);
  const id = segs.pop();
  return makeDocRef(segs.join("/"), id);
}

/* ---------------- Consultas ---------------- */

export function where(field, op, value) {
  return { type: "where", field: field?.__documentId ? DOCUMENT_ID : field, op, value };
}
export function orderBy(field, direction = "asc") {
  return { type: "orderBy", field: field?.__documentId ? DOCUMENT_ID : field, direction };
}
export function limit(count) {
  return { type: "limit", count };
}
export function startAfter(...values) {
  return { type: "startAfter", values };
}
export function startAt(...values) {
  return { type: "startAt", values };
}
export function documentId() {
  return { __documentId: true };
}

export function query(base, ...constraints) {
  const flat = constraints.flat().filter(Boolean);
  if (base.type === "query") {
    return { ...base, constraints: [...base.constraints, ...flat] };
  }
  return { type: "query", collection: base.path, constraints: flat, firestore: FIRESTORE };
}

/* ---------------- Snapshots ---------------- */

function docSnapshot(collectionPath, id, data) {
  return {
    id,
    ref: makeDocRef(collectionPath, id),
    exists: () => data !== undefined,
    data: () => (data === undefined ? undefined : data),
    get: (field) =>
      field.split(".").reduce((o, k) => (o == null ? undefined : o[k]), data),
  };
}

function querySnapshot(collectionPath, items) {
  const docs = items.map((it) => docSnapshot(collectionPath, it.id, it.data));
  return {
    docs,
    size: docs.length,
    empty: docs.length === 0,
    forEach: (fn) => docs.forEach(fn),
  };
}

function targetCollection(target) {
  return target.type === "document" ? target.collection : target.path || target.collection;
}

async function runTarget(target) {
  if (target.type === "document") {
    const data = await readDoc(target.collection, target.id);
    return docSnapshot(target.collection, target.id, data);
  }
  const coll = targetCollection(target);
  const all = await readCollection(coll);
  const items = target.type === "query" ? runQuery(all, target.constraints) : all;
  return querySnapshot(coll, items);
}

export function getDoc(ref) {
  return runTarget(ref);
}
export const getDocFromServer = getDoc;
export const getDocFromCache = getDoc;

export function getDocs(q) {
  return runTarget(q);
}
export const getDocsFromServer = getDocs;
export const getDocsFromCache = getDocs;

/* ---------------- Escrita ---------------- */

function isPlainObject(v) {
  return v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Timestamp);
}

function deepMerge(target, source) {
  const out = { ...(target || {}) };
  for (const [k, v] of Object.entries(source)) {
    out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : v;
  }
  return out;
}

// Cópia profunda (evita que a tela altere o objeto guardado por referência).
const clone = cloneValue;

export async function setDoc(ref, data, options) {
  let next = clone(data);
  if (options?.merge) {
    const current = await readDoc(ref.collection, ref.id);
    next = deepMerge(current, next);
  }
  await writeDoc(ref.collection, ref.id, next);
}

export async function updateDoc(ref, data) {
  const current = await readDoc(ref.collection, ref.id);
  if (current === undefined) throw new Error(`Documento não encontrado: ${ref.path}`);
  const next = clone(current);
  for (const [path, value] of Object.entries(clone(data))) {
    const keys = path.split(".");
    let obj = next;
    keys.slice(0, -1).forEach((k) => {
      if (!isPlainObject(obj[k])) obj[k] = {};
      obj = obj[k];
    });
    obj[keys[keys.length - 1]] = value;
  }
  await writeDoc(ref.collection, ref.id, next);
}

export async function addDoc(collectionRef, data) {
  const ref = makeDocRef(collectionRef.path, newId());
  await writeDoc(ref.collection, ref.id, clone(data));
  return ref;
}

export async function deleteDoc(ref) {
  await removeDoc(ref.collection, ref.id);
}

export function serverTimestamp() {
  return Timestamp.now();
}

export function writeBatch() {
  const ops = [];
  return {
    set: (ref, data, opts) => (ops.push(() => setDoc(ref, data, opts)), undefined),
    update: (ref, data) => (ops.push(() => updateDoc(ref, data)), undefined),
    delete: (ref) => (ops.push(() => deleteDoc(ref)), undefined),
    commit: async () => {
      for (const op of ops) await op();
    },
  };
}

/* ---------------- Tempo real ---------------- */

export function onSnapshot(target, onNext, onError) {
  if (typeof onNext === "object" && onNext !== null) {
    onError = onNext.error;
    onNext = onNext.next;
  }
  let active = true;
  const emit = () => {
    runTarget(target)
      .then((snap) => active && onNext?.(snap))
      .catch((e) => active && (onError ? onError(e) : console.error(e)));
  };
  const unsub = subscribe(targetCollection(target), emit);
  emit();
  return () => {
    active = false;
    unsub();
  };
}

/* Chave estável para os hooks (as telas recriam a consulta a cada render). */
export function targetKey(target) {
  if (!target) return "";
  if (target.type === "document") return `doc:${target.path}`;
  return `q:${targetCollection(target)}:${JSON.stringify(target.constraints || [])}`;
}
