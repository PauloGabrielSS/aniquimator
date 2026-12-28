import { describe, expect, it } from "vitest";
import * as N from "../../src/libs/npcs";
import { npcSpellDamage } from "../../src/libs/combat";
import { levelNpc } from "../../src/libs/npcLevel";
import { afterStep, routineAt, routineMoves, routineSteps } from "../../src/libs/npcRoutine";
import { withNpcs, blankEncounter } from "../../src/libs/encounters";
import { readyId } from "../../src/libs/npcClocks";
import { magnet } from "../../src/components/npc/pickers/LevelPicker";

const npc = (o) => ({ lvl: 10, rank: "soldier", species: "Beast", attributes: { dexterity: 8, insight: 8, might: 8, will: 8 }, affinities: {}, extra: {}, attacks: [], ...o });
const costs = (o) => N.calcUsedSkills(npc(o));
const vuln = (o) => N.calcAvailableSkillsFromVulnerabilities(npc(o));
const undead = { dark: "im", poison: "im", light: "vu" };

describe("afinidades (p. 303 a 307)", () => {
  it("custos comuns", () => {
    expect(costs({ affinities: { fire: "rs" } })).toBe(0.5);
    expect(costs({ affinities: { fire: "im" } })).toBe(1);
    expect(costs({ affinities: { fire: "ab" } })).toBe(1.5);
    expect(vuln({ affinities: { physical: "vu", ice: "vu" } })).toBe(3);
  });
  it("o que a espécie dá é grátis, e absorver em cima custa 1", () => {
    expect(costs({ species: "Undead", affinities: undead })).toBe(0);
    expect(vuln({ species: "Undead", affinities: undead })).toBe(0);
    expect(costs({ species: "Undead", affinities: { ...undead, dark: "ab" } })).toBe(1);
    expect(costs({ species: "Construct", affinities: { poison: "im", earth: "rs" } })).toBe(0);
    expect(costs({ species: "Construct", affinities: { poison: "im", earth: "ab" } })).toBe(1);
    expect(costs({ species: "Construct", affinities: { poison: "im", earth: "im" } })).toBe(1);
    expect(costs({ species: "Demon", affinities: { fire: "rs", ice: "rs", dark: "rs" } })).toBe(0.5);
    expect(costs({ species: "Elemental", affinities: { poison: "im", fire: "im", ice: "im" } })).toBe(1);
  });
  it("tirar a fraqueza da espécie custa meio ponto", () => {
    expect(costs({ species: "Undead", affinities: { dark: "im", poison: "im" } })).toBe(0.5);
    expect(costs({ species: "Plant" })).toBe(0.5);
    expect(costs({ species: "Plant", affinities: { fire: "vu" } })).toBe(0);
    expect(vuln({ species: "Plant", affinities: { fire: "vu", earth: "vu" } })).toBe(1);
  });
});

it("dano dos feitiços sobe com o nível, sem mexer nos antigos", () => {
  const s = { type: "offensive", damage: 10, damagetype: "fire" };
  const up = (x) => npcSpellDamage(levelNpc(npc({ spells: [x] }), 40, ["might", "will"]).spells[0], { lvl: 40 }, 0).damage;
  expect(up(s)).toBe(10);
  expect(up({ ...s, levelDmg: true })).toBe(20);
  expect(up({ ...s, levelDmg: true, extraDamage: true })).toBe(25);
  expect(npcSpellDamage({ effect: "O alvo sofre **【RA + 10】** de dano.", damagetype: "ice", levelDmg: true }, { lvl: 20 }, 6)).toEqual({ damage: 21, type: "ice" });
  expect(npcSpellDamage({ effect: "Cura." , levelDmg: true }, { lvl: 20 }, 6).damage).toBeUndefined();
  expect(costs({ spells: [s, { ...s, extraDamage: true }] })).toBe(2);
});

it("acessório e testes opostos", () => {
  expect(costs({ accessory: { name: "Anel" } })).toBe(1);
  expect(costs({ species: "Humanoid", accessory: { name: "Anel" } })).toBe(0);
  expect(N.calcDef(npc({ accessory: { name: "x", defModifier: 1 } }))).toBe(1);
  expect(costs({ extra: { opposed: true } })).toBe(1);
});

it("rotina fixa", () => {
  const n = npc({ combatId: "c", attacks: [{ name: "Garra", special: [] }], spells: [{ name: "Sopro", clock: { sections: 4, round: 0 } }], routine: ["attacks|Garra", "spells|Sopro", "attacks|Sumiu", "attacks|Garra"], combatStats: { stepAt: 1 } });
  expect(routineMoves(n).map((m) => m.id)).toEqual(["a0", "s0"]);
  expect(routineSteps(n).map((m) => m.name)).toEqual(["Garra", "Sopro", "Garra"]);
  expect(routineAt(n)).toBe(1);
  expect(afterStep(n, "attacks|Garra")).toBe(null);
  expect(afterStep(n, "spells|Sopro")).toBe(2);
  expect(afterStep({ ...n, combatStats: { stepAt: 2 } }, "attacks|Garra")).toBe(0);
  expect(routineSteps({ ...n, combatStats: { steps: [] } })).toEqual([]);
  expect(readyId(n, "c|spells|Sopro")).toBe("s0");
});

it("levar para o combate", () => {
  const e = withNpcs({ id: "e", ...blankEncounter(" X "), live: { groupId: "g" } }, npc({ id: "n" }), 3);
  expect(e.id).toBeUndefined();
  expect(e.selectedNPCs).toHaveLength(3);
  expect(new Set(e.selectedNPCs.map((r) => r.combatId)).size).toBe(3);
  expect(e.selectedNPCs[0].combatStats.hidden).toBe(true);
  expect(withNpcs({ ...e, selectedNPCs: Array(29).fill({}) }, npc({ id: "n" }), 5).selectedNPCs).toHaveLength(30);
});

it("ímã da barra de nível: parado no nível, contínuo no meio", () => {
  expect(magnet(3)).toBe(3);
  expect(Math.abs(magnet(3.2) - 3)).toBeLessThan(0.06);
  expect(magnet(3.4999)).toBeCloseTo(magnet(3.5001), 2);
  for (let x = 0; x < 11; x += 0.01) expect(magnet(x + 0.01)).toBeGreaterThanOrEqual(magnet(x));
});
