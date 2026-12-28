import { describe, expect, it } from "vitest";
import { applyLevelUp, attributesToPick, newSheetClass, playerAttributeBalance } from "../../src/libs/levelUp";
import { equipDiff } from "../../src/libs/equipCompare";
import { withMaxStats } from "../../src/libs/playerDerived";
import classList from "../../src/libs/classes";

const skills = () => [{ skillName: "Fortress", specialSkill: "Fortress", currentLvl: 1, maxLvl: 5 }];
const pc = (over = {}) =>
  withMaxStats({
    lvl: 19,
    info: { exp: 12, identity: "a" },
    attributes: { dexterity: 8, insight: 8, might: 8, willpower: 8 },
    stats: { hp: { current: 30, max: 0 }, mp: { current: 5, max: 0 }, ip: { current: 6, max: 0 } },
    classes: [{ name: "Guardian", lvl: 9, benefits: { hpplus: 5 }, skills: skills() }],
    ...over,
  });

describe("subir de nível", () => {
  it("confere os aumentos de atributo", () => {
    expect(playerAttributeBalance(pc()).missing).toBe(0);
    expect(playerAttributeBalance(pc({ lvl: 20 })).missing).toBe(1);
    expect(playerAttributeBalance(pc({ lvl: 40 })).missing).toBe(2);
    expect(playerAttributeBalance(pc({ lvl: 40, freeAttrs: true })).missing).toBe(0);
    expect(attributesToPick(pc())).toBe(1);
    expect(attributesToPick(pc({ lvl: 12 }))).toBe(0);
    expect(attributesToPick(pc({ freeAttrs: true }))).toBe(1);
  });
  it("aplica tudo de uma vez", () => {
    const a = pc();
    expect(a.stats.hp.max).toBe(19 + 40 + 5 + 3);
    const b = applyLevelUp(a, { className: "Guardian", skill: "Fortress", heroic: { name: "X", description: "" }, attrs: ["might"], theme: "Esperança" });
    expect(b.lvl).toBe(20);
    expect(b.info).toEqual({ exp: 2, identity: "a", theme: "Esperança" });
    expect(b.classes[0]).toMatchObject({ lvl: 10, heroic: { name: "X" } });
    expect(b.stats.hp).toEqual({ current: 30, max: 20 + 50 + 5 + 6 });
    expect(a.classes[0].skills[0].currentLvl).toBe(1);
  });
  it("classe nova entra no nível 1 com o poder e não mexe no catálogo", () => {
    const src = classList.find((c) => c.skills.length > 2);
    const fresh = newSheetClass(src);
    const b = applyLevelUp(pc(), { className: src.name, newClass: fresh, skill: fresh.skills[0].skillName });
    expect(b.classes).toHaveLength(2);
    expect(b.classes[1].lvl).toBe(1);
    expect(b.classes[1].skills[0].currentLvl).toBe(1);
    expect(src.skills.every((s) => !s.currentLvl)).toBe(true);
  });
});

it("compara o equipamento", () => {
  const w = (name, damage, prec, isEquipped) => ({ name, damage, prec, melee: true, hands: 1, isEquipped });
  const a = pc({ weapons: [w("Adaga", 4, 1, true), w("Espada", 6, 1, false)] });
  const b = { ...a, weapons: [w("Adaga", 4, 1, false), w("Espada", 6, 1, true)], accessories: [{ name: "Anel", isEquipped: true, hpModifier: 5, damageMeleeModifier: 1 }] };
  expect(equipDiff(a, b)).toEqual([
    { label: "PV máx.", from: "67", to: "72", up: true },
    { label: "Dano", weapon: undefined, from: "RA + 4", to: "RA + 7", up: true },
  ]);
  expect(equipDiff(a, a)).toEqual([]);
});
