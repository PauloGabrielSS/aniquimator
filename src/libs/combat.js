// Regras e contas do combate, usadas pela tela e pelas janelas.
import { detectDamageTypes } from "./damageTypes";
import { calcDef, calcInit, calcMDef, spellBonus } from "./npcs";

/** Nome no registro: inclui o apelido do combate, se houver. */
export const npcLabel = (npc) => `${npc?.name || "NPC"}${npc?.combatStats?.combatNotes ? `【${npc.combatStats.combatNotes}】` : ""}`;

/**
 * Dano final depois de afinidade, Guarda e exceções. Negativo = cura (absorção).
 * Guardando, a criatura tem Resistência a tudo; com Vulnerabilidade, o dano fica normal.
 */
export function damageAfterAffinity(npc, amount, { type = "", guard = false, ignoreResistance = false, ignoreImmunity = false } = {}) {
  const damage = Math.max(0, parseInt(amount, 10) || 0);
  const half = ignoreResistance ? damage : Math.floor(damage / 2);
  switch (type && npc?.affinities?.[type]) {
    case "vu":
      return guard ? damage : damage * 2;
    case "rs":
      return half;
    case "ab":
      return -damage;
    case "im":
      return ignoreImmunity ? damage : 0;
    default:
      return guard ? half : damage;
  }
}

/** Defesas totais do NPC agora: dado do atributo (com condições) + bônus. */
export function npcDefenses(npc) {
  const safe = (f) => {
    try {
      return f();
    } catch {
      return 0;
    }
  };
  return {
    def: safe(() => calcDef(npc) + (npc.armor?.def > 0 || npc.extra?.defOverride ? 0 : npcDie(npc, "dexterity"))),
    mdef: safe(() => calcMDef(npc) + (npc.extra?.mDefOverride ? 0 : npcDie(npc, "insight"))),
  };
}

/** O teste vence a defesa? Crítico sempre acerta e falha crítica sempre erra. */
export const beats = ({ total, crit, fumble }, defense) => !!crit || (!fumble && Number(total) >= defense);

/** Dano escrito num feitiço ("【RA + 15】 de dano de fogo") com a rolagem alta já somada. */
export function spellDamage(text, high) {
  const s = String(text || "").replace(/[*【】[\]]/g, "");
  const m = s.match(/\b(?:RA|MD|HR)\s*\+\s*(\d+)/i);
  return { damage: m ? high + Number(m[1]) : undefined, type: detectDamageTypes(s)[0] };
}

/** Dano de uma magia do NPC com o maior dado `high`: { damage?, type }. O fixo do editor vale mais que o do texto. */
export function npcSpellDamage(s, npc, high) {
  const fixed = s.damage != null && s.damage !== "" && s.damagetype !== "nodmg";
  const found = fixed ? { damage: high + Number(s.damage), type: s.damagetype || "physical" } : spellDamage(s.effect, high);
  if (found.damage == null) return found;
  return { damage: found.damage + spellBonus(s, npc), type: found.type || (s.damagetype !== "nodmg" ? s.damagetype : null) || null };
}

/** Turnos por rodada conforme a patente. */
export function turnCount(rank) {
  if (rank === "elite") return 2;
  const m = String(rank || "").match(/^champion(\d)/);
  return m ? Number(m[1]) : 1;
}

/** O que a patente muda no NPC, em poucas palavras (as contas ficam em npcs.js). */
export function rankSummary(rank) {
  if (rank === "elite") return "2 turnos · PV ×2 · Inic +2 · vale por 2 soldados";
  const m = String(rank || "").match(/^champion(\d)/);
  if (m) {
    const n = Number(m[1]);
    return `${n} ${n === 1 ? "turno" : "turnos"}${n > 1 ? ` · PV ×${n}` : ""} · PM ×2 · Inic +${n} · vale por ${n} ${n === 1 ? "soldado" : "soldados"}`;
  }
  if (rank === "companion") return "Companheiro Fiel: PV pelo nível da habilidade e do dono";
  if (rank === "groupvehicle") return "Veículo do grupo: 1 turno";
  return "1 turno · sem multiplicadores";
}

/** Pontos Ultima de um vilão ao entrar em cena. */
export const villainUltima = (villain) => ({ minor: 5, major: 10, supreme: 15 })[villain] ?? null;

const ATTR_STATUS = { dexterity: ["Slow", "Enraged"], insight: ["Dazed", "Enraged"], might: ["Weak", "Poisoned"], will: ["Shaken", "Poisoned"] };
/** Até quantos passos um dado sobe ou desce à mão. */
export const DIE_STEPS = 3;
/** Dado atual de um atributo do NPC, com as condições e os aumentos (`combatStats.dice`, em passos). */
export function npcDie(npc, attr) {
  return Math.max(6, Math.min(12, npcDieRaw(npc, attr)));
}
const npcDieRaw = (npc, attr) => {
  const base = npc?.attributes?.[attr] || 6;
  const hit = ATTR_STATUS[attr].filter((s) => npc?.combatStats?.statusEffects?.includes(s)).length;
  return base - 2 * hit + 2 * (npc?.combatStats?.dice?.[attr] || 0);
};
/** Passos além do limite (d6 a d12): positivo acima do d12, negativo abaixo do d6, 0 dentro. */
export const npcDieOver = (npc, attr) => (npcDieRaw(npc, attr) - npcDie(npc, attr)) / 2;
/** "+1" / "−2" para mostrar ao lado do dado, ou "" dentro do limite. */
export const overText = (over) => (over > 0 ? `+${over}` : over < 0 ? `−${-over}` : "");

export const NPC_ATTRS = [["dexterity", "DES", "DEX"], ["insight", "AST", "INS"], ["might", "VIG", "MIG"], ["will", "VON", "WLP"]];
export const attrShort = (k) => NPC_ATTRS.find((a) => a[0] === k)?.[1] || "?";
/** Condições guardadas no combate com o nome em inglês (dados antigos continuam valendo). */
export const NPC_STATUS = [["Slow", "Lento"], ["Dazed", "Atordoado"], ["Weak", "Fraco"], ["Shaken", "Abalado"], ["Enraged", "Furioso"], ["Poisoned", "Envenenado"]];
const BOOST_NAMES = { dexup: "DES", insup: "AST", migup: "VIG", wlpup: "VON" };
export const statusName = (s) => NPC_STATUS.find(([k]) => k.toLowerCase() === String(s).toLowerCase())?.[1] || (BOOST_NAMES[String(s).toLowerCase()] ? `${BOOST_NAMES[String(s).toLowerCase()]} +1` : s);

const die = (n) => Math.floor(Math.random() * n) + 1;
/** Rola dois atributos e soma o bônus. */
export function rollNpc(npc, a1, a2, bonus = 0) {
  const d1 = die(npcDie(npc, a1));
  const d2 = die(npcDie(npc, a2));
  return { a1, a2, d1, d2, bonus, total: d1 + d2 + bonus, high: Math.max(d1, d2), crit: d1 === d2 && d1 >= 6, fumble: d1 === 1 && d2 === 1 };
}

/** Rola de novo só os dados escolhidos (índices 0 e 1). */
export function rerollNpc(npc, old, which) {
  const d1 = which.includes(0) ? die(npcDie(npc, old.a1)) : old.d1;
  const d2 = which.includes(1) ? die(npcDie(npc, old.a2)) : old.d2;
  return { ...old, d1, d2, total: d1 + d2 + old.bonus, high: Math.max(d1, d2), crit: d1 === d2 && d1 >= 6, fumble: d1 === 1 && d2 === 1 };
}

/* ---------- Grupos do combate ---------- */

/**
 * O combate tem dois grupos que se alternam. Por padrão o grupo "pc" é o dos jogadores
 * e o "npc" o dos adversários, mas o mestre muda os nomes (`enc.groups`) e põe qualquer
 * um em qualquer grupo (`enc.groupOf`, pela chave `pc:<id>` do personagem ou o
 * `combatId` do NPC). Por dentro, os lados continuam se chamando "pc" e "npc".
 */
export const GROUP_DEFAULTS = { pc: "Jogadores", npc: "Adversários" };
/**
 * Grupos do combate, na ordem: os dois de sempre e os extras (`enc.extraGroups`, ids "g3", "g4"…),
 * que só aparecem com "Mais de dois grupos" (experimental) nas Configurações do painel.
 */
export const MAX_GROUPS = 6;
export const groupIds = (enc) => ["pc", "npc", ...(enc?.extraGroups || []).filter((g) => /^g\d+$/.test(g)).slice(0, MAX_GROUPS - 2)];
export const groupName = (enc, g) => String(enc?.groups?.[g] || "").trim() || GROUP_DEFAULTS[g] || `Grupo ${groupIds(enc).indexOf(g) + 1}`;
export const groupKey = (ref) => (ref?.pc ? `pc:${ref.pc}` : ref?.npc);
export const groupOf = (enc, ref) => {
  const g = enc?.groupOf?.[groupKey(ref)];
  return g && groupIds(enc).includes(g) ? g : ref?.pc ? "pc" : "npc";
};

/** A lista começando por `from` (e voltando ao começo). */
const rotate = (list, from) => {
  const i = Math.max(0, list.indexOf(from));
  return [...list.slice(i), ...list.slice(0, i)];
};

/* ---------- Iniciativa e alternância (Livro Básico, p. 60-62) ---------- */

/**
 * De que grupo é a vez. `first` é o grupo que ganhou a iniciativa; os grupos se
 * alternam e, quando um acaba, o outro faz os turnos que restam.
 * Sem iniciativa decidida, `side` é null.
 * `leftRefs`: quem ainda pode agir em cada grupo ([{ pc } | { npc }], jogadores e depois NPCs).
 * Regras opcionais: `enc.surprise` deixa só um grupo agir na rodada; `enc.byInit`
 * põe os NPCs em ordem de Iniciativa (quem tem mais de um turno volta ao fim da fila).
 */
export function roundState(enc, npcs, downPcs = []) {
  const pcs = enc.party || [];
  const only = enc.surprise;
  const gPc = (m) => groupOf(enc, { pc: m.id });
  const gNpc = (n) => groupOf(enc, { npc: n.combatId });
  const pcLeft = pcs.filter((m) => !m.acted && !downPcs.includes(m.id) && (!only || gPc(m) === only)).map((m) => m.id);
  const took = (n) => (n.combatStats.turns || []).filter(Boolean).length;
  const alive = npcs.filter((n) => n.id && (n.combatStats.currentHp ?? 1) > 0 && (!only || gNpc(n) === only));
  if (enc.byInit) alive.sort((a, b) => took(a) - took(b) || calcInit(b) - calcInit(a));
  const npcLeft = alive.filter((n) => (n.combatStats.turns || []).some((x) => !x)).map((n) => n.combatId);
  const ids = groupIds(enc);
  const zero = () => Object.fromEntries(ids.map((g) => [g, 0]));
  const taken = zero();
  const left = zero();
  const leftRefs = Object.fromEntries(ids.map((g) => [g, []]));
  pcs.forEach((m) => m.acted && taken[gPc(m)]++);
  npcs.forEach((n) => (taken[gNpc(n)] += took(n)));
  pcLeft.forEach((id) => {
    const g = gPc({ id });
    left[g]++;
    leftRefs[g].push({ pc: id });
  });
  // Turnos que ainda faltam: um elite ou campeão tem mais de um por rodada.
  alive.forEach((n) => (left[gNpc(n)] += (n.combatStats.turns || []).filter((x) => !x).length));
  npcLeft.forEach((id) => leftRefs[gNpc({ combatId: id })].push({ npc: id }));
  if (!enc.first) return { side: null, pcLeft, npcLeft, taken, left, leftRefs };
  // Os grupos se alternam a partir de quem começou: a vez é do grupo que fez menos turnos
  // (empate: o mais perto de quem começou); um grupo sem ninguém para agir passa a vez.
  const order = rotate(ids, ids.includes(enc.first) ? enc.first : ids[0]);
  const want = order.reduce((best, g) => (taken[g] < taken[best] ? g : best), order[0]);
  const after = rotate(order, want);
  const side = after.find((g) => left[g]) || "end";
  return { side, pcLeft, npcLeft, taken, left, leftRefs };
}

/** A rodada em linha: de que lado é cada turno, os feitos e os que faltam, alternando. */
export function turnTrack(first, { side, taken, left }) {
  const alternate = (from, n) => {
    const rest = { ...n };
    const ring = rotate(Object.keys(rest), from);
    const out = [];
    for (let i = 0; Object.values(rest).some(Boolean); i = (i + 1) % ring.length) {
      const at = ring[i];
      if (!rest[at]) continue;
      rest[at]--;
      out.push(at);
    }
    return out;
  };
  return { done: alternate(first, taken), next: side === "end" || !side ? [] : alternate(side, left) };
}

/* ---------- Passar e voltar turnos ---------- */

const doneOf = (r) => (r.combatStats?.turns || []).filter(Boolean).length;
const MAX_TURN_LOG = 80;

/**
 * Registro de quem já agiu na rodada, na ordem ([{ pc } | { npc }], com `skip`
 * para quem pulou). Compara o antes e o depois, então vale para qualquer botão.
 */
export function trackTurns(enc, patch) {
  let log = enc.turnLog || [];
  const note = (key, id, diff) => {
    for (let i = 0; i < diff; i++) log = [...log, { [key]: id }];
    for (let i = 0; i > diff; i--) {
      const at = log.findLastIndex((x) => x[key] === id);
      if (at >= 0) log = log.filter((_, j) => j !== at);
    }
  };
  if (patch.party) {
    const was = new Map((enc.party || []).map((m) => [m.id, !!m.acted]));
    patch.party.forEach((m) => note("pc", m.id, Number(!!m.acted) - Number(was.get(m.id) || false)));
  }
  if (patch.selectedNPCs) {
    const was = new Map((enc.selectedNPCs || []).map((r) => [r.combatId, doneOf(r)]));
    patch.selectedNPCs.forEach((r) => was.has(r.combatId) && note("npc", r.combatId, doneOf(r) - was.get(r.combatId)));
  }
  return log.slice(-MAX_TURN_LOG);
}

/** Marca (ou, com `undo`, desmarca) um turno de alguém. `npcs` diz quantos turnos cada um tem. */
function markTurn(enc, npcs, who, undo) {
  if (who.pc) return { party: (enc.party || []).map((m) => (m.id === who.pc ? { ...m, acted: !undo } : m)) };
  const all = npcs.find((n) => n.combatId === who.npc)?.combatStats.turns || [];
  return {
    selectedNPCs: (enc.selectedNPCs || []).map((r) => {
      if (r.combatId !== who.npc) return r;
      const turns = [...(r.combatStats?.turns?.length ? r.combatStats.turns : all)];
      const i = undo ? turns.lastIndexOf(true) : turns.indexOf(false);
      if (i >= 0) turns[i] = !undo;
      return { ...r, combatStats: { ...r.combatStats, turns } };
    }),
  };
}

/** Junta os turnos do encontro aos NPCs já montados na tela. */
export const withTurns = (enc, npcs) => {
  const refs = new Map((enc.selectedNPCs || []).map((r) => [r.combatId, r.combatStats?.turns]));
  return npcs.map((n) => ({ ...n, combatStats: { ...n.combatStats, turns: refs.get(n.combatId)?.length ? refs.get(n.combatId) : n.combatStats.turns } }));
};

/** Quem age a seguir: o primeiro que falta no lado da vez. Sem iniciativa decidida, pela ordem da lista. */
export function nextTurn(enc, npcs, downPcs) {
  return nextChoices(enc, npcs, downPcs)[0] || null;
}

/** Quem pode ficar com a vez agora: todos que faltam no grupo da vez (sem iniciativa, o primeiro grupo com alguém). */
export function nextChoices(enc, npcs, downPcs) {
  const { side, leftRefs } = roundState(enc, withTurns(enc, npcs), downPcs);
  if (side === "end") return [];
  return side ? leftRefs[side] : Object.values(leftRefs).find((l) => l.length) || [];
}

/** Encerra o turno de quem está na vez e passa ao próximo. `skip`: a pessoa abriu mão de agir. */
export function advanceTurn(enc, npcs, downPcs, { skip = false } = {}) {
  const patch = enc.turn ? markTurn(enc, npcs, enc.turn) : {};
  if (enc.turn) {
    patch.turnLog = trackTurns(enc, patch);
    if (skip && patch.turnLog.length) patch.turnLog = [...patch.turnLog.slice(0, -1), { ...patch.turnLog.at(-1), skip: true }];
  }
  return { ...patch, turn: nextTurn({ ...enc, ...patch }, npcs, downPcs) };
}

/** Pontos de Superioridade num número só, de -5 (adversários) a 5 (jogadores): ganhar com o rival na frente tira dele. */
export const superiorityGain = (now, side, n = 1) => Math.max(-5, Math.min(5, (now || 0) + (side === "pc" ? n : -n)));

/** Quanto o marcador anda com o ataque de um jogador: crítico, falha crítica, Vulnerabilidade, Imunidade e Absorção. */
export function superiorityOf({ crit, fumble, type, targets = [] }) {
  const hit = targets.filter((r) => r.hit);
  const has = (...list) => !!type && hit.some((r) => list.includes(r.npc.affinities?.[type]));
  return Number(!!crit) - Number(!!fumble) + Number(has("vu")) - Number(has("im", "ab"));
}

/** Guardado ao virar a rodada, para dar para voltar ao último turno dela. */
export const roundMemory = (enc) => ({
  round: enc.round || 1,
  acted: (enc.party || []).filter((m) => m.acted).map((m) => m.id),
  turns: Object.fromEntries((enc.selectedNPCs || []).map((r) => [r.combatId, r.combatStats?.turns || []])),
  log: enc.turnLog || [],
  ...(enc.surprise && { surprise: enc.surprise, first: enc.first }),
});

/** Volta ao turno anterior: quem agiu por último deixa de ter agido e fica com a vez. null = não há para onde. */
export function backTurn(enc, npcs) {
  const step = (e, extra = {}) => {
    const last = e.turnLog?.at(-1);
    if (!last) return null;
    const who = last.pc ? { pc: last.pc } : { npc: last.npc };
    return { ...extra, ...markTurn(e, npcs, who, true), turnLog: e.turnLog.slice(0, -1), turn: who };
  };
  // Quem saiu do combate não tem para onde voltar.
  const here = (x) => (x.pc ? (enc.party || []).some((m) => m.id === x.pc) : (enc.selectedNPCs || []).some((r) => r.combatId === x.npc));
  const log = (enc.turnLog || []).filter(here);
  if (log.length) return step({ ...enc, turnLog: log });
  if (enc.turn) return { turn: null };
  const was = enc.lastRound;
  if (!was || was.round !== (enc.round || 1) - 1) return null;
  const back = {
    round: was.round,
    party: (enc.party || []).map((m) => ({ ...m, acted: was.acted.includes(m.id) })),
    selectedNPCs: (enc.selectedNPCs || []).map((r) => (was.turns[r.combatId]?.length ? { ...r, combatStats: { ...r.combatStats, turns: was.turns[r.combatId] } } : r)),
    turnLog: was.log.filter(here),
    lastRound: null,
    ...(was.surprise && { surprise: was.surprise, first: was.first }),
  };
  return step({ ...enc, ...back }, back) || { ...back, turn: null };
}

/** Resultado do teste em grupo de Iniciativa: líder + 1 por apoio (ND 10) + o Laço mais forte. */
export function initiativeResult(init) {
  const lead = init?.rolls?.[init.leader];
  const helpers = Object.entries(init?.rolls || {}).filter(([id, r]) => id !== init.leader && beats(r, 10)).map(([, r]) => r);
  const bond = Math.max(0, ...helpers.map((r) => r.bond || 0));
  if (!lead) return { helpers: helpers.length, bond, total: null, win: null };
  const total = lead.total + helpers.length + bond;
  return { helpers: helpers.length, bond, total, win: beats({ ...lead, total }, init.dl) };
}

/** Resultado do teste em grupo da mesa (local-db/checks.js): a mesma conta da Iniciativa. */
export function groupCheckResult(check) {
  const r = initiativeResult({ leader: "líder", rolls: { ...check.supports, ...(check.lead && { "líder": check.lead }) }, dl: check.dl ?? 0 });
  return check.dl == null ? { ...r, win: null } : r;
}

/** Seções de um relógio: 1 no sucesso, 2 ao passar por 3 ou mais, 3 por 6 ou mais. */
export function clockSections(roll, dl) {
  if (!beats(roll, dl)) return 0;
  const over = roll.total - dl;
  return over >= 6 ? 3 : over >= 3 ? 2 : 1;
}

/**
 * Avanço automático de um relógio (Livro Básico, p. 53: relógios andam com testes e
 * também com o tempo ou outros acontecimentos). `clock.auto`:
 *  - `checks`: pedidos de Objetivo deste relógio se resolvem sozinhos contra `dl`,
 *    com as seções de clockSections (a oportunidade de um crítico fica com o mestre);
 *  - `round`: seções que enchem sozinhas a cada nova rodada (0 a 3).
 */
export const clockAuto = (c) => {
  const a = c?.auto || {};
  return { checks: !!a.checks, dl: [7, 10, 13, 16].includes(a.dl) ? a.dl : 10, round: Math.max(0, Math.min(3, Number(a.round) || 0)) };
};
export const isAutoClock = (c) => {
  const a = clockAuto(c);
  return a.checks || a.round > 0;
};
/** Estado de um relógio com mais `n` seções (negativo apaga). */
export const fillClockBy = (c, n) => {
  const filled = Math.max(0, Math.min(c.sections, (c.state || []).filter(Boolean).length + n));
  return Array.from({ length: c.sections }, (_, j) => j < filled);
};

/** Nível de Estudo pelo resultado: 0 nada, 1 básico, 2 completo, 3 tudo. */
export const studyLevel = (total, dls = [10, 13, 16]) => dls.filter((d) => total >= d).length;
export const STUDY_GIVES = ["Nada de novo", "Patente, espécie, PV e PM máximos", "Também traços, atributos, defesas e afinidades", "Também ataques e feitiços"];

/* ---------- Dificuldade do encontro (Livro Básico, p. 293-295) ---------- */

/** Quantos soldados um NPC vale: elite 2, campeão o número que substitui. */
export const soldiersOf = (rank) => turnCount(rank);

const CHALLENGE = [
  ["Muito fácil", "menos que uma batalha fácil"],
  ["Fácil", "o grupo aguenta umas 3 assim antes de descansar"],
  ["Normal", "o grupo aguenta umas 2 assim antes de descansar"],
  ["Difícil", "o grupo aguenta 1 assim antes de descansar"],
  ["Acima do difícil", "passa do que o livro recomenda"],
];

/**
 * Compara os soldados equivalentes dos adversários com o lado do grupo (os PJs, mais o que
 * valem os NPCs aliados), e o nível de cada adversário com o do grupo. Empate = Normal.
 */
export function encounterDifficulty(npcs, pcs, partyLevel, allies = []) {
  const list = npcs.filter((n) => n.id);
  const soldiers = list.reduce((t, n) => t + soldiersOf(n.rank), 0);
  const help = allies.filter((n) => n.id).reduce((t, n) => t + soldiersOf(n.rank), 0);
  const side = pcs + help;
  // O nível pesa (estimativa nossa, não do livro): bem abaixo do grupo conta menos, bem acima conta mais.
  const weight = (n) => {
    const over = (Number(n.lvl) || 5) - partyLevel;
    return over <= -10 ? 0.25 : over < 0 ? 0.5 : over <= 5 ? 1 : over <= 10 ? 1.5 : 2;
  };
  const weighted = Math.round(list.reduce((t, n) => t + soldiersOf(n.rank) * weight(n), 0) * 4) / 4;
  const step = soldiers ? Math.max(0, Math.min(4, Math.round(weighted - side) + 2)) : 0;
  const kinds = [...new Map(list.map((n) => [n.id, n])).values()].map((n) => {
    const over = (Number(n.lvl) || 5) - partyLevel;
    const [tone, text] = over < 0 ? ["low", "abaixo do grupo: fraco demais"] : over <= 5 ? ["ok", "na medida"] : over <= 10 ? ["high", "desafiador"] : ["max", "provavelmente forte demais"];
    return { id: n.id, name: n.name, lvl: Number(n.lvl) || 5, count: list.filter((x) => x.id === n.id).length, soldiers: soldiersOf(n.rank), tone, text };
  });
  return { soldiers, weighted, help, side, step, label: CHALLENGE[step][0], hint: CHALLENGE[step][1], kinds };
}
