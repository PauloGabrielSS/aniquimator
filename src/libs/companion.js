// Companheiro Fiel (Andarilho) na luta. O NPC fica guardado na classe; o estado
// dele (na luta, PV, PM e condições) fica em `ficha.companionCombat`, para o
// jogador e o mestre mexerem no mesmo lugar.
import { NPC_STATUS } from "./combat";
import { calcDamage, calcHP, calcMP, calcMagic, calcPrecision } from "./npcs";

export const COMPANION_CONDS = NPC_STATUS.map(([key, name]) => [key.toLowerCase(), name]);

/** Tudo do companheiro, ou null se a ficha não tem um. */
export function companionOf(player) {
  const level = Math.max(0, ...(player?.classes || []).flatMap((c) => c.skills || []).map((s) => (s?.specialSkill === "Faithful Companion" ? Number(s.currentLvl) || 0 : 0)));
  const base = (player?.classes || []).find((c) => c.companion)?.companion;
  if (!level || !base) return null;
  const state = player.companionCombat || {};
  const conds = state.conds || [];
  // Os números vêm do NH e do nível de agora, não dos que valiam quando ele foi escolhido.
  const npc = {
    ...base,
    attributes: base.attributes || { dexterity: 8, insight: 8, might: 8, will: 8 },
    lvl: Number(base.lvl) || 5,
    rank: "companion",
    companionlvl: level,
    companionpclvl: Number(player.lvl) || 5,
    combatStats: { statusEffects: NPC_STATUS.map(([k]) => k).filter((k) => conds.includes(k.toLowerCase())) },
  };
  const maxHp = calcHP(npc);
  const maxMp = calcMP(npc);
  return { npc, level, on: !!state.on, conds, maxHp, maxMp, crisisHp: Math.floor(maxHp / 2), hp: Math.min(state.hp ?? maxHp, maxHp), mp: Math.min(state.mp ?? maxMp, maxMp) };
}

/** Novo `companionCombat`. O nome e os máximos vão junto: o resumo do grupo lê daqui. */
export function companionState(player, patch) {
  const c = companionOf(player);
  if (!c) return player?.companionCombat;
  const next = { on: c.on, hp: c.hp, mp: c.mp, conds: c.conds, ...patch };
  return { ...next, hp: Math.max(0, Math.min(c.maxHp, next.hp)), mp: Math.max(0, Math.min(c.maxMp, next.mp)), name: String(c.npc.name || "Companheiro").slice(0, 80), maxHp: c.maxHp };
}

/** Ataques básicos e feitiços prontos para rolar. */
export function companionMoves({ npc }) {
  const atk = (a, w) => ({ kind: "attack", name: a.name || w?.name || "Ataque", a1: w ? w.att1 : a.attr1, a2: w ? w.att2 : a.attr2, far: (w || a).range === "distance", bonus: calcPrecision(a, npc), damage: (a.type || w?.type) === "nodmg" ? null : calcDamage(a, npc), type: a.type || w?.type, text: (a.special || []).join(" "), vs: "def" });
  return [
    ...(npc.attacks || []).map((a) => atk(a)),
    ...(npc.weaponattacks || []).map((a) => atk(a, a.weapon || {})),
    ...(npc.spells || []).map((s) => ({ kind: "spell", name: s.name || "Feitiço", offensive: s.type === "offensive", a1: s.attr1, a2: s.attr2, bonus: calcMagic(npc), mp: Number(s.mp) || 0, text: s.effect || "", vs: "mdef" })),
  ];
}

/** Fim de cena: quem tinha fugido volta com os PV de crise. Descanso: volta inteiro. */
export function companionMoment(player, kind) {
  const c = player?.companionCombat && companionOf(player);
  if (!c || kind === "turn") return player?.companionCombat;
  if (kind === "rest") return companionState(player, { hp: c.maxHp, mp: c.maxMp, conds: [] });
  return c.hp > 0 ? player.companionCombat : companionState(player, { hp: c.crisisHp });
}
