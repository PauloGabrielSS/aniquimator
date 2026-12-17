// O que os jogadores recebem de um combate aberto para a mesa. Só sai daqui o
// que o mestre liberou: nada de PM, ficha, notas, Pontos Ultima ou NPC escondido.
import { calcHP } from "./npcs";

export const HEALTH = { ok: "Ileso", hurt: "Ferido", crisis: "Em crise", down: "Caído" };

export function healthOf(current, max) {
  if (current <= 0) return "down";
  if (current <= Math.floor(max / 2)) return "crisis";
  return current < max ? "hurt" : "ok";
}

/** live = { groupId, title, showHp, showConds } */
export function battleSnapshot(enc, npcs, live) {
  const turn = enc.turn?.pc || npcs.some((n) => n.combatId === enc.turn?.npc && n.id && !n.combatStats.hidden) ? enc.turn : undefined;
  return {
    turn,
    title: live.title || "Combate",
    round: enc.round || 1,
    showHp: !!live.showHp,
    npcs: npcs
      .filter((n) => n.id && !n.combatStats.hidden)
      .map((n) => {
        const max = calcHP(n);
        const hp = n.combatStats.currentHp ?? max;
        return {
          key: n.combatId,
          npcId: n.id,
          name: n.name || "Sem nome",
          note: n.combatStats.combatNotes || "",
          state: healthOf(hp, max),
          ...(live.showHp && { hp: [hp, max] }),
          conds: live.showConds === false ? [] : (n.combatStats.statusEffects || []).map((s) => s.toLowerCase()),
          turns: n.combatStats.turns || [],
        };
      }),
    clocks: (enc.clocks || []).filter((c) => c.public).map((c) => ({ name: c.name, sections: c.sections, filled: (c.state || []).filter(Boolean).length })),
    party: (enc.party || []).filter((m) => m.groupId === live.groupId).map((m) => ({ id: m.id, acted: !!m.acted })),
  };
}
