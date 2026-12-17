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
