import { describe, expect, it } from "vitest";
import { attributeBalance, balanceAttributes } from "../../src/libs/npcLevel";

const npc = (lvl, a, rank = "soldier") => ({ lvl, rank, attributes: { dexterity: a[0], insight: a[1], might: a[2], will: a[3] } });
const missing = (...x) => attributeBalance(npc(...x)).missing;

describe("aumentos de atributo pelo nível", () => {
  it("os perfis iniciais estão certos até o nível 19", () => {
    for (const p of [[8, 8, 8, 8], [10, 8, 8, 6], [10, 10, 6, 6], [12, 8, 6, 6]]) expect(missing(15, p)).toBe(0);
  });
  it("falta um a cada 20 níveis, e o que passa aparece negativo", () => {
    expect(missing(20, [8, 8, 8, 8])).toBe(1);
    expect(missing(40, [10, 8, 8, 8])).toBe(1);
    expect(missing(60, [12, 8, 6, 12])).toBe(0);
    expect(missing(5, [12, 8, 6, 12])).toBe(-3);
    expect(missing(5, [8, 8, 8, 8], "companion")).toBe(0);
    expect(missing(60, [8, 8, 8, 8], "groupvehicle")).toBe(0);
  });
  it("deixar livre dispensa a regra", () => {
    expect(attributeBalance({ ...npc(55, [10, 10, 10, 12]), extra: { freeAttrs: true } }).missing).toBe(0);
    expect(missing(55, [10, 10, 10, 12])).toBe(-3);
  });
  it("ajustar resolve os dois casos", () => {
    for (const n of [npc(60, [8, 8, 8, 8]), npc(5, [12, 8, 6, 12]), npc(40, [12, 12, 6, 6])]) expect(attributeBalance({ ...n, attributes: balanceAttributes(n) }).missing).toBe(0);
  });
});
