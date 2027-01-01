import { activeArcanum } from "./arcanaLook";
import { skillLevel } from "./passives";

// Cura lida do texto de um feitiço, poção, iguaria, arcano ou habilidade, para
// entrar sozinha em PV/PM e nas condições, já com os bônus de quem cura e de quem recebe. Só o que é imediato e tem valor certo: gatilhos
// ("quando…", "no fim do turno"), condições ("se estiver em crise") e escolhas
// ("PV ou PM") ficam para a pessoa.

const VERB = /recupera(?:m|r[áa])?\s+(?:imediatamente\s+)?(?:uma quantidade de\s+)?/i;
const POOL = "(PV|PM|Pontos de (?:Vida|Mana|Mente))";
const TRIGGER = /^(quando|sempre que|no (fim|final|in[íi]cio|come[çc]o)|depois|ao |antes de|at[ée] )/i;
const CONDITIONAL = /em crise|metade|sofrid|perdid|perde|\bPV ou\b|\bPM ou\b|Vida ou|Mana ou|e\/ou|n[ãa]o (pode )?recupera/i;

const HEAL_AT = new RegExp(`${VERB.source}(?=\\d|${POOL})`, "i");
const CONDS = { slow: "lent", dazed: "atordoad", weak: "frac", shaken: "abalad", enraged: "(?:enfurecid|furios)", poisoned: "envenenad" };
const CLEARS = /(?:se cura(?:m)?|se recupera(?:m)?|recupera(?:m)?(?:-se)?|perde(?:m)?) (?:também )?(?:imediatamente )?(?:d[ea]s? )?(?:todas as condições|(?:a )?condiç(?:ão|ões) (?:de )?\w+)/gi;
const key = (unit) => (/PV|Vida/i.test(unit) ? "hp" : "mp");
const clean = (text) => String(text || "").replace(/[*【】[\]]/g, "");

/** O maior valor que o nível já liberou: "(50 no 20º nível)", "para 60 se … nível 40", "30 PV a partir do nível 20". */
function stepped(text, base, level) {
  const after = /(\d+)\s*(?:PV|PM|Pontos de \w+)?\s*(?:se[^.,;]*?|no |a partir do |no n[íi]vel )(?:n[íi]vel\s+)?(\d+)\s*(?:º)?/gi;
  let best = base;
  for (const m of text.matchAll(after)) if (level >= Number(m[2]) && /n[íi]vel|º/i.test(m[0] + text.slice(m.index + m[0].length, m.index + m[0].length + 7))) best = Math.max(best, Number(m[1]));
  return best;
}

/** As condições que o texto tira sem escolha ("todas" ou as citadas). */
function condsFrom(sentences) {
  const out = new Set();
  for (const s of sentences) {
    if (TRIGGER.test(s.trim()) || /em crise|sofr|uma condição|uma única|\bou\b|imun|ataque/i.test(s)) continue;
    for (const [phrase] of s.matchAll(CLEARS))
      Object.entries(CONDS).forEach(([k, name]) => (/todas/i.test(phrase) || new RegExp(name, "i").test(phrase)) && out.add(k));
  }
  return [...out];
}

function pointsFrom(s, sentences, level) {
  const at = sentences.findIndex((x) => HEAL_AT.test(x) && !TRIGGER.test(x.trim()) && !CONDITIONAL.test(x.replace(CLEARS, "")));
  if (at < 0) return {};
  const line = sentences[at];
  // Os aumentos por nível podem estar na frase seguinte ("Essa quantidade aumenta…").
  const more = /aumenta/i.test(sentences[at + 1] || "") ? ` ${sentences[at + 1]}` : "";
  const heal = {};
  const rest = line.slice(line.search(HEAL_AT)).replace(VERB, "");
  const formula = new RegExp(`^${POOL} (?:igual|iguais) a (\\d+)`, "i").exec(rest);
  if (formula) heal[key(formula[1])] = Number(formula[2]);
  else {
    const first = new RegExp(`^(\\d+)\\s*${POOL}(?:\\s*(?:,\\s*)?e\\s+(\\d+)\\s*${POOL})?`, "i").exec(rest);
    if (!first) return {};
    heal[key(first[2])] = stepped(line + more, Number(first[1]), level);
    if (first[3]) heal[key(first[4])] = Number(first[3]);
  }
  if (/metade da cura para cada/i.test(s)) Object.keys(heal).forEach((k) => (heal[k] = Math.floor(heal[k] / 2)));
  return heal;
}

/** { hp, mp, conds } que o texto cura agora, ou nulo. `sl` é o Nível de Habilidade (fórmulas com NH). */
export function healFrom(text, { level = 0, sl = 0 } = {}) {
  let s = clean(text);
  if (sl) s = s.replace(/(?:(\d+)\s*\+\s*)?\(?NH\s*×\s*(\d+)\)?/g, (_, base, k) => String((Number(base) || 0) + sl * Number(k)));
  const sentences = s.split(/(?<=[.!?])\s+|\n+/);
  const heal = pointsFrom(s, sentences, level);
  const conds = condsFrom(sentences);
  if (conds.length) heal.conds = conds;
  return Object.keys(heal).length ? heal : null;
}

/** O texto só cura (sem bônus ou outro efeito que mereça ficar anotado)? */
export const onlyHeals = (text) => !/condi[çc]|resist|imun|causa|receb|ganha|dano|envenen|ignora/i.test(clean(text).replace(CLEARS, ""));

/* ---------- Bônus de itens equipados, Arcano fundido e terioforma ---------- */

/** O texto de cada item equipado (a qualidade copiada do catálogo diz o bônus). */
const equipped = (player) =>
  ["weapons", "customWeapons", "armor", "shields", "accessories"]
    .flatMap((list) => player?.[list] || [])
    .filter((i) => i?.isEquipped)
    .map((i) => clean(Object.values(i).filter((v) => typeof v === "string").join(" · ")));

const add = (sum, unit, n) => (sum[key(unit)] += Number(n));

/** Bônus de quem cura. `source`: "spell", "potion" ou "magisphere". */
export function withGiverBonus(heal, player, source) {
  if (!heal || !source) return heal;
  const plus = { hp: 0, mp: 0 };
  let crisis = 0;
  // Fórmula Secreta: cada quantidade que a poção ou magisfera restaura sobe.
  if (source !== "spell" && !player?.passivesOff?.secretformula) plus.hp = plus.mp = skillLevel(player, "Secret Formula") * 5;
  for (const text of equipped(player)) {
    let m;
    if (source !== "potion" && (m = /seus feitiços que recuperam PV recuperam \+(\d+)/i.exec(text))) add(plus, "PV", m[1]);
    if (source !== "spell" && (m = /suas poções e magisferas que recuperam (PV|PM) recuperam \+(\d+)/i.exec(text))) add(plus, m[1], m[2]);
    if (source === "potion" && (m = /poções que você cria[^.]*recuperam \+(\d+) (PV|PM)/i.exec(text))) add(plus, m[2], m[1]);
    if ((m = /poções ou feitiços recuperarem PV e um alvo estiver em crise[^.]*\+(\d+)/i.exec(text))) crisis += Number(m[1]);
  }
  return { ...heal, ...(heal.hp && { hp: heal.hp + plus.hp }), ...(heal.mp && { mp: heal.mp + plus.mp }), ...(heal.hp && crisis && { crisisHp: crisis }) };
}

/** Bônus de quem recebe. */
function receiverBonus(player) {
  const plus = { hp: 0, mp: 0 };
  for (const text of equipped(player)) {
    const m = /sempre que recuperar (PV|PM), recupere \+(\d+)/i.exec(text);
    if (m) add(plus, m[1], m[2]);
  }
  const arcanum = activeArcanum(player)?.name;
  const on = !player?.passivesOff?.[`arcanum:${arcanum}`];
  if (on && arcanum === "Arcano do Carvalho") plus.hp += 5;
  if (on && arcanum === "Arcano do Touro") plus.mp += 5;
  const forms = (player?.classes || []).flatMap((c) => c.spells || []).flatMap((s) => s?.activeForms || []);
  if (forms.some((f) => f?.name === "mutant_therioform_amphibia")) plus.hp += 5;
  return plus;
}

/** A ficha depois da cura: PV/PM sem passar do máximo e condições tiradas. */
export function applyHeal(player, heal) {
  const stats = { ...player?.stats };
  const plus = receiverBonus(player);
  const hp = stats.hp;
  if (heal?.crisisHp && hp && hp.current <= Math.floor(hp.max / 2)) plus.hp += heal.crisisHp;
  const gain = {};
  for (const k of ["hp", "mp"]) {
    const s = stats[k];
    if (!heal?.[k] || !s) continue;
    gain[k] = Math.max(0, Math.min(heal[k] + plus[k], (s.max || 0) - (s.current || 0)));
    stats[k] = { ...s, current: (s.current || 0) + gain[k] };
  }
  const cleared = (heal?.conds || []).filter((c) => player?.statuses?.[c]);
  const statuses = { ...player?.statuses, ...Object.fromEntries(cleared.map((c) => [c, false])) };
  return { player: { ...player, stats, statuses }, gain, cleared };
}

/** Desfaz o que applyHeal fez. */
export function undoHeal(player, { gain, cleared }) {
  const stats = { ...player.stats };
  Object.entries(gain).forEach(([k, n]) => (stats[k] = { ...stats[k], current: Math.max(0, stats[k].current - n) }));
  return { ...player, stats, statuses: { ...player.statuses, ...Object.fromEntries(cleared.map((c) => [c, true])) } };
}

/** "você recuperou 40 PV e saiu de 2 condições"; vazio se não mudou nada. */
export function healSummary({ gain, cleared }) {
  const points = [gain.hp && `${gain.hp} PV`, gain.mp && `${gain.mp} PM`].filter(Boolean).join(" e ");
  return [points && `recuperou ${points}`, cleared.length && `saiu de ${cleared.length} ${cleared.length > 1 ? "condições" : "condição"}`].filter(Boolean).join(" e ");
}
