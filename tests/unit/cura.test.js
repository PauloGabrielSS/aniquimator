import { describe, expect, it } from "vitest";
import { applyHeal, healFrom, onlyHeals, undoHeal, withGiverBonus } from "@/libs/healing";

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
  it("tira as condições que o texto manda, sem escolha", () => {
    expect(healFrom("Escolha até três criaturas: cada uma delas recupera 50 Pontos de Vida e também recupera todas as condições.")).toMatchObject({ hp: 50, conds: expect.arrayContaining(["slow", "poisoned"]) });
    expect(healFrom("Qualquer número de criaturas que você possa ver perde a condição envenenada e recupera **40 PV**.")).toEqual({ hp: 40, conds: ["poisoned"] });
    expect(healFrom("Uma criatura se recupera de uma condição.")).toBeNull();
  });
  it("soma os bônus de itens de quem cura e de quem recebe", () => {
    const item = (quality) => ({ isEquipped: true, quality });
    const healer = { accessories: [item("Seus feitiços que recuperam PV recuperam **+5 PV**.")] };
    expect(withGiverBonus({ hp: 40 }, healer, "spell")).toEqual({ hp: 45 });
    expect(withGiverBonus({ hp: 40 }, healer, "potion")).toEqual({ hp: 40 });
    const target = { stats: { hp: { current: 0, max: 100 } }, shields: [item("Sempre que recuperar PV, recupere **+5 PV**.")], statuses: { slow: true } };
    const done = applyHeal(target, { hp: 40, conds: ["slow", "weak"] });
    expect(done.gain).toEqual({ hp: 45 });
    expect(done.cleared).toEqual(["slow"]);
    expect(undoHeal(done.player, done).statuses.slow).toBe(true);
  });
  it("não passa do máximo", () => {
    const { player, gain } = applyHeal({ stats: { hp: { current: 30, max: 50 }, mp: { current: 10, max: 10 } } }, { hp: 40, mp: 5 });
    expect(player.stats.hp.current).toBe(50);
    expect(gain).toEqual({ hp: 20, mp: 0 });
    expect(onlyHeals("Cada alvo recupera 40 PV.")).toBe(true);
    expect(onlyHeals("Recuperam 40 PV e se curam de todas as condições.")).toBe(true);
    expect(onlyHeals("Recuperam 40 PV e ganham resistência a fogo.")).toBe(false);
  });
});
