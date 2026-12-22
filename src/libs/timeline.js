// Linha do tempo do personagem: níveis, classes novas, laços e itens marcantes.
// O site compara um resumo da ficha (`timelineSeen`) com a ficha atual e anota o
// que surgiu; a primeira vez, monta o passado com as versões do histórico.

export const TIMELINE_MAX = 200;
const LISTS = ["weapons", "customWeapons", "armor", "shields", "accessories"];

const names = (list) => [...new Set((list || []).map((x) => String(x || "").trim()).filter(Boolean))];

/** Item marcante: equipamento raro ou arma personalizada (que é única). */
export function notableItems(p) {
  return names(LISTS.flatMap((k) => (p?.[k] || []).filter((x) => k === "customWeapons" || x?.rare).map((x) => x?.name)));
}

/** O que a linha do tempo acompanha, num formato pequeno para guardar na ficha. */
export function summarize(p) {
  return {
    lvl: Number(p?.lvl) || 0,
    classes: names((p?.classes || []).map((c) => c?.name)),
    bonds: names((p?.info?.bonds || []).map((b) => b?.name)),
    items: notableItems(p),
  };
}

export const summaryKey = (s) => JSON.stringify(s || null);

let n = 0;
const id = () => `t${Date.now().toString(36)}${(n++).toString(36)}`;

/** Marcos entre dois resumos (o anterior pode faltar: aí não há o que comparar). */
export function milestones(before, after, at) {
  if (!before || !after) return [];
  const out = [];
  const add = (kind, text) => out.push({ id: id(), at, kind, text, auto: true });
  if (after.lvl > before.lvl) add("level", `Chegou ao nível ${after.lvl}`);
  after.classes.filter((c) => !before.classes.includes(c)).forEach((c) => add("class", `Nova classe: ${c}`));
  after.bonds.filter((b) => !before.bonds.includes(b)).forEach((b) => add("bond", `Novo laço: ${b}`));
  after.items.filter((x) => !before.items.includes(x)).forEach((x) => add("item", `Item marcante: ${x}`));
  return out;
}

/**
 * Monta o passado com as versões do histórico (mais antigas primeiro) e a ficha
 * atual. Devolve { events, seen }.
 */
export function backfill(versions, current, now = Date.now()) {
  const list = [...versions].sort((a, b) => a.at - b.at);
  const events = [];
  let prev = null;
  for (const v of list) {
    const s = summarize(v.data);
    events.push(...milestones(prev, s, v.at));
    prev = s;
  }
  const seen = summarize(current);
  events.push(...milestones(prev, seen, now));
  if (list.length) events.unshift({ id: id(), at: list[0].at, kind: "start", text: "Primeiro registro no histórico da ficha", auto: true });
  return { events, seen };
}

/** Junta, ordena por data e corta o excesso (some o mais antigo). */
export const mergeTimeline = (have, add) => [...(have || []), ...add].sort((a, b) => a.at - b.at).slice(-TIMELINE_MAX);

export const KIND_LABEL = { start: "Início", level: "Nível", class: "Classe", bond: "Laço", item: "Item", manual: "Marco" };
