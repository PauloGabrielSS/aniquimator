import { describe, expect, it } from "vitest";
import { calcUsedSkillsFromStatusImmunity as cost } from "../../src/libs/npcs";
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

describe("imunidade a condições cobrada pela seleção", () => {
  const npc = (species, ...ks) => ({ species, extra: { statusImmunity: 3 }, immunities: Object.fromEntries(ks.map((k) => [k, true])) });
  it("um ponto a cada duas, sem contar as da espécie nem o campo antigo", () => {
    expect(cost(npc("Beast"))).toBe(0);
    expect(cost(npc("Beast", "slow"))).toBe(1);
    expect(cost(npc("Beast", "slow", "weak"))).toBe(1);
    expect(cost(npc("Beast", "slow", "weak", "shaken"))).toBe(2);
    expect(cost(npc("Undead", "poisoned"))).toBe(0);
    expect(cost(npc("Plant", "dazed", "shaken", "enraged", "slow"))).toBe(1);
  });
});
