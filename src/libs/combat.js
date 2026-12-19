// Regras e contas do combate, usadas pela tela e pelas janelas.
import { detectDamageTypes } from "./damageTypes";
import { calcDef, calcMDef } from "./npcs";

/** Nome no registro: inclui o apelido do combate, se houver. */
export const npcLabel = (npc) => `${npc.name || "NPC"}${npc.combatStats?.combatNotes ? `【${npc.combatStats.combatNotes}】` : ""}`;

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

/** Turnos por rodada conforme a patente. */
export function turnCount(rank) {
  if (rank === "elite") return 2;
  const m = String(rank || "").match(/^champion(\d)/);
  return m ? Number(m[1]) : 1;
}

/** Pontos Ultima de um vilão ao entrar em cena. */
export const villainUltima = (villain) => ({ minor: 5, major: 10, supreme: 15 })[villain] ?? null;

const ATTR_STATUS = { dexterity: ["Slow", "Enraged"], insight: ["Dazed", "Enraged"], might: ["Weak", "Poisoned"], will: ["Shaken", "Poisoned"] };
/** Dado atual de um atributo do NPC, com as condições aplicadas. */
export function npcDie(npc, attr) {
  const base = npc?.attributes?.[attr] || 6;
  const hit = ATTR_STATUS[attr].filter((s) => npc?.combatStats?.statusEffects?.includes(s)).length;
  return Math.max(6, Math.min(12, base - 2 * hit));
}

export const NPC_ATTRS = [["dexterity", "DES", "DEX"], ["insight", "AST", "INS"], ["might", "VIG", "MIG"], ["will", "VON", "WLP"]];
export const attrShort = (k) => NPC_ATTRS.find((a) => a[0] === k)?.[1] || "?";
/** Condições guardadas no combate com o nome em inglês (dados antigos continuam valendo). */
export const NPC_STATUS = [["Slow", "Lento"], ["Dazed", "Atordoado"], ["Weak", "Fraco"], ["Shaken", "Abalado"], ["Enraged", "Furioso"], ["Poisoned", "Envenenado"]];
export const statusName = (s) => NPC_STATUS.find(([k]) => k.toLowerCase() === String(s).toLowerCase())?.[1] || s;

const die = (n) => Math.floor(Math.random() * n) + 1;
/** Rola dois atributos e soma o bônus. */
export function rollNpc(npc, a1, a2, bonus = 0) {
  const d1 = die(npcDie(npc, a1));
  const d2 = die(npcDie(npc, a2));
  return { a1, a2, d1, d2, bonus, total: d1 + d2 + bonus, high: Math.max(d1, d2), crit: d1 === d2 && d1 >= 6, fumble: d1 === 1 && d2 === 1 };
}

/* ---------- Iniciativa e alternância (Livro Básico, p. 60-62) ---------- */

/**
 * De que lado é a vez. `first` é o lado que ganhou a iniciativa; os lados se
 * alternam e, quando um acaba, o outro faz os turnos que restam.
 * Devolve null se a iniciativa não foi decidida.
 */
export function roundState(enc, npcs, downPcs = []) {
  const pcs = enc.party || [];
  const pcLeft = pcs.filter((m) => !m.acted && !downPcs.includes(m.id)).map((m) => m.id);
  const alive = npcs.filter((n) => n.id && (n.combatStats.currentHp ?? 1) > 0);
  const npcLeft = alive.filter((n) => (n.combatStats.turns || []).some((x) => !x)).map((n) => n.combatId);
  const taken = { pc: pcs.filter((m) => m.acted).length, npc: npcs.reduce((t, n) => t + (n.combatStats?.turns || []).filter(Boolean).length, 0) };
  // Turnos que ainda faltam: um elite ou campeão tem mais de um por rodada.
  const left = { pc: pcLeft.length, npc: alive.reduce((t, n) => t + (n.combatStats.turns || []).filter((x) => !x).length, 0) };
  if (!enc.first) return { side: null, pcLeft, npcLeft, taken, left };
  const other = enc.first === "pc" ? "npc" : "pc";
  const want = taken[enc.first] <= taken[other] ? enc.first : other;
  const side = left[want] ? want : left[want === "pc" ? "npc" : "pc"] ? (want === "pc" ? "npc" : "pc") : "end";
  return { side, pcLeft, npcLeft, taken, left };
}

/** A rodada em linha: de que lado é cada turno, os feitos e os que faltam, alternando. */
export function turnTrack(first, { side, taken, left }) {
  const alternate = (from, n) => {
    const rest = { ...n };
    const out = [];
    for (let at = from; rest.pc + rest.npc > 0; at = at === "pc" ? "npc" : "pc") {
      if (!rest[at]) continue;
      rest[at]--;
      out.push(at);
    }
    return out;
  };
  return { done: alternate(first, taken), next: side === "end" || !side ? [] : alternate(side, left) };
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

/** Seções de um relógio: 1 no sucesso, 2 ao passar por 3 ou mais, 3 por 6 ou mais. */
export function clockSections(roll, dl) {
  if (!beats(roll, dl)) return 0;
  const over = roll.total - dl;
  return over >= 6 ? 3 : over >= 3 ? 2 : 1;
}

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

/** Compara os soldados equivalentes com o número de PJs, e o nível de cada NPC com o do grupo. */
export function encounterDifficulty(npcs, pcs, partyLevel) {
  const list = npcs.filter((n) => n.id);
  const soldiers = list.reduce((t, n) => t + soldiersOf(n.rank), 0);
  const step = soldiers ? Math.max(0, Math.min(4, soldiers - pcs + 2)) : 0;
  const kinds = [...new Map(list.map((n) => [n.id, n])).values()].map((n) => {
    const over = (Number(n.lvl) || 5) - partyLevel;
    const [tone, text] = over < 0 ? ["low", "provavelmente fraco demais"] : over <= 5 ? ["ok", "na medida, luta fácil"] : over <= 10 ? ["high", "desafiador"] : ["max", "provavelmente forte demais"];
    return { id: n.id, name: n.name, lvl: Number(n.lvl) || 5, count: list.filter((x) => x.id === n.id).length, soldiers: soldiersOf(n.rank), tone, text };
  });
  return { soldiers, step, label: CHALLENGE[step][0], hint: CHALLENGE[step][1], kinds };
}
