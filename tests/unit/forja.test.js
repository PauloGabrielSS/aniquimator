import { describe, expect, it } from "vitest";
import { FORGE_KINDS, forgedItem, withoutForged } from "../../src/libs/forge";

describe("Arcano da Forja", () => {
  it("arma forjada causa dano de fogo e o item anterior desaparece", () => {
    const base = FORGE_KINDS.weapon.bases.find((b) => b.type === "physical");
    const made = forgedItem("weapon", base, "Espada");
    expect(made).toMatchObject({ type: "fire", cost: 0, forged: true, name: "Espada (Forja)" });
    const p = withoutForged({ weapons: [{ name: "minha" }, made], armor: [{ forged: true }] });
    expect(p.weapons).toEqual([{ name: "minha" }]);
    expect(p.armor).toEqual([]);
  });
});
