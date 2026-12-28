import { expect, it } from "vitest";
import { calcAvailableSkillsFromRank, calcHP, calcInit, calcMP, championOf } from "../../src/libs/npcs";
import { rankSummary, turnCount } from "../../src/libs/combat";
import { rankLook } from "../../src/libs/npcLook";

const npc = (rank) => ({ lvl: 10, rank, attributes: { dexterity: 8, insight: 8, might: 8, will: 8 } });
it("as patentes do livro continuam iguais", () => {
  const row = (r) => [calcHP(npc(r)), calcMP(npc(r)), calcInit(npc(r)), calcAvailableSkillsFromRank(npc(r)), turnCount(r)];
  expect(row("soldier")).toEqual([60, 50, 8, 0, 1]);
  expect(row("elite")).toEqual([120, 50, 10, 1, 2]);
  expect(row("champion1")).toEqual([60, 100, 9, 1, 1]);
  expect(row("champion6")).toEqual([360, 100, 14, 6, 6]);
  expect(row("groupvehicle")).toEqual([60, 50, 0, 3, 1]);
});
it("campeão passa de 6 e para em 10", () => {
  expect([calcHP(npc("champion10")), calcInit(npc("champion10")), turnCount("champion10")]).toEqual([600, 18, 10]);
  expect(rankSummary("champion10")).toMatch(/^10 turnos · PV ×10/);
  expect(rankLook("champion10").id).toBe("champion");
  expect([championOf("champion99"), championOf("elite"), championOf()]).toEqual([10, 0, 0]);
});
