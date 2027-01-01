import { describe, expect, it } from "vitest";
import { withClassPowers } from "@/libs/classPowers";

const carteador = (lvl) => ({ classes: [{ name: "Ace of Cards", lvl: 1, benefits: { spellClasses: ["deck"] }, skills: [{ skillName: "Magic Cards", currentLvl: lvl }], spells: [] }] });

describe("painéis que a classe já traz", () => {
  it("cria o baralho quando a habilidade é aprendida, uma vez só", () => {
    const p = withClassPowers(carteador(1));
    expect(p.classes[0].spells.map((s) => s.spellType)).toEqual(["deck"]);
    expect(p.classes[0].spells[0].cardsInDeck).toBe(30);
    expect(withClassPowers(p)).toBe(p);
  });
  it("não cria sem a habilidade", () => {
    const p = carteador(0);
    expect(withClassPowers(p)).toBe(p);
  });
  it("não adivinha engenhocas", () => {
    const p = { classes: [{ name: "Tinkerer", lvl: 3, benefits: { spellClasses: ["tinkerer-alchemy", "default"] }, skills: [], spells: [] }] };
    expect(withClassPowers(p)).toBe(p);
  });
});
