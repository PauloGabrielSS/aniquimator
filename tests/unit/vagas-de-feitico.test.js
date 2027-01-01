import { describe, expect, it } from "vitest";
import { spellSlots } from "@/libs/spellSlots";

const cls = (skill, sl, spells = []) => ({ classes: [{ name: "Elementalist", benefits: { spellClasses: ["default"] }, skills: [{ skillName: skill, currentLvl: sl }], spells }] });

describe("feitiços por aprender", () => {
  it("conta o nível da habilidade menos o que já está na ficha", () => {
    expect(spellSlots(cls("Elemental Magic", 3, [{ spellType: "default" }]))).toEqual([{ name: "Elementalist", left: 2 }]);
  });
  it("some quando as vagas acabam", () => {
    expect(spellSlots(cls("Elemental Magic", 1, [{ spellType: "default" }]))).toEqual([]);
  });
  it("o Quimerista guarda o nível + 2", () => {
    expect(spellSlots(cls("Spell Mimic", 1))[0].left).toBe(3);
  });
});
