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
 * `collapsed`: painéis recolhidos (só o título; numa linha com outros, viram uma faixa vertical).
 * `orient`: { [painel]: "v" | "h" } para os painéis que mudam de direção (ORIENTABLE).
 * O formato antigo ({ top: [...], main: [...] }) vira linhas na leitura.
 */
export const COMBAT_BLOCKS = [
  ["initiative", "Rodada e turnos", "Aparece com algum NPC no combate."],
  ["turn", "Turno atual", "Quem está agindo em destaque: ações, alvos, pedidos e quem age depois."],
  ["preview", "Tela dos jogadores", "O que a mesa vê: aparece com o combate aberto para a mesa."],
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
export const TALL = ["selector", "order", "detail", "turn"];
/** Painéis novos: num layout já salvo, começam escondidos (a pessoa traz em Organizar ou num modelo). */
const NEW_BLOCKS = ["preview", "turn"];
/** Sem a ordem do combate não há combate: ela não pode ser escondida. */
export const REQUIRED = ["order"];
export const MAX_PER_ROW = 4;
/** Painéis que podem ficar na vertical ou na horizontal (e o padrão de cada um). */
export const ORIENTABLE = { initiative: "h", preview: "v", order: "auto" };
/** Modelos prontos no Organizar. */
export const PRESETS = [
  { id: "turn", label: "Foco no turno", hint: "Rodada numa coluna à esquerda, o turno atual no centro e a ordem à direita.", rows: [["superiority"], ["inbox"], ["initiative", "turn", "order"], ["selector", "detail", "zones"]], hidden: ["preview"], orient: { initiative: "v", order: "v" }, sizes: { initiative: 2.6, turn: 6.4, order: 3.4, selector: 3, detail: 4, zones: 5 } },
  { id: "classic", label: "Clássico", hint: "Rodada em cima; NPCs, ordem e ficha lado a lado.", rows: [["initiative"], ["superiority"], ["inbox"], ["zones"], ["selector", "order", "detail"]], hidden: ["preview", "turn"], orient: { initiative: "h" } },
  { id: "table", label: "Mesa ao vivo", hint: "Rodada e pedidos lado a lado, a tela dos jogadores ao lado da ordem.", rows: [["initiative", "inbox"], ["superiority"], ["order", "detail", "preview"], ["zones"]], hidden: ["selector", "turn"], orient: { initiative: "h", preview: "v" } },
  { id: "focus", label: "Foco na ficha", hint: "Ordem em uma coluna e a ficha do NPC larga.", rows: [["initiative"], ["superiority"], ["inbox"], ["order", "detail"], ["zones"]], hidden: ["selector", "preview", "turn"], orient: { initiative: "h", order: "v" }, sizes: { order: 4, detail: 6 } },
  { id: "wide", label: "Tela larga", hint: "Tudo em colunas: rodada na vertical à esquerda.", rows: [["superiority"], ["inbox"], ["initiative", "order", "detail"], ["zones", "preview"]], hidden: ["selector", "turn"], orient: { initiative: "v", order: "auto" }, sizes: { initiative: 2.6, order: 6, detail: 4 } },
];
const ALL = COMBAT_BLOCKS.map((b) => b[0]);
const DEFAULT_ROWS = PRESETS[1].rows; // Clássico (o primeiro da lista é o Foco no turno)
const DEFAULT_HIDDEN = PRESETS[1].hidden;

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
  } else {
    rows = DEFAULT_ROWS.map((r) => [...r]);
    hidden = [...DEFAULT_HIDDEN];
  }
  const seen = new Set();
  rows = rows
    .map((r) => r.filter((id) => !seen.has(id) && !hidden.includes(id) && seen.add(id)).slice(0, MAX_PER_ROW))
    .filter((r) => r.length);
  hidden = hidden.filter((id) => !seen.has(id));
  // Bloco novo (de uma versão mais nova do site) ou perdido: volta numa linha própria.
  ALL.filter((id) => !seen.has(id) && !hidden.includes(id)).forEach((id) => rows.push([id]));
  // Painel novo de uma versão mais nova num layout já salvo: a "Tela dos jogadores" começa escondida.
  for (const id of NEW_BLOCKS)
    if (Array.isArray(s?.rows) && !s.rows.flat().includes(id) && !(s.hidden || []).includes(id) && !s.knows?.includes(id)) {
      rows = rows.map((r) => r.filter((x) => x !== id)).filter((r) => r.length);
      if (!hidden.includes(id)) hidden = [...hidden, id];
    }
  const collapsed = Array.isArray(s?.collapsed) ? s.collapsed.filter((id) => ALL.includes(id)) : [];
  const orient = Object.fromEntries(Object.entries(s?.orient && typeof s.orient === "object" ? s.orient : {}).filter(([id, o]) => id in ORIENTABLE && ["v", "h", "auto"].includes(o)));
  return { rows, hidden, sizes: cleanSizes(s?.sizes), heights: cleanHeights(s?.heights), collapsed, orient };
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
export function setCombatLayout({ rows, hidden, sizes, heights, collapsed, orient }) {
  const cur = normalize(state);
  const cur2 = { rows: rows ?? cur.rows, hidden: hidden ?? cur.hidden };
  save({ v: 2, knows: NEW_BLOCKS, ...normalize({ ...cur2, sizes: sizes ?? cur.sizes, heights: heights ?? cur.heights, collapsed: collapsed ?? cur.collapsed, orient: orient ?? cur.orient }) });
}
/** Recolhe ou abre um painel. */
export function toggleCollapsed(id) {
  const cur = normalize(state);
  setCombatLayout({ collapsed: cur.collapsed.includes(id) ? cur.collapsed.filter((x) => x !== id) : [...cur.collapsed, id] });
}
/** Vertical ou horizontal (ou "auto", que decide pela largura). */
export function setOrient(id, o) {
  setCombatLayout({ orient: { ...normalize(state).orient, [id]: o } });
}
export const orientOf = (layout, id) => layout.orient?.[id] || ORIENTABLE[id];
/** Aplica um modelo pronto (guarda as alturas, que dependem da tela). */
export function applyPreset(id) {
  const p = PRESETS.find((x) => x.id === id);
  if (!p) return;
  setCombatLayout({ rows: p.rows.map((r) => [...r]), hidden: [...p.hidden], sizes: p.sizes || {}, orient: { ...p.orient }, collapsed: [] });
}
export const resetCombatLayout = () => save({});
// O sincronizador da conta troca o valor guardado: lê de novo.
if (typeof window !== "undefined") window.addEventListener("storage", (e) => e.key === KEY && ((state = read()), listeners.forEach((fn) => fn())));
