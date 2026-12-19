// Teste em grupo na mesa: um líder e quem apoia. A API guarda só em memória.
// As consultas periódicas (mudanças e avisos) dizem se há um teste aberto; só
// enquanto houver, este módulo pergunta o andamento a cada 3 s.

import { useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/check`;
let state = {}; // groupId -> teste
const listeners = new Set();
let timer = null;

function put(gid, check) {
  if (check ? state[gid]?.id === check.id && state[gid].v >= check.v : !state[gid]) return;
  const { [gid]: _old, ...rest } = state;
  state = check ? { ...rest, [gid]: check } : rest;
  const busy = Object.values(state).some((c) => !c.lead);
  if (busy && !timer) timer = setInterval(() => document.visibilityState === "visible" && Object.keys(state).forEach(load), 3000);
  if (!busy && timer) {
    clearInterval(timer);
    timer = null;
  }
  listeners.forEach((fn) => fn());
}
const load = (gid) => api("GET", path(gid), undefined, { timeoutMs: 15000 }).then((r) => put(gid, r.check)).catch(() => {});

/** Resumo vindo das consultas periódicas: [{ groupId, id, v }]. */
export function noteChecks(list) {
  if (!CLOUD || !Array.isArray(list)) return;
  list.forEach((c) => (state[c.groupId]?.id !== c.id || state[c.groupId].v < c.v) && load(c.groupId));
  Object.keys(state).forEach((gid) => !list.some((c) => c.groupId === gid) && load(gid));
}

const send = async (gid, method, sub, body) => {
  const r = await api(method, path(gid) + sub, body);
  put(gid, r.check);
  return r.check;
};
/** { charId (líder), attrs: ["DES", "AST"], dl, text } */
export const startCheck = (gid, body) => send(gid, "POST", "", body);
export const supportCheck = (gid, body) => send(gid, "POST", "/support", body);
export const leadCheck = (gid, body) => send(gid, "POST", "/lead", body);
export const closeCheck = (gid) => send(gid, "DELETE", "");

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
/** { groupId: teste } dos meus grupos. */
export const useChecks = () => useSyncExternalStore(subscribe, () => state);

/* ---------- Janela, aberta de qualquer tela ---------- */

let view = null; // { groupId, charId? }
export function openGroupCheck(next) {
  view = next;
  listeners.forEach((fn) => fn());
}
export const useCheckView = () => useSyncExternalStore(subscribe, () => view);
