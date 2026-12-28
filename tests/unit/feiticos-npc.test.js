import { expect, it } from "vitest";
import { spellbook, spellChoices, chooseSpell, spellCostText, SPELL_SOURCES } from "../../src/libs/npcSpellbook";
import { npcSpellDamage } from "../../src/libs/combat";

const by = (name) => spellbook.find((s) => s.name === name);
it("tem as quatro listas do Livro Básico, inteiras e em português", () => {
  expect(SPELL_SOURCES.map(([id]) => spellbook.filter((s) => s.source === id).length)).toEqual([15, 13, 12, 13]);
  spellbook.forEach((s) => expect(`${s.effect}${s.target}${s.duration}`).not.toMatch(/_desc|undefined|creature|Instantaneous|Scene/));
});
it("custo, tipo de dano e o que não causa dano", () => {
  expect(["Fulgur", "Devastação", "Apostar"].map((n) => spellCostText(by(n)))).toEqual(["10 PM por alvo", "30 PM", "10 ou 20 PM"]);
  const type = Object.fromEntries(spellbook.filter((s) => s.source !== "npc" && s.damage != null).map((s) => [s.name, s.damagetype]));
  expect(type).toEqual({ Clarão: "fire", Fulgur: "bolt", Glacies: "ice", Iceberg: "ice", Ignis: "fire", Pedregulho: "earth", Raio: "bolt", Terra: "earth", Ventus: "wind", "Drenar Vigor": "dark", Umbra: "dark", Lux: "light" });
  // Drenar Espírito tira PM: não pode virar dano em PV no combate.
  expect(by("Drenar Espírito").damagetype).toBe("nodmg");
  expect(npcSpellDamage(by("Drenar Espírito"), {}, 8).damage).toBeUndefined();
});
it("as escolhas entram no texto", () => {
  const s = by("Sopro Amaldiçoado");
  expect(spellChoices(s)).toEqual({ type: true, status: { count: 1, list: ["atordoado", "abalado", "lento", "fraco"] } });
  const done = chooseSpell(s, { type: "ice", typeName: "gelo", status: ["lento"] });
  expect(done.damagetype).toBe("ice");
  expect(done.effect).toBe("O alvo sofre **【RA + 15】** de dano **de gelo** e fica **lento**.");
  expect(chooseSpell(by("Ultramaldição"), { status: ["lento"] }).effect).toMatch(/escolha dois/);
  expect(chooseSpell(by("Ultramaldição"), { status: ["lento", "fraco"] }).effect).toBe("O alvo fica **lento** e **fraco**.");
  expect(spellbook.filter((x) => x.source === "npc" && x.damage != null).every((x) => spellChoices(x).type)).toBe(true);
});
