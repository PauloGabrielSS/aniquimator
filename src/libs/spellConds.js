// Condições que um feitiço ofensivo põe no alvo, lidas do texto. Só o que é certo: o que depende de
// oportunidade ou de outra condição fica para a mesa.
const CONDS = { slow: /\blent(?:o|a|id[ãa]o)\b/i, dazed: /\batordoad[oa]/i, weak: /\bfrac[oa]\b|\bfraqueza\b/i, shaken: /\babalad[oa]/i, enraged: /\b(?:enfurecid[oa]|furios[oa])/i, poisoned: /\benvenenad[oa]/i };
const clean = (text) => String(text || "").replace(/\*\*|[【】]/g, "").replace(/\s+/g, " ");
const named = (s) => Object.keys(CONDS).filter((k) => CONDS[k].test(s));

/** { fixed: [condições certas], choose: [uma destas] }. */
export function spellConds(text) {
  const out = { fixed: [], choose: [] };
  const all = clean(text);
  for (const s of all.split(/(?<=[.!?])\s+/)) {
    if (/oportunidade|\bse\b|quando|imun|cur[ae]|recupera|resist/i.test(s)) continue;
    const hit = named(s);
    if (!hit.length) continue;
    if (/escolh/i.test(s) && hit.length > 1) out.choose = hit;
    else if (/\b(?:fica|ficam|sofre|sofrem|torna|inflige)\b/i.test(s)) out.fixed.push(...hit);
  }
  return out;
}
