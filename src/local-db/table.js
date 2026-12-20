// Mesa do grupo fora do combate: relógios e o que o mestre mostra aos jogadores.
// As consultas periódicas trazem só a versão de cada mesa; o conteúdo é buscado
// de novo quando ela muda. O mestre recebe tudo; os jogadores, o que foi liberado.

import { useEffect, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/table`;
const EMPTY = { v: "", clocks: [], handouts: [] };
let state = {}; // groupId -> { v, clocks, handouts }
const listeners = new Set();
const loading = new Map(); // groupId -> promessa
let atStart = null; // mesas que já tinham conteúdo quando o site abriu
const emit = () => listeners.forEach((fn) => fn());
const put = (gid, table) => {
  state = { ...state, [gid]: table };
  emit();
};

function load(gid) {
  if (!CLOUD || loading.has(gid)) return;
  loading.set(
    gid,
    api("GET", path(gid), undefined, { timeoutMs: 20000 })
      .then((r) => put(gid, r.table))
      .catch(() => {})
      .finally(() => loading.delete(gid))
  );
}

/** Versões vindas das consultas periódicas: [{ groupId, v }]. Só as mesas com conteúdo. */
export function noteTables(list) {
  if (!CLOUD || !Array.isArray(list)) return;
  atStart ||= new Set(list.map((t) => t.groupId));
  list.forEach((t) => state[t.groupId]?.v !== t.v && load(t.groupId));
  // Sumiu da lista: saiu do grupo, ou a API reiniciou com a mesa vazia.
  const gone = Object.keys(state).filter((gid) => (state[gid].clocks.length || state[gid].handouts.length) && !list.some((t) => t.groupId === gid));
  if (gone.length) {
    state = { ...state, ...Object.fromEntries(gone.map((gid) => [gid, EMPTY])) };
    emit();
  }
}

// Alterações do mestre. Se der erro, a tela volta ao que está na API.
const send = async (gid, method, sub, body) => {
  try {
    const r = await api(method, path(gid) + sub, body);
    put(gid, r.table);
    return r.table;
  } catch (e) {
    load(gid);
    throw e;
  }
};
export const addClock = (gid, clock) => send(gid, "POST", "/clocks", clock);
export const removeClock = (gid, id) => send(gid, "DELETE", `/clocks/${id}`);
export function setClock(gid, id, fields) {
  const t = state[gid];
  // Responde ao toque na hora; a resposta da API confirma.
  if (t) put(gid, { ...t, clocks: t.clocks.map((c) => (c.id === id ? { ...c, ...fields } : c)) });
  return send(gid, "PATCH", `/clocks/${id}`, fields);
}
/** { title, text, image, show } */
export const addHandout = (gid, handout) => send(gid, "POST", "/handouts", handout);
/** { title?, text?, show? }: show true mostra à mesa (de novo), false recolhe. */
export const setHandout = (gid, id, fields) => send(gid, "PATCH", `/handouts/${id}`, fields);
export const removeHandout = (gid, id) => send(gid, "DELETE", `/handouts/${id}`);

/** A mesa já tinha algo quando o site abriu? Se não, o que aparecer é novidade. */
export const tableWasThere = (gid) => atStart?.has(gid) ?? true;

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
/** { groupId: { v, clocks, handouts } } das mesas já carregadas. */
export const useTables = () => useSyncExternalStore(subscribe, () => state);
export function useTable(gid) {
  const all = useTables();
  useEffect(() => {
    if (gid && !state[gid]) load(gid);
  }, [gid]);
  return all[gid] || EMPTY;
}
export const tableHasContent = (t) => !!t && (t.clocks.length > 0 || t.handouts.length > 0);
