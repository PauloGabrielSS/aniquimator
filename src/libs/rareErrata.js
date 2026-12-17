// Itens raros que o site já copiou para fichas com valores da edição
// brasileira e depois corrigiu pelo livro em inglês.
import rareItems, { toSheetItem } from "./rareItems";

const LISTS = ["weapons", "armor"];
const ACC = "accessories";
// Valores antigos: só troca o que ainda estiver exatamente assim.
const OLD = {
  "Cajado-raflésia": { damage: 6 },
  "Corta-átomo": { hands: 2, melee: false },
  "Quimiomosquete": { hands: 1 },
  "Pulso Firme": { prec: 1 },
  "Traje Elemental": { mdef: 1 },
  "Mão de Deus": { quality: "O dano desta arma ignora **Afinidades**." },
  "Ultimato": { quality: "Para ter você como alvo, um feitiço ofensivo custa **+5 PM**." },
  "Conector": { quality: "Ignore o custo em PM de **Sobreposição Tecnomágica**." },
  "Vulcão de Trovão": { quality: "Com a ação Poder, faça **até três ataques**, pelas regras de duas armas." },
  "Anel do Ovo": { quality: "Ao cair a 0 PV, você pode ficar com **1 PV**. Só de novo depois de descansar." },
};
const LABEL = { damage: "dano", hands: "mãos", melee: "alcance", prec: "precisão", mdef: "Defesa Mágica", quality: "efeito" };

function fix(item) {
  const old = OLD[item?.name];
  if (!old || !item.rare) return null;
  const book = rareItems.find((x) => x.name === item.name);
  if (!book) return null;
  if (!Object.entries(old).every(([k, v]) => item[k] === v)) return null;
  const fresh = toSheetItem(book);
  const next = { ...item, ...(item.base && fresh.base ? { base: fresh.base } : {}) };
  Object.keys(old).forEach((k) => (next[k] = fresh[k]));
  if ("melee" in old) next.ranged = fresh.ranged;
  return { next, what: Object.keys(old).map((k) => LABEL[k]).join(" e ") };
}

/** [{ name, what }] dos itens da ficha que o livro em inglês corrige. */
export const outdatedRares = (player) =>
  [...LISTS, ACC].flatMap((l) => (player?.[l] || []).map((it) => ({ it, r: fix(it) })).filter(({ r }) => r).map(({ it, r }) => ({ name: it.name, what: r.what })));

export function updateOldRares(p) {
  const out = { ...p };
  [...LISTS, ACC].forEach((l) => {
    if (p[l]?.some(fix)) out[l] = p[l].map((it) => fix(it)?.next || it);
  });
  return out;
}
