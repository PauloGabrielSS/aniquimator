import { describe, expect, it } from "vitest";
import { fixNpc } from "../../src/libs/npcShape";
import { followRename } from "../../src/libs/npcRoutine";
import { calcInit, calcUsedSkills } from "../../src/libs/npcs";

const attributes = { dexterity: 8, insight: 8, might: 8, will: 8 };

describe("formato do NPC", () => {
  it("não mexe em NPC certo", () => {
    const npc = { name: "A", lvl: 5, attributes, attacks: [{ name: "x", special: [] }], tags: [{ name: "T" }] };
    expect(fixNpc(npc)).toBe(npc);
    expect(fixNpc(undefined)).toBe(undefined);
  });
  it("conserta o que falta e o que veio em texto, uma vez só", () => {
    const fixed = fixNpc({ lvl: "20", attributes: { dexterity: "10" }, attacks: [{ special: "Lento" }, null], spells: null, extra: { def: "2" }, tags: [{}], forms: [{ name: "F" }] });
    expect(fixed).toMatchObject({ name: "", lvl: 20, attributes: { ...attributes, dexterity: 10 }, attacks: [{ special: ["Lento"] }], spells: [], extra: { def: 2 }, tags: [], forms: [{ name: "F", lvl: 5, attributes }] });
    expect(calcInit(fixed)).toBe(9);
    expect(fixNpc(fixed)).toBe(fixed);
  });
  it("efeito em texto custa um ponto, e não um por letra", () => {
    expect(calcUsedSkills({ attacks: [{ special: "O alvo fica lento." }, {}] })).toBe(1);
  });
});

describe("rotina e nomes", () => {
  const npc = { attacks: [{ name: "Garra" }, { name: "Cauda" }], routine: ["attacks|Garra", "attacks|Cauda", "attacks|Garra"] };
  it("segue a ação renomeada", () => {
    const next = { ...npc, attacks: [{ name: "Garras" }, npc.attacks[1]] };
    expect(followRename(npc, next, "a0").routine).toEqual(["attacks|Garras", "attacks|Cauda", "attacks|Garras"]);
  });
  it("não rouba os passos de outra com o mesmo nome", () => {
    const twin = { ...npc, attacks: [{ name: "Garra" }, { name: "Garra" }] };
    const next = { ...twin, attacks: [{ name: "Unha" }, { name: "Garra" }] };
    expect(followRename(twin, next, "a0")).toBe(next);
  });
});
