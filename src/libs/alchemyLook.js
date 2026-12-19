// Cores da mistura do Inventor: uma para o alvo, uma ou duas para o efeito.
// Saem do texto, então tabelas editadas pela mesa também têm cor.
import { damageType, detectDamageTypes } from "./damageTypes";

const plain = (x) => String(x || "").replace(/[*【】]/g, "").toLowerCase();

export function targetColor(text) {
  const s = plain(text);
  const many = /\btod[oa]s?\b|\bcada\b/.test(s);
  if (/inimig/.test(s)) return many ? "#c026d3" : "#fb923c";
  return many ? "#22d3ee" : "#34d399";
}

const EFFECTS = [
  [/todas as condi/, "#5eead4"],
  [/enfurecid|furios/, "#dc2626"],
  [/envenenad/, "#d757a1"],
  [/atordoad|abalad|lent[oa]|frac[oa]/, "#64748b"],
  [/destreza|vigor/, "#f59e0b"],
  [/ast[úu]cia|vontade/, "#8b5cf6"],
];

/** Lista com uma ou duas cores (exemplo: "50 PV e 50 PM" é vermelho e azul). */
export function effectColors(text) {
  const types = detectDamageTypes(plain(text)).map((k) => damageType(k).color);
  if (types.length) return types.slice(0, 2);
  const s = plain(text);
  const heal = [/\bpv\b/.test(s) && "#f43f5e", /\bpm\b/.test(s) && "#3b82f6"].filter(Boolean);
  if (heal.length) return heal;
  return [EFFECTS.find(([re]) => re.test(s))?.[1] || "#a3e635"];
}

/** Cor final: o efeito pesa mais que o alvo. */
export function mixColor(target, effect) {
  const a = target && targetColor(target);
  const [b, c] = effect ? effectColors(effect) : [];
  const b2 = c ? `color-mix(in oklab, ${b}, ${c})` : b;
  return a && b2 ? `color-mix(in oklab, ${a} 32%, ${b2})` : b2 || a || null;
}
