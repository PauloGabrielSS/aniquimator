// Cura lida do texto de um feitiço, poção, iguaria, arcano ou habilidade, para
// entrar sozinha em PV/PM. Só o que é imediato e tem valor certo: gatilhos
// ("quando…", "no fim do turno"), condições ("se estiver em crise") e escolhas
// ("PV ou PM") ficam para a pessoa.

const VERB = /recupera(?:m|r[áa])?\s+(?:imediatamente\s+)?(?:uma quantidade de\s+)?/i;
const POOL = "(PV|PM|Pontos de (?:Vida|Mana|Mente))";
const TRIGGER = /^(quando|sempre que|no (fim|final|in[íi]cio|come[çc]o)|depois|ao |antes de|at[ée] )/i;
const CONDITIONAL = /em crise|metade|sofrid|perdid|perde|\bPV ou\b|\bPM ou\b|Vida ou|Mana ou|e\/ou|n[ãa]o (pode )?recupera/i;

const key = (unit) => (/PV|Vida/i.test(unit) ? "hp" : "mp");
const clean = (text) => String(text || "").replace(/[*【】[\]]/g, "");

/** O maior valor que o nível já liberou: "(50 no 20º nível)", "para 60 se … nível 40", "30 PV a partir do nível 20". */
function stepped(text, base, level) {
  const after = /(\d+)\s*(?:PV|PM|Pontos de \w+)?\s*(?:se[^.,;]*?|no |a partir do |no n[íi]vel )(?:n[íi]vel\s+)?(\d+)\s*(?:º)?/gi;
  let best = base;
  for (const m of text.matchAll(after)) if (level >= Number(m[2]) && /n[íi]vel|º/i.test(m[0] + text.slice(m.index + m[0].length, m.index + m[0].length + 7))) best = Math.max(best, Number(m[1]));
  return best;
}

/** { hp, mp } que o texto cura agora, ou nulo. `sl` é o Nível de Habilidade (fórmulas com NH). */
export function healFrom(text, { level = 0, sl = 0 } = {}) {
  let s = clean(text);
  if (sl) s = s.replace(/(?:(\d+)\s*\+\s*)?\(?NH\s*×\s*(\d+)\)?/g, (_, base, k) => String((Number(base) || 0) + sl * Number(k)));
  const sentences = s.split(/(?<=[.!?])\s+|\n+/);
  const at = sentences.findIndex((x) => VERB.test(x) && !TRIGGER.test(x.trim()) && !CONDITIONAL.test(x));
  if (at < 0) return null;
  const line = sentences[at];
  // Os aumentos por nível podem estar na frase seguinte ("Essa quantidade aumenta…").
  const more = /aumenta/i.test(sentences[at + 1] || "") ? ` ${sentences[at + 1]}` : "";
  const heal = {};
  const rest = line.slice(line.search(VERB)).replace(VERB, "");
  const formula = new RegExp(`^${POOL} (?:igual|iguais) a (\\d+)`, "i").exec(rest);
  if (formula) heal[key(formula[1])] = Number(formula[2]);
  else {
    const first = new RegExp(`^(\\d+)\\s*${POOL}(?:\\s*(?:,\\s*)?e\\s+(\\d+)\\s*${POOL})?`, "i").exec(rest);
    if (!first) return null;
    heal[key(first[2])] = stepped(line + more, Number(first[1]), level);
    if (first[3]) heal[key(first[4])] = Number(first[3]);
  }
  if (/metade da cura para cada/i.test(s)) Object.keys(heal).forEach((k) => (heal[k] = Math.floor(heal[k] / 2)));
  return heal;
}

/** O texto só cura (sem condições, bônus ou outro efeito que mereça ficar anotado)? */
export const onlyHeals = (text) => !/condi[çc]|resist|imun|causa|receb|ganha|dano|envenen|ignora/i.test(clean(text));

/** PV/PM depois da cura, sem passar do máximo, e quanto entrou de fato. */
export function applyHeal(stats, heal) {
  const next = { ...stats };
  const gain = {};
  for (const k of ["hp", "mp"]) {
    const s = stats?.[k];
    if (!heal?.[k] || !s) continue;
    gain[k] = Math.max(0, Math.min(heal[k], (s.max || 0) - (s.current || 0)));
    next[k] = { ...s, current: (s.current || 0) + gain[k] };
  }
  return { stats: next, gain };
}

export const healLabel = (v) => [v?.hp && `${v.hp} PV`, v?.mp && `${v.mp} PM`].filter(Boolean).join(" e ");
