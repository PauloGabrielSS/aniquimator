import { expect, it } from "vitest";
import { npcLabel } from "../../src/libs/combat";
import { battleSnapshot } from "../../src/libs/liveBattle";
import { fixNpc } from "../../src/libs/npcShape";

it("quem saiu do combate não derruba a tela", () => {
  expect(npcLabel(undefined)).toBe("NPC");
});
it("NPC incompleto entra no retrato da mesa, estudado ou não", () => {
  const npc = { ...fixNpc({ id: "w", name: "Vulto", attacks: [{ name: "Toque", special: "gela" }], spells: null }), combatId: "w-1", combatStats: { known: 3 } };
  const snap = battleSnapshot({ party: [], selectedNPCs: [] }, [npc], { groupId: "g" }, null);
  expect(snap.npcs[0].known.attacks[0].text).toBe("gela");
  expect(snap.npcs[0].state).toBe("ok");
});
