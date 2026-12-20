import test from "node:test";
import assert from "node:assert/strict";
import { cleanClass, createClasses } from "../src/classes.js";

test("classe da mesa: só entra o que é conhecido, dentro dos limites", () => {
  assert.throws(() => cleanClass({}), /nome/);
  assert.throws(() => cleanClass({ name: "A", skills: [{ skillName: " " }] }), /habilidade/);
  assert.throws(() => cleanClass({ name: "A", skills: [{ skillName: "X" }, { skillName: "x" }] }), /mesmo nome/);
  const c = cleanClass({ name: " Cavaleiro  de Cinzas ", look: { color: "red", icon: "Guardian" }, lvl: 9, benefits: { hpplus: 999, martials: { armor: 1, melee: true }, spellClasses: ["default", "<x>"], custom: ["", "a"] }, skills: [{ skillName: "Brasa", maxLvl: 99, currentLvl: 5 }] });
  assert.equal(c.name, "Cavaleiro de Cinzas");
  assert.deepEqual(c.look, { icon: "Guardian", color: "" });
  assert.equal(c.benefits.hpplus, 50);
  assert.deepEqual(c.benefits.martials, { armor: false, shields: false, melee: true, ranged: false });
  assert.deepEqual(c.benefits.spellClasses, ["default"]);
  assert.deepEqual(c.benefits.custom, ["a"]);
  assert.deepEqual(c.skills, [{ skillName: "Brasa", maxLvl: 10, description: "", specialSkill: "" }]);
  assert.equal("lvl" in c, false);
});

test("jogador só lista as publicadas", async () => {
  const seen = [];
  const k = createClasses({ query: async (q, p) => (seen.push(p), { rows: [] }) });
  await k.list("g", false);
  await k.list("g", true);
  assert.deepEqual(seen, [["g", false], ["g", true]]);
});
