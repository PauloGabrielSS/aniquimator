import { describe, expect, it } from "vitest";
import { spellDamageOf, spellPreview } from "../../src/libs/spellCost";

const heal = "Cada alvo recupera **40 PV**. Essa quantidade aumenta para **50 PV** se você estiver no **nível 20** ou superior, ou para **60 PV** se você estiver no **nível 40** ou superior.";

describe("prévia do feitiço na ilha", () => {
  it("cura no valor do nível", () => {
    expect(spellPreview({}, heal, { lvl: 5 }).text).toBe("cura 40 PV");
    expect(spellPreview({}, heal, { lvl: 20 }).text).toBe("cura 50 PV");
    expect(spellPreview({}, heal, { lvl: 45 }).text).toBe("cura 60 PV");
  });
  it("dano com o tipo", () => {
    expect(spellPreview({ isOffensive: true }, "sofre 【RA + 15】 dano de **fogo**", { lvl: 5 })).toMatchObject({ text: "RA + 15", type: "fire" });
  });
  it("tirar PM não é dano", () => {
    const text = "O alvo perde 【RA + 15】 Pontos de Mana.";
    expect(spellDamageOf({ isOffensive: true }, text, 8, {})).toMatchObject({ damage: undefined, mpLoss: 23 });
    expect(spellPreview({ isOffensive: true }, text, {}).text).toBe("tira RA + 15 PM");
  });
});
