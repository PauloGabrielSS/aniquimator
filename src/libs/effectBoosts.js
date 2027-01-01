// Lê, no texto de um efeito ativo (feitiço, poção, habilidade), quanto ele aumenta
// os atributos e as Defesas. Nada é gravado: a ficha recalcula enquanto o efeito durar.
// "Escolha um atributo": a escolha vai no título, "Despertar (Vigor)", como o tipo da
// Mortalha Elemental; sem ela, a pessoa escolhe no próprio efeito (`passiveChoice`).

export const ATTR_LABEL = { DES: "Destreza", AST: "Astúcia", VIG: "Vigor", VON: "Vontade" };
const KEYS = Object.keys(ATTR_LABEL);
const NAMES = { DES: /\bdestreza\b|\bDES\b/i, AST: /\bast[úu]cia\b|\bAST\b/i, VIG: /\bvigor\b|\bVIG\b/i, VON: /(?<!à )\bvontade\b|\bVON\b/i };
const NUMBER = { um: 1, dois: 2, três: 3, tres: 3 };
const LARGER = /(?:tamanhos?|passos?)(?: d[eo] dado)? maior|dado de um tamanho maior/i;
const STEPS = /(?:aument|sob|ganh|receb)\w*(?:-\w+)?[^.]*?\b(?:em )?(um|dois|tr[êe]s|\d)\s+(?:passos?|tamanhos?)\b|\+\s*(\d)\s*(?:passos?|tamanhos?)\b/i;

const clean = (text) => String(text || "").replace(/\*\*|[【】]/g, "").replace(/\s+/g, " ").trim();
const sentences = (text) => text.split(/(?<=[.!?])\s+/);
const named = (text) => KEYS.filter((k) => NAMES[k].test(text));
const titleAttr = (title) => KEYS.find((k) => String(title || "").endsWith(`(${ATTR_LABEL[k]})`));
/** NH do poder, no título: "Encorajar (NH 3)". */
const titleLevel = (title) => Number(/\(N[HP] (\d+)/.exec(String(title || ""))?.[1]) || 0;

/** Passos de atributo: { attrs, steps } ou { choose, steps }, ou null. */
function readAttrs(text) {
  const all = clean(text);
  const line = sentences(all).find((s) => (LARGER.test(s) || STEPS.test(s)) && (named(s).length || /atributo/i.test(s)));
  if (!line || /companheiro/i.test(line)) return null;
  const m = STEPS.exec(line);
  const n = m?.[1] || m?.[2];
  const steps = LARGER.test(line) ? 1 : NUMBER[n] || Number(n) || 1;
  if (/todos os (?:seus )?atributos/i.test(line)) return { attrs: KEYS, steps };
  const picks = /atributo escolhido|escolh\w*[^.]{0,30}(?:atributo|destreza|ast[úu]cia|vigor|vontade)|à (?:sua )?escolha/i.test(all);
  const here = named(line);
  const list = here.length ? here : named(all);
  if (list.length === 1) return { attrs: list, steps };
  if (picks || !list.length) return { choose: list.length ? list : KEYS, steps };
  return { attrs: list, steps };
}

/** Defesas: [{ key: "def"|"mdef", add?, floor?, when? }]. `when`: só vale em parte dos casos, então não soma sozinha. */
function readDefenses(text, title) {
  const out = [];
  for (const s of sentences(clean(text).replace(/\([^()]*\)/g, ""))) {
    if (!/defesa/i.test(s)) continue;
    const keys = [/defesas\b|defesa(?! m[áa]gica)/i.test(s) && "def", /defesas\b|defesa m[áa]gica/i.test(s) && "mdef"].filter(Boolean);
    const floor = /\b(?:trat|consider|cont)\w*/i.test(s) && /igua(?:l|is) a (\d+)\b(?!\s*[+×x*])/i.exec(s);
    const plus = /(N[HP]\s*)?\+\s*(\d+)\s*(?:de |d[oa]s? |em |n[ao]s? |para |b[ôo]nus |su[ao]s? |a )*defesa/i.exec(s);
    const after = /defesas?(?: m[áa]gica)?\s*\+\s*(\d+)/i.exec(s) || /aument\w*[^.]{0,40}defesa[^.]{0,30}? em \+?(\d+)/i.exec(s);
    const add = plus ? Number(plus[2]) + (plus[1] ? titleLevel(title) : 0) : after ? Number(after[1]) : 0;
    const when = /\bcontra (?!quaisquer|qualquer|todos)([^.,;]+)/i.exec(s)?.[0].trim();
    if (floor) keys.forEach((key) => out.push({ key, floor: Number(floor[1]), when }));
    else if (add) keys.forEach((key) => out.push({ key, add, when }));
  }
  return out;
}

const cache = new Map();
/** O que o efeito aumenta: { attrs, choose, steps, defs } ou null. */
export function effectBoosts(effect) {
  const id = `${effect?.title}\n${effect?.text}`;
  if (!cache.has(id)) {
    if (cache.size > 300) cache.clear();
    const a = readAttrs(effect?.text);
    const defs = readDefenses(effect?.text, effect?.title);
    const fixed = a?.choose && titleAttr(effect?.title);
    cache.set(id, a || defs.length ? { steps: 0, defs, ...a, ...(fixed && { attrs: [fixed], choose: null }) } : null);
  }
  return cache.get(id);
}

export const boostId = (effect) => `fx:${effect.title}`;
export const withAttr = (title, key) => `${title} (${ATTR_LABEL[key]})`;
/** Atributos que o efeito aumenta agora, já com a escolha feita na ficha. */
export const boostAttrs = (b, effect, player) => b.attrs || [player?.passiveChoice?.[boostId(effect)]].filter((k) => b.choose?.includes(k));

const DEF_LABEL = { def: "Defesa", mdef: "Def. Mágica" };
export const defText = (d) => `${DEF_LABEL[d.key]} ${d.floor ? `no mínimo ${d.floor}` : `+${d.add}`}${d.when ? ` ${d.when}` : ""}`;
/** "Vigor +1 passo · Defesa +2", ou "" se o efeito não aumenta nada. */
export function boostSummary(effect, player) {
  const b = effectBoosts(effect);
  if (!b) return "";
  const attrs = boostAttrs(b, effect, player);
  return [
    attrs.length && `${attrs.length === 4 ? "Todos os atributos" : attrs.map((k) => ATTR_LABEL[k]).join(" e ")} +${b.steps} ${b.steps > 1 ? "passos" : "passo"}`,
    b.choose && !attrs.length && "Escolha o atributo",
    ...b.defs.map(defText),
  ].filter(Boolean).join(" · ");
}
