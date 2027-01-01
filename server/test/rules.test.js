import test from "node:test";
import assert from "node:assert/strict";
import { RULE_DEFAULTS, cleanRules, fullRules } from "../src/rules.js";
import { cleanBattle } from "../src/battles.js";

test("regras: ausentes usam o padrão, e os sistemas da ficha começam ligados", () => {
  const r = fullRules({ blitz: true, camp: false, invente: true });
  assert.equal(r.blitz, true);
  assert.equal(r.camp, false);
  assert.equal(r.quirks, true);
  assert.equal(r.technospheres, false); // só com a liberação do mestre
  assert.equal(r.superiority, false);
  assert.equal("invente" in r, false);
  assert.deepEqual(fullRules(null), { ...RULE_DEFAULTS, last: { embodiment: [], mvp: [] } });
});

test("regras: só entram chaves conhecidas e identificações válidas", () => {
  assert.deepEqual(cleanRules({ mvp: true, blitz: "sim", x: true }), { mvp: true });
  assert.deepEqual(cleanRules({ last: { mvp: ["c1", "<b>"], outro: ["c2"] } }), { last: { embodiment: [], mvp: ["c1"] } });
  assert.deepEqual(cleanRules("x"), {});
});

test("combate: superioridade fica entre -5 e 5 e só aparece com a regra", () => {
  assert.equal(cleanBattle({}).superiority, undefined);
  assert.equal(cleanBattle({ superiority: 9 }).superiority, 5);
  assert.equal(cleanBattle({ superiority: -3 }).superiority, -3);
  assert.equal(cleanBattle({ surprise: "pc" }).surprise, "pc");
  assert.equal(cleanBattle({ surprise: "x" }).surprise, undefined);
});

test("livros da mesa: todos valem até o mestre tirar", () => {
  assert.equal(fullRules(null).bookCodex, true);
  assert.equal(fullRules(cleanRules({ bookCodex: false })).bookCodex, false);
});
