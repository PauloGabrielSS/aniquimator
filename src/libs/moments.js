// Momentos da sessão: novo turno, fim da cena, descanso e fim da sessão.
// Cada um libera os usos limitados das habilidades e encerra o que durava até ali.
import { playerCounters } from "./classResources";
import { leaveForm } from "./magicForms";
import { companionMoment } from "./companion";

export const MOMENTS = {
  turn: "Novo turno",
  scene: "Fim da cena",
  rest: "Descansar",
  session: "Fim da sessão",
};

// Limites de uso (skillLimits) que voltam a valer em cada momento.
const FREES = {
  turn: ["turn", "round"],
  scene: ["turn", "round", "conflict", "scene"],
  rest: ["turn", "round", "conflict", "scene", "rest"],
  session: ["turn", "round", "conflict", "scene", "session"],
};
const CHARGES = ["chargeSolar", "chargeStellar", "chargeMeteor", "chargeCelestial"];
const CONDITION_KEYS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];

/** O efeito com esta duração acaba neste momento? Sem duração escrita, nunca acaba sozinho. */
export function endsAt(duration, kind) {
  const d = String(duration || "").toLowerCase();
  if (!d) return false;
  if (/descans/.test(d)) return kind === "rest";
  if (/sess[ãa]o|sess[õo]es/.test(d)) return kind === "session";
  if (kind === "turn") return /^at[ée] o (in[íi]cio do )?(seu )?pr[óo]ximo turno$/.test(d.trim());
  return /cena|conflito|turno|rodada|instant|scene|turn\b/.test(d);
}

/* ---------- Usos de habilidades ---------- */

const useKey = (skill) => `${skill.heroic ? "h:" : ""}${skill.skillName}`;

/** Habilidades "uma vez por alvo" não entram: dependem de quem é o alvo. */
export const canTrack = (limit) => !!limit && limit.key !== "target";
export const isUsed = (player, skill) => !!player?.uses?.[useKey(skill)];

export function toggleUse(setPlayer, skill, limit) {
  setPlayer((p) => {
    const { [useKey(skill)]: was, ...rest } = p.uses || {};
    return { ...p, uses: was ? rest : { ...rest, [useKey(skill)]: { k: limit.key, at: Date.now() } } };
  });
}

/* ---------- Aplicar um momento ---------- */

/** Feitiços que guardam estado de cena: dança, jardim, terioformas e baralho. */
function endSpell(s, kind) {
  if (!s) return s;
  if (kind === "turn") return s.activeDance ? { ...s, activeDance: null } : s;
  const out = { ...s };
  if (s.activeDance || s.lastDance) Object.assign(out, { activeDance: null, lastDance: null });
  if (s.activeForms?.length) out.activeForms = [];
  if (s.currentMagiseed || s.growthClock) Object.assign(out, { currentMagiseed: null, growthClock: 0 });
  if (s.spellType === "deck" && (s.hand?.length || s.discardPile?.length || s.fullDeck?.length)) Object.assign(out, { hand: [], discardPile: [], fullDeck: [] });
  return out;
}

/**
 * Ficha depois do momento. `before` limita a usos e efeitos anteriores a esse
 * instante; `full: false` só mexe nos que têm hora marcada (ficha que nunca
 * acompanhou o grupo: não dá para saber se o resto é de antes ou de depois).
 */
export function applyMoment(p, kind, { before = Infinity, full = true } = {}) {
  const old = (x) => (Number(x?.at) || 0) <= before;
  const out = { ...p };
  out.uses = Object.fromEntries(Object.entries(p.uses || {}).filter(([, u]) => !(FREES[kind].includes(u.k) && old(u))));
  out.selfEffects = (p.selfEffects || []).filter((e) => !(old(e) && (endsAt(e.duration, kind) || (kind === "rest" && e.kind === "camp"))));
  if (!full) return out;

  out.classes = (p.classes || []).map((c) => ({ ...c, spells: (c.spells || []).map((s) => endSpell(s, kind)) }));
  if (kind === "turn") {
    // Invocação Rápida: no início do próximo turno já dá para dispensar.
    if (out.arcanum?.locked) out.arcanum = { ...out.arcanum, locked: false };
    if (p.companionCombat) out.companionCombat = companionMoment(p, kind);
    return out;
  }

  const counters = { ...(p.counters || {}) };
  playerCounters(p).forEach((c) => c.resource?.resetOnScene && counters[c.key] && (counters[c.key] = 0));
  CHARGES.forEach((k) => counters[k] && (counters[k] = 0));
  out.counters = counters;
  if (p.zeroPower?.clock) out.zeroPower = { ...p.zeroPower, clock: 0 };
  delete out.arcanum;
  delete out.alchemyLog; // o histórico de misturas é só da cena
  if (kind === "session") delete out.fabulaLog; // os gastos já viraram EXP
  if (p.companionCombat) out.companionCombat = companionMoment(p, kind);
  let done = p.magicFormActive ? leaveForm(out) : out;
  if (kind === "rest" && p.stats) {
    const { hp, mp } = p.stats;
    done = {
      ...done,
      stats: { ...p.stats, hp: { ...hp, current: hp.max }, mp: { ...mp, current: mp.max } },
      statuses: { ...(p.statuses || {}), ...Object.fromEntries(CONDITION_KEYS.map((k) => [k, false])) },
    };
  }
  return done;
}

const count = (n, one, many) => `${n} ${n === 1 ? one : many}`;

/** O que mudou entre duas versões da ficha, em frases curtas. */
export function momentSummary(a, b) {
  const out = [];
  const freed = Object.keys(a.uses || {}).length - Object.keys(b.uses || {}).length;
  if (freed > 0) out.push(count(freed, "habilidade liberada", "habilidades liberadas"));
  const gone = (a.selfEffects || []).filter((e) => !(b.selfEffects || []).some((x) => x.id === e.id)).map((e) => e.title);
  if (gone.length) out.push(`${gone.length === 1 ? "acabou" : "acabaram"}: ${gone.join(", ")}`);
  const spells = (p) => (p.classes || []).flatMap((c) => c.spells || []);
  const after = spells(b);
  const changed = (test) => spells(a).some((s, i) => s && test(s) && !test(after[i] || {}));
  if (changed((s) => s.activeDance)) out.push("dança encerrada");
  if (changed((s) => s.activeForms?.length)) out.push("terioformas encerradas");
  if (changed((s) => s.currentMagiseed)) out.push("jardim limpo");
  if (changed((s) => s.spellType === "deck" && s.hand?.length)) out.push("cartas de volta ao baralho");
  if (a.arcanum && !b.arcanum) out.push("Arcano dispensado");
  if (a.magicFormActive && !b.magicFormActive) out.push("transformação encerrada");
  if (Object.entries(a.counters || {}).some(([k, v]) => v && !b.counters?.[k]) || (a.zeroPower?.clock && !b.zeroPower?.clock)) out.push("contadores zerados");
  if (a.stats && (a.stats.hp.current !== b.stats.hp.current || a.stats.mp.current !== b.stats.mp.current)) out.push("PV e PM recuperados");
  if (CONDITION_KEYS.some((k) => a.statuses?.[k] && !b.statuses?.[k])) out.push("condições curadas");
  return out;
}

// Só o que um momento pode mudar: é o que o "Desfazer" devolve.
const UNDO = ["uses", "selfEffects", "classes", "counters", "zeroPower", "arcanum", "magicFormActive", "weapons", "customWeapons", "armor", "shields", "stats", "statuses", "companionCombat", "alchemyLog", "fabulaLog"];
export function undoMoment(p, before) {
  const out = { ...p };
  UNDO.forEach((k) => (before[k] === undefined ? delete out[k] : (out[k] = before[k])));
  return out;
}

/* ---------- Momentos marcados pelo mestre ---------- */

const ORDER = ["scene", "rest", "session"];

/**
 * Momentos do grupo que esta ficha ainda não acompanhou.
 * Devolve null se não há nada a fazer, ou { next, kinds, exp } com a ficha pronta.
 * A EXP vem de `moments.awards`: cada entrega vale uma vez por ficha, mesmo que o
 * dono só abra depois de mais de uma sessão.
 */
export function followGroups(p, groups, now = Date.now()) {
  const done = p.momentsDone || {};
  const mine = (groups || []).filter((g) => g.moments && (p.groups || []).includes(g.id));
  let next = p;
  const kinds = [];
  let exp = 0;
  mine.forEach((g) => {
    const known = done[g.id];
    const fresh = ORDER.filter((k) => g.moments[k] > (known?.[k] || 0)).sort((x, y) => g.moments[x] - g.moments[y]);
    const awards = (g.moments.awards || []).filter((a) => a.at > (known?.award || 0));
    if (known && !fresh.length && !awards.length) return;
    fresh.forEach((k) => {
      const at = g.moments[k];
      // Recém-marcado: ignora a pequena diferença entre o relógio do aparelho e o do servidor.
      const before = now - at < 2 * 60 * 1000 ? Infinity : at + 60 * 1000;
      next = applyMoment(next, k, { before: known ? before : at, full: !!known });
      if (known) kinds.push(k);
    });
    const won = awards.reduce((n, a) => n + (Number(a.exp?.[p.id]) || 0), 0);
    if (won) next = { ...next, info: { ...next.info, exp: (Number(next.info?.exp) || 0) + won } };
    exp += won;
    const { awards: _all, ...times } = g.moments;
    const award = awards.at(-1)?.at || known?.award;
    next = { ...next, momentsDone: { ...(next.momentsDone || {}), [g.id]: { ...times, ...(award && { award }) } } };
  });
  return next === p ? null : { next, kinds, exp };
}
