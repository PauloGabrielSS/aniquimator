import { describe, expect, it } from "vitest";
import { applyHeal, healFrom, onlyHeals } from "@/libs/healing";

describe("cura pelo texto", () => {
  it("lê o valor e o aumento por nível", () => {
    const t = "Você revigora seus companheiros. Cada alvo recupera 40 PV. Essa quantidade aumenta para 50 PV se você estiver no nível 20 ou superior, ou para 60 PV se você estiver no nível 40 ou superior.";
    expect(healFrom(t, { level: 5 })).toEqual({ hp: 40 });
    expect(healFrom(t, { level: 25 })).toEqual({ hp: 50 });
    expect(healFrom(t, { level: 45 })).toEqual({ hp: 60 });
    const a = "Você e cada aliado na cena recuperam **30 PV** (**40** no 20º nível; **50** no 40º).";
    expect(healFrom(a, { level: 20 })).toEqual({ hp: 40 });
    expect(healFrom("Cada alvo recupera 40 Pontos de Mana. Essa quantidade aumenta para 50 se você for **nível 30 ou superior**.", { level: 30 })).toEqual({ mp: 50 });
  });
  it("lê PV e PM juntos, fórmulas com NH e a Chuva de Poções", () => {
    expect(healFrom("recupera 50 PV e 50 PM")).toEqual({ hp: 50, mp: 50 });
    expect(healFrom("Essa criatura recupera 【NH × 5】 Pontos de Vida.", { sl: 3 })).toEqual({ hp: 15 });
    expect(healFrom("O alvo recupera 30 Pontos de Vida. (Chuva de Poções: metade da cura para cada criatura)")).toEqual({ hp: 15 });
  });
  it("não cura sozinho o que depende de gatilho, condição ou escolha", () => {
    for (const t of [
      "Quando você recuperar PV, você recupera 5 Pontos de Vida extra.",
      "No final do seu turno, você recupera 10 PV.",
      "Se estiver em crise, o alvo recupera 20 PV.",
      "Você recupera 5 PV ou 5 PM.",
      "Depois, você recupera PV igual à metade dos PV que ele perdeu.",
    ])
      expect(healFrom(t)).toBeNull();
  });
  it("não passa do máximo", () => {
    const { stats, gain } = applyHeal({ hp: { current: 30, max: 50 }, mp: { current: 10, max: 10 } }, { hp: 40, mp: 5 });
    expect(stats.hp.current).toBe(50);
    expect(gain).toEqual({ hp: 20, mp: 0 });
    expect(onlyHeals("Cada alvo recupera 40 PV.")).toBe(true);
    expect(onlyHeals("Recuperam 40 PV e se curam de todas as condições.")).toBe(false);
  });
});
