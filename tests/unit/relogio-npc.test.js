import { expect, it } from "vitest";
import { clockText, findMoveClock, isFull, moveClock, moveKey, newMoveClock, ownedBy, roundClocks } from "../../src/libs/npcClocks";
import { npcOptions } from "../../src/libs/enemyTurn";

it("relógio de feitiços e ações do NPC", () => {
  const rugido = { name: "Rugido", clock: { sections: 4, round: 1 } };
  const npc = { combatId: "n1", name: "Dragão", combatStats: { currentMp: 50 }, spells: [{ name: "Sopro", mp: 10, clock: { sections: 6, round: 0 } }], actions: [rugido, { name: "Voar" }] };
  expect(moveClock({ clock: null })).toBe(null);
  expect(clockText(rugido)).toBe("relógio de 4, +1 por rodada");
  const key = moveKey(npc, "actions", rugido, 0);
  const c = newMoveClock(npc, key, rugido, "x");
  expect(c).toMatchObject({ name: "Rugido (Dragão)", sections: 4, auto: { round: 1 } });
  expect(c.public).toBeUndefined();
  expect(newMoveClock({ ...npc, combatStats: { anon: "Sombra" } }, key, rugido, "x").name).toBe("Rugido (Sombra)");
  expect(ownedBy(c, "n1")).toBe(true);
  expect(ownedBy(c, "n")).toBe(false);
  const short = (clocks) => npcOptions(npc, {}, clocks).map((o) => [o.name, o.short]);
  expect(short([])).toEqual([["Sopro", true], ["Rugido", true]]);
  const full = { ...c, state: Array(4).fill(true) };
  expect(isFull(findMoveClock([full], key))).toBe(true);
  expect(short([full])).toEqual([["Sopro", true], ["Rugido", false]]);
  // Só o que enche por rodada nasce sozinho, uma vez, e não o de quem está escondido.
  expect(roundClocks([npc], [], 9, () => "y").map((x) => x.name)).toEqual(["Rugido (Dragão)"]);
  expect(roundClocks([npc], [c], 9, () => "y")).toEqual([]);
  expect(roundClocks([{ ...npc, combatStats: { hidden: true } }], [], 9, () => "y")).toEqual([]);
});
