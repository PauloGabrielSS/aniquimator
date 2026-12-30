// Custo de uma habilidade lido do próprio texto ("gastar 10 PM", "gastar até 【NH × 5】 PM").
const STAT = [["mp", /^(pm|pontos de (mana|mente))$/i], ["ip", /^(pi|pontos de invent[áa]rio)$/i], ["hp", /^(pv|pontos de vida)$/i]];

/** "10 + (NH × 5)" com NH = level. Só soma e multiplicação de números; o resto não conta. */
function value(expr, level) {
  const s = String(expr).replace(/[()\s]/g, "").replace(/\b(NH|NP|SL)\b/gi, String(level)).replace(/[x*]/gi, "×");
  if (!/^\d+([+×]\d+)*$/.test(s)) return null;
  return s.split("+").reduce((sum, part) => sum + part.split("×").reduce((a, b) => a * Number(b), 1), 0);
}

/** { stat, n, upTo } ou null. `upTo`: a pessoa escolhe quanto gastar, até `n`. */
export function skillCost(text, level = 1) {
  const s = String(text || "").replace(/\*\*/g, "");
  const m = /\bgast(?:e|a|ar|ando)\s+(at[ée]\s+)?(?:【([^】]+)】|(\([^)]*\)|\d+))\s*(PM|PI|PV|Pontos de (?:Mana|Mente|Invent[áa]rio|Vida))(?![\wÀ-ÿ])/i.exec(s);
  if (!m) return null;
  const n = value(m[2] || m[3], Math.max(1, Number(level) || 1));
  return n ? { stat: STAT.find(([, re]) => re.test(m[4]))[0], n, upTo: !!m[1] } : null;
}
