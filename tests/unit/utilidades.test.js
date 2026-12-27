// Utilidades puras do site: contas nos campos numéricos, tradução e junção de edições.
import { describe, expect, it } from "vitest";
import { evalAmount, evalSum } from "@/lib/sumField";
import { t } from "@/translation/translate";
import { merge3, same } from "@/local-db/merge";

describe("campos com conta", () => {
  it("soma e subtrai", () => {
    expect(evalSum("12-2")).toBe(10);
    expect(evalSum(" -3 + 5 ")).toBe(2);
    expect(evalSum("3−1")).toBe(2); // sinal de menos tipográfico
    expect(evalSum("abc")).toBeNull();
    expect(evalSum("2*3")).toBeNull();
  });
  it("começando com sinal, parte do valor atual", () => {
    expect(evalAmount("+5", 10)).toBe(15);
    expect(evalAmount("-4", 10)).toBe(6);
    expect(evalAmount("7", 10)).toBe(7);
  });
});

describe("tradução", () => {
  it("devolve o pt-BR e a própria chave quando não há tradução", () => {
    expect(t("(but beast shouldn't have equipment)")).toBe("(mas feras não deveriam ter equipamento)");
    expect(t("chave que não existe")).toBe("chave que não existe");
  });
  it("troca os parâmetros {0}, {1}", () => {
    expect(t("Olá {0} e {1}", ["Ana", "Bia"])).toBe("Olá Ana e Bia");
  });
});

describe("junção de edições (dono e mestre ao mesmo tempo)", () => {
  it("cada um fica com o que só ele mudou", () => {
    const base = { name: "A", stats: { hp: 10, mp: 5 } };
    const mine = { name: "B", stats: { hp: 10, mp: 5 } };
    const theirs = { name: "A", stats: { hp: 7, mp: 5 } };
    expect(merge3(base, mine, theirs)).toEqual({ name: "B", stats: { hp: 7, mp: 5 } });
  });
  it("listas por id: item novo de um lado e removido do outro", () => {
    const base = { notes: [{ id: "1", t: "a" }, { id: "2", t: "b" }] };
    const mine = { notes: [{ id: "1", t: "a" }, { id: "2", t: "b" }, { id: "3", t: "c" }] };
    const theirs = { notes: [{ id: "1", t: "a" }] };
    expect(merge3(base, mine, theirs).notes.map((n) => n.id)).toEqual(["1", "3"]);
  });
  it("igualdade ignora a ordem das chaves", () => {
    expect(same({ a: 1, b: [1, { c: 2 }] }, { b: [1, { c: 2 }], a: 1 })).toBe(true);
  });
});
