import { useSyncExternalStore } from "react";

/**
 * Layout da tela de combate do mestre (combatSimulator.jsx), em linhas: cada linha
 * tem um ou mais blocos lado a lado (colunas). O mestre muda em "Organizar"
 * (ArrangeRows.jsx): arrasta os próprios blocos para o lado de outro ou para uma
 * linha nova, esconde e volta a mostrar blocos. Fica em "aniq.combatLayout" e vai para a conta (prefsSync).
 *
 * Formato: { v: 2, rows: [["initiative"], ["selector", "order", "detail"]], hidden: ["superiority"],
 *   sizes: { order: 6.4, detail: 3.2 }, heights: { "detail+order+selector": 720 } }.
 * `sizes`: largura relativa dos blocos que dividem uma linha (arrastando a borda no Organizar);
 * `heights`: altura de uma linha em px, pela chave dos blocos dela em ordem alfabética.
 * O formato antigo ({ top: [...], main: [...] }) vira linhas na leitura.
 */
export const COMBAT_BLOCKS = [
  ["initiative", "Iniciativa e turnos", "Aparece com algum NPC no combate."],
  ["superiority", "Superioridade", "Aparece com a regra opcional de superioridade ligada."],
  ["inbox", "Pedidos dos jogadores", "Aparece com o combate aberto para a mesa."],
  ["zones", "Zonas do combate", ""],
  ["selector", "Seus NPCs", "Só no computador; no celular fica num botão."],
  ["order", "Ordem do combate", ""],
  ["detail", "Ficha do NPC", "Mostra o NPC que você abrir."],
];
export const BLOCK_LABEL = Object.fromEntries(COMBAT_BLOCKS.map(([id, label]) => [id, label]));
export const BLOCK_HINT = Object.fromEntries(COMBAT_BLOCKS.map(([id, , hint]) => [id, hint]));
/** Blocos altos: a linha que tem um deles ocupa a altura da tela. */
export const TALL = ["selector", "order", "detail"];
/** Sem a ordem do combate não há combate: ela não pode ser escondida. */
export const REQUIRED = ["order"];
export const MAX_PER_ROW = 4;
const ALL = COMBAT_BLOCKS.map((b) => b[0]);
const DEFAULT_ROWS = [["initiative"], ["superiority"], ["inbox"], ["zones"], ["selector", "order", "detail"]];

const KEY = "aniq.combatLayout";
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
};

/** Layout conferido: todo bloco aparece uma vez, numa linha ou entre os escondidos. */
export function normalize(s) {
  let rows;
  let hidden = [];
  if (Array.isArray(s?.rows)) {
    rows = s.rows.filter(Array.isArray).map((r) => r.filter((id) => ALL.includes(id)));
    hidden = Array.isArray(s.hidden) ? s.hidden.filter((id) => ALL.includes(id) && !REQUIRED.includes(id)) : [];
  } else if (s && (Array.isArray(s.top) || Array.isArray(s.main))) {
    // Formato antigo: os blocos de cima, um por linha, e depois as colunas.
    const pick = (list, from) => [...(Array.isArray(list) ? list.filter((id) => from.includes(id)) : []), ...from.filter((id) => !(list || []).includes(id))];
    rows = [...pick(s.top, ["initiative", "superiority", "inbox", "zones"]).map((id) => [id]), pick(s.main, TALL)];
  } else rows = DEFAULT_ROWS.map((r) => [...r]);
  const seen = new Set();
  rows = rows
    .map((r) => r.filter((id) => !seen.has(id) && !hidden.includes(id) && seen.add(id)).slice(0, MAX_PER_ROW))
    .filter((r) => r.length);
  hidden = hidden.filter((id) => !seen.has(id));
  // Bloco novo (de uma versão mais nova do site) ou perdido: volta numa linha própria.
  ALL.filter((id) => !seen.has(id) && !hidden.includes(id)).forEach((id) => rows.push([id]));
  return { rows, hidden, sizes: cleanSizes(s?.sizes), heights: cleanHeights(s?.heights) };
}
const cleanSizes = (v) => Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {}).filter(([id, n]) => ALL.includes(id) && Number.isFinite(n) && n > 0).map(([id, n]) => [id, Math.min(100, Math.max(0.5, n))]));
const cleanHeights = (v) => Object.fromEntries(Object.entries(v && typeof v === "object" ? v : {}).filter(([k, n]) => /^[a-z+]{3,80}$/.test(k) && Number.isFinite(n)).slice(0, 20).map(([k, n]) => [k, Math.round(Math.min(2400, Math.max(160, n)))]));
/** Chave da altura de uma linha: os blocos dela, em ordem alfabética. */
export const rowKey = (row) => [...row].sort().join("+");

let state = read();
let cached = { src: null, value: null };
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const snapshot = () => {
  if (cached.src !== state) cached = { src: state, value: { ...normalize(state), custom: Object.keys(state).length > 0 } };
  return cached.value;
};
const save = (next) => {
  state = next;
  try {
    if (Object.keys(next).length) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* só nesta página */
  }
  listeners.forEach((fn) => fn());
};

/** { rows, hidden, custom } */
export const useCombatLayout = () => useSyncExternalStore(subscribe, snapshot);
export function setCombatLayout({ rows, hidden, sizes, heights }) {
  const cur = normalize(state);
  save({ v: 2, ...normalize({ rows, hidden, sizes: sizes ?? cur.sizes, heights: heights ?? cur.heights }) });
}
export const resetCombatLayout = () => save({});
// O sincronizador da conta troca o valor guardado: lê de novo.
if (typeof window !== "undefined") window.addEventListener("storage", (e) => e.key === KEY && ((state = read()), listeners.forEach((fn) => fn())));
