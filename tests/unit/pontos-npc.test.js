import { describe, expect, it } from "vitest";
import { skillChange } from "../../src/libs/skillChange";

const d = (gains, costs) => ({ gains, costs, avail: gains.reduce((s, [, v]) => s + v, 0), used: costs.reduce((s, [, v]) => s + v, 0) });

describe("aviso de mudança nos pontos de habilidade", () => {
  const base = d([["Espécie", 4]], [["Magias", 1]]);
  it("gastar, devolver e ganhar", () => {
    expect(skillChange(base, d([["Espécie", 4]], [["Magias", 1], ["Iniciativa extra", 1]]))).toEqual({ delta: -1, label: "Iniciativa extra" });
    expect(skillChange(base, d([["Espécie", 4]], []))).toEqual({ delta: 1, label: "Magias" });
    expect(skillChange(base, d([["Espécie", 4], ["Nível", 2]], [["Magias", 1]]))).toEqual({ delta: 2, label: "Nível" });
  });
  it("sem mudança não avisa, e várias viram uma linha só", () => {
    expect(skillChange(base, base)).toBeNull();
    expect(skillChange(base, d([["Espécie", 2]], [["Magias", 2]]))).toEqual({ delta: -3, label: "Espécie e mais 1" });
  });
});
