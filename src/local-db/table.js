// Mesa do grupo fora do combate: relógios, itens mostrados, loja, próxima sessão e testes pedidos.
// As consultas periódicas trazem só a versão de cada mesa; o conteúdo é buscado
// de novo quando ela muda. O mestre recebe tudo; os jogadores, o que foi liberado.

import { useEffect, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";
import { usePlayerView } from "./playerView";
import { blockInSimulation } from "./simulation";

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/table`;
const EMPTY = { v: "", clocks: [], handouts: [], shops: [], next: null, call: null, chest: null, wiki: [], maps: [], poll: null, xcard: null, safety: { reveal: false, items: [] }, rolls: [] };
let state = {}; // groupId -> { v, clocks, handouts, shops, next, call }
let timer = null; // com um teste pedido em aberto, o andamento é conferido a cada 4 s
const listeners = new Set();
const loading = new Map(); // groupId -> promessa
let atStart = null; // mesas que já tinham conteúdo quando o site abriu
const emit = () => listeners.forEach((fn) => fn());
const put = (gid, table) => {
  state = { ...state, [gid]: { ...EMPTY, ...table } };
  const busy = Object.values(state).some((t) => t.call && t.call.targets.some((c) => !t.call.rolls[c.id]));
  if (busy && !timer) timer = setInterval(() => document.visibilityState === "visible" && Object.keys(state).forEach((g) => state[g].call && load(g)), 4000);
  if (!busy && timer) {
    clearInterval(timer);
    timer = null;
  }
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
  const gone = Object.keys(state).filter((gid) => state[gid].v && !list.some((t) => t.groupId === gid));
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
    return r;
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

/* ---------- Loja ---------- */
/** { name } */
export const addShop = (gid, fields) => send(gid, "POST", "/shops", fields);
/** { name?, open? } */
export const setShop = (gid, id, fields) => send(gid, "PATCH", `/shops/${id}`, fields);
export const removeShop = (gid, id) => send(gid, "DELETE", `/shops/${id}`);
/** { shopId, kind, item, name, price, stock } (stock null = sem limite) */
export const addGood = (gid, good) => send(gid, "POST", "/goods", good);
export const setGood = (gid, id, fields) => send(gid, "PATCH", `/goods/${id}`, fields);
export const removeGood = (gid, id) => send(gid, "DELETE", `/goods/${id}`);
/** Baixa o estoque e devolve { kind, item, qty, total } para pôr na ficha. */
export const buyGood = (gid, body) => {
  blockInSimulation();
  return send(gid, "POST", "/buy", body).then((r) => r.sold);
};

/* ---------- Baú do grupo (função que o mestre liga) ---------- */
/** Busca a mesa de novo (o mestre ligou o baú: a versão da mesa não muda com isso). */
export const reloadTable = (gid) => load(gid);
/** { charId, who, kind, item, qty }: quem é o mestre pode mandar sem charId. */
export const chestDeposit = (gid, body) => {
  blockInSimulation();
  return send(gid, "POST", "/chest/deposit", body);
};
/** { charId, who, id, qty } → { kind, item, qty } para pôr na ficha. */
export const chestTake = (gid, body) => {
  blockInSimulation();
  return send(gid, "POST", "/chest/take", body).then((r) => r.taken);
};
/** { charId, who, delta }: positivo guarda, negativo pega. */
export const chestZenit = (gid, body) => {
  blockInSimulation();
  return send(gid, "POST", "/chest/zenit", body);
};
export const chestDiscard = (gid, id) => send(gid, "DELETE", `/chest/${id}`);

/* ---------- Wiki e mapas (o mestre escreve) ---------- */
/** { title, kind, text, revealed, image } → id da página. */
export const addPage = (gid, page) => send(gid, "POST", "/wiki", page).then((r) => r.id);
/** image: nova (data URL), null tira, ausente não mexe. */
export const setPage = (gid, id, fields) => send(gid, "PATCH", `/wiki/${id}`, fields);
export const removePage = (gid, id) => send(gid, "DELETE", `/wiki/${id}`);
/** { name, image, revealed } → id do mapa. */
export const addMap = (gid, map) => send(gid, "POST", "/maps", map).then((r) => r.id);
/** { name?, revealed?, party?, markers? } (markers: a lista inteira) */
export function setMap(gid, id, fields) {
  const t = state[gid];
  // Arrastar um marcador responde na hora; a resposta da API confirma.
  if (t) put(gid, { ...t, maps: t.maps.map((m) => (m.id === id ? { ...m, ...fields } : m)) });
  return send(gid, "PATCH", `/maps/${id}`, fields);
}
export const removeMap = (gid, id) => send(gid, "DELETE", `/maps/${id}`);

/* ---------- Próxima sessão ---------- */
/** { at, note } ou { at: null } para desmarcar. */
export const setNextSession = (gid, body) => send(gid, "PUT", "/next", body);
/** "yes" | "maybe" | "no" */
export const answerSession = (gid, answer) => send(gid, "POST", "/rsvp", { answer });

/* ---------- Pedir teste ---------- */
/** { attrs: ["DES", "AST"], dl, showDl, text, charIds } */
export const startCall = (gid, body) => send(gid, "POST", "/call", body);
export const rollCall = (gid, body) => send(gid, "POST", "/roll", body);
export const closeCall = (gid) => send(gid, "DELETE", "/call");

/* ---------- Enquete ---------- */
/** { question, options: [..], anonymous } */
export const startPoll = (gid, body) => send(gid, "POST", "/poll", body);
export const votePoll = (gid, id, option) => send(gid, "POST", "/vote", { id, option });
export const closePoll = (gid) => send(gid, "POST", "/poll/close");
export const removePoll = (gid) => send(gid, "DELETE", "/poll");

/* ---------- Segurança: carta X, linhas e véus ---------- */
export const tapXCard = (gid) => send(gid, "POST", "/xcard");
export const clearXCard = (gid) => send(gid, "DELETE", "/xcard");
/** { kind: "line" | "veil", text } */
export const addSafety = (gid, body) => send(gid, "POST", "/safety", body);
export const removeSafety = (gid, id) => send(gid, "DELETE", `/safety/${encodeURIComponent(id)}`);
export const setSafetyReveal = (gid, reveal) => send(gid, "PATCH", "/safety", { reveal });

/* ---------- Rolagens da mesa ---------- */
/** Anota a rolagem de uma ficha em cada mesa em que ela está. Nunca atrapalha a rolagem. */
export function postTableRoll(character, roll) {
  if (!CLOUD || !character?.id || !roll) return;
  const ids = Array.isArray(character.groups) ? character.groups : [];
  const dice = Array.isArray(roll.dice) ? roll.dice.map((d) => `${d.attr ? `${d.attr} ` : ""}${d.value}${d.size ? `/d${d.size}` : ""}`).join(" + ") : "";
  const body = { charId: character.id, who: String(character.name || "Personagem").slice(0, 40), title: String(roll.title || "Rolagem").slice(0, 80), total: Number(roll.total) || 0, dice: dice.slice(0, 80), crit: !!roll.critSuccess, fumble: !!roll.critFail };
  ids.slice(0, 6).forEach((gid) => api("POST", `${path(gid)}/rolls`, body).catch(() => {}));
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
/** { groupId: { v, clocks, handouts } } das mesas já carregadas. */
export const useTables = () => useSyncExternalStore(subscribe, () => state);
export function useTable(gid) {
  const all = useTables();
  const view = usePlayerView();
  useEffect(() => {
    if (gid && !state[gid]) load(gid);
  }, [gid]);
  // Sem grupo (`gid` vazio) e sem "ver como jogador": `view` é nulo.
  return view && view.groupId === gid ? view.table : all[gid] || EMPTY;
}
/** Lojas que os jogadores podem usar (abertas e com algo à venda). */
export const openShops = (t) => (t?.shops || []).filter((s) => s.open && s.items.length > 0);
/** Testes, relógios ou itens mostrados: o que a aba Mesa traz. As lojas têm aba própria. */
export const tableHasPanel = (t) => !!t && (t.clocks.length > 0 || t.handouts.length > 0 || !!t.call || !!t.poll || !!t.xcard);
/** Tem algo para abrir na Mesa (a data da próxima sessão fica na página do grupo). */
export const tableHasContent = (t) => tableHasPanel(t) || openShops(t).length > 0;
