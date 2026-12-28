// O documento de um encontro (coleção `encounters`) e a entrada de NPCs nele.
import { freshStats } from "./npcPhases";

export const MAX_NPCS = 30;

export function blankEncounter(name) {
  const now = new Date().toISOString();
  return { name: String(name || "").trim().slice(0, 200) || "Combate", round: 1, createdAt: now, updatedAt: now, clocks: [], notes: [], private: true, party: [], selectedNPCs: [] };
}

/** O encontro com `count` cópias do NPC. Com a mesa olhando, elas entram escondidas. */
export function withNpcs(enc, npc, count) {
  const { id: _id, ...rest } = enc;
  const list = rest.selectedNPCs || [];
  const n = Math.max(0, Math.min(count, MAX_NPCS - list.length));
  const stamp = Date.now();
  const added = Array.from({ length: n }, (_, i) => ({ id: npc.id, combatId: `${npc.id}-${stamp + i}`, combatStats: { ...freshStats(npc), ...(rest.live && { hidden: true }) } }));
  return { ...rest, selectedNPCs: [...list, ...added], updatedAt: new Date().toISOString() };
}
