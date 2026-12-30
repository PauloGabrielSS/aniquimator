import { describe, expect, it } from "vitest";
import { skillCost } from "../../src/libs/skillCost";
import { dishCombos, tasteId } from "../../src/libs/gourmetCook";

describe("custo da habilidade pelo texto", () => {
  it("fixo, por NH e com limite", () => {
    expect(skillCost("Você pode usar uma ação e gastar 5 PM para provocar", 2)).toEqual({ stat: "mp", n: 5, upTo: false });
    expect(skillCost("você pode gastar até 【NH × 5】 Pontos de Mana", 3)).toEqual({ stat: "mp", n: 15, upTo: true });
    expect(skillCost("gastar até 【10 + (NH × 5)】Pontos de Mana", 2)).toEqual({ stat: "mp", n: 20, upTo: true });
    expect(skillCost("use a ação Inventário e gaste até (NP × 2) PI", 4)).toEqual({ stat: "ip", n: 8, upTo: true });
    expect(skillCost("Use uma ação e gaste **5 PV**", 1)).toEqual({ stat: "hp", n: 5, upTo: false });
  });
  it("sem custo claro", () => {
    expect(skillCost("gastar uma quantidade de Pontos de Mana", 1)).toBeNull();
    expect(skillCost("gastar um terço de seus Pontos de Vida", 1)).toBeNull();
    expect(skillCost("", 1)).toBeNull();
  });
});

describe("combinações da iguaria", () => {
  const PT = { gourmet_taste_bitter: "Amargo", gourmet_taste_salty: "Salgado", gourmet_taste_sour: "Azedo", gourmet_taste_sweet: "Doce", gourmet_taste_umami: "Umami" };
  const t = (k) => PT[k] || k;
  it("cada par diferente conta uma vez", () => {
    expect(dishCombos(["bitter", "bitter", "salty"], {}, t).map((c) => c.id)).toEqual(["bitter_bitter", "bitter_salty"]);
  });
  it("acha a receita gravada com os sabores em português", () => {
    const spell = { cookbookEffects: { doce_salgado: { taste1: "doce", taste2: "salgado", effect: "Recupera 40 PV" } } };
    const [c] = dishCombos([tasteId("Salgado", t), tasteId("doce", t)], spell, t);
    expect(c).toMatchObject({ key: "doce_salgado", entry: { effect: "Recupera 40 PV" } });
  });
});
