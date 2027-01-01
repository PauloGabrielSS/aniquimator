// Desfazer e refazer de uma lista de itens com posição (tokens de uma cena, marcadores de um local).
// Cada passo guarda só os itens que mudaram: [{ id, from, to }], com null em `from` (entrou) ou `to` (saiu).
// Assim, desfazer não apaga o que outra pessoa moveu depois nem mexe no resto da lista.

export const MAX_STEPS = 40;
export const emptyHistory = { past: [], future: [] };

const text = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
/** O mesmo item? O servidor arredonda posições e apara textos, e vazio, null e false se equivalem. */
export function sameItem(a, b) {
  if (!a || !b) return !a && !b;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => {
    const [x, y] = [a[k], b[k]];
    return typeof x === "number" && typeof y === "number" ? Math.abs(x - y) < 1e-3 : text(x || "") === text(y || "");
  });
}

/** O que mudou de uma lista para a outra. `key`: o campo que identifica o item. */
export function diffList(before = [], after = [], key = "id") {
  const find = (list, id) => list.find((x) => x[key] === id) || null;
  return [...new Set([...before, ...after].map((x) => x[key]))]
    .map((id) => ({ id, from: find(before, id), to: find(after, id) }))
    .filter((c) => !sameItem(c.from, c.to));
}

/** Aplica o passo para trás ou para a frente, só nos itens que ainda estão como ele os deixou. null: nada a fazer. */
export function applyStep(list = [], changes, back, key = "id") {
  const now = (id) => list.find((x) => x[key] === id) || null;
  const good = changes.filter((c) => sameItem(now(c.id), back ? c.to : c.from));
  if (!good.length) return null;
  const goal = new Map(good.map((c) => [c.id, back ? c.from : c.to]));
  const next = list.map((x) => (goal.has(x[key]) ? goal.get(x[key]) : x)).filter(Boolean);
  for (const [id, item] of goal) if (item && !now(id)) next.push(item);
  return next;
}

/** Guarda um passo novo; o que dava para refazer se perde. */
export const pushStep = (h, entry) => ({ past: [...h.past, entry].slice(-MAX_STEPS), future: [] });

/**
 * Anda um passo. `apply(entrada)` devolve o resultado, ou null se aquele passo não vale mais (o item mudou por
 * outro caminho): ele é descartado e vale o anterior. Devolve { history, entry, result }.
 */
export function walk(h, back, apply) {
  const from = [...(back ? h.past : h.future)];
  const to = back ? h.future : h.past;
  while (from.length) {
    const entry = from.pop();
    const result = apply(entry);
    if (result != null) return { history: back ? { past: from, future: [...to, entry] } : { past: [...to, entry], future: from }, entry, result };
  }
  return { history: back ? { past: [], future: to } : { past: to, future: [] }, entry: null, result: null };
}

/** Tecla de desfazer ("undo"), refazer ("redo") ou null. Dentro de campos de texto vale a do navegador. */
export function historyKey(e) {
  if (!(e.ctrlKey || e.metaKey) || e.altKey || e.target?.closest?.("input, textarea, [contenteditable]")) return null;
  const k = e.key.toLowerCase();
  if (k === "y" || (k === "z" && e.shiftKey)) return "redo";
  return k === "z" ? "undo" : null;
}
