// Contas escritas no texto de habilidades e feitiços ("【NH + 1】", "(NP × 10)", "metade do seu nível"), já com os
// números da ficha. O que depende da cena (dado rolado, condições do alvo) fica escrito, e o resto é trocado.

const NH = "(?:NH|NP|SL)";
const fold = (s) => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const num = (v, half) => (half ? Math.floor(v / 2) : v);

/** Soma, multiplicação e parênteses; nulo se sobrar qualquer palavra. */
export function compute(expr) {
  let s = String(expr).replace(/\s/g, "");
  if (!/\d/.test(s) || !/^[\d+×()]+$/.test(s)) return null;
  const flat = (x) => (/^\d+([+×]\d+)*$/.test(x) ? x.split("+").reduce((sum, part) => sum + part.split("×").reduce((a, b) => a * Number(b), 1), 0) : NaN);
  while (/\(/.test(s)) {
    const next = s.replace(/\(([^()]*)\)/g, (_, x) => String(flat(x)));
    if (next === s || /NaN/.test(next)) return null;
    s = next;
  }
  const n = flat(s);
  return Number.isNaN(n) ? null : n;
}

/**
 * `m`: { nh, level, skills: { nome sem acento: nível }, dice: { destreza, astucia, vigor, vontade }, bonds, strongest }.
 * Devolve { text, value } (value nulo se algo ainda depende da cena) ou nulo se nada no texto é da ficha.
 */
export function solve(expr, m) {
  if (!m) return null;
  const raw = String(expr).replace(/\*/g, "").replace(/\s+/g, " ").trim();
  const put = (v, whole) => (v == null || !Number.isFinite(Number(v)) ? whole : String(v));
  const base = raw.replace(/,?\s*multiplicad[oa] (?:por|pel[oa]) /gi, " × ");
  let s = base
    .replace(/(metade d[oe] )?(?:o )?(?:seu )?N[íi]vel de (?:Habilidade|Per[íi]cia) em ([\p{Lu}][\p{L} ]*?)(?=\s*(?:[),+×.]|$))/gu, (w, half, name) => put(m.skills?.[fold(name)] && num(m.skills[fold(name)], half), w))
    .replace(new RegExp(`(?:o )?${NH}(?: do piloto)? em ([\\p{Lu}][\\p{L} ]*?)(?=\\s*(?:[),+×.]|$))`, "gu"), (w, name) => put(m.skills?.[fold(name)], w))
    .replace(/(metade d[oe] )?seu n[íi]vel(?! de)/gi, (w, half) => put(m.level && num(m.level, half), w))
    .replace(/(duas vezes )?o tamanho atual do seu dado de (\p{L}+)/giu, (w, twice, die) => put(m.dice?.[fold(die)] && m.dice[fold(die)] * (twice ? 2 : 1), w))
    .replace(/(?:o )?n[úu]mero de Laços que você possui/gi, (w) => put(m.bonds, w))
    .replace(/(?:a )?maior força entre seus Laços/gi, (w) => put(m.strongest, w))
    .replace(new RegExp(`\\b${NH}\\b`, "g"), (w) => put(m.nh || null, w));
  s = s.replace(/\s+/g, " ").trim();
  if (fold(s) === fold(base) || /\b(?:NH|NP|SL)\b/.test(s)) return null;
  const value = compute(s);
  // As partes só de números já saem somadas: "(5 × 2) + o número de…" vira "10 + o número de…".
  return { text: s.replace(/\(([\d\s+×]+)\)/g, (w, x) => compute(x) ?? w), value };
}

// Entre 【】; entre parênteses, só se for conta; ou NH solto, com a soma ou a multiplicação que vier junto.
const PIECES = new RegExp(`【[^】]+】|\\((?=[^()]*\\b${NH}\\b)[\\dd\\s+×A-Z]+\\)|(?<![\\p{L}\\d])${NH}(?![\\p{L}\\d])(?:\\s*[+×]\\s*\\d+)*`, "gu");

/** Divide o texto em pedaços: textos soltos e { raw, text, value } para as contas que a ficha sabe fazer. */
export function splitMath(text, m) {
  const out = [];
  let last = 0;
  for (const hit of String(text).matchAll(PIECES)) {
    const inner = hit[0].replace(/^[【(]|[】)]$/g, "");
    const r = solve(inner, m);
    if (!r || (r.value != null && inner.trim() === String(r.value))) continue;
    if (hit.index > last) out.push(text.slice(last, hit.index));
    out.push({ raw: inner.trim(), ...r });
    last = hit.index + hit[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

/** "【**NH** + 1】" → "【NH + 1】": o negrito no meio partiria a conta em pedaços. */
export const joinMath = (md) => String(md ?? "").replace(/【[^】]*】/g, (x) => x.replace(/\*/g, ""));

/** NH de um feitiço: o da habilidade da classe que ensina feitiços (nas Magisferas, Engenhocas). */
export function spellNh(spell, cls, skills, t = (x) => x) {
  if (spell?.isMagisphere) return skills?.engenhocas || null;
  const own = (cls?.skills || []).filter((s) => Number(s.currentLvl) > 0);
  const teach = own.filter((s) => /aprend\p{L}* [^.]{0,40}feitiço|learn [^.]{0,40}spell/iu.test(String(t(s.description || "")).replace(/\*/g, "")));
  return teach.length === 1 ? Number(teach[0].currentLvl) : null;
}
export { fold };
