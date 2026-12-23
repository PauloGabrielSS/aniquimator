import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize, createCharStates } from "../src/charstate.js";

test("resume condições, efeitos em si, símbolos e dança", () => {
  const s = summarize({
    statuses: { slow: true, weak: false, dexUp: true },
    selfEffects: [{ title: "Aura", kind: "spell", duration: "Cena" }],
    classes: [
      { spells: [{ spellType: "symbol", active: [{ name: "Symbol of Fortune", how: "self" }, { name: "x", how: "ally" }] }, { activeDance: { name: "Bravura" } }] },
    ],
  });
  assert.deepEqual(s.c, ["slow", "dexUp"]);
  assert.equal(s.s.length, 3);
  assert.equal(s.s[1].k, "symbol");
  assert.equal(s.s[2].k, "dance");
});

test("estado por grupo", () => {
  const cs = createCharStates();
  cs.put("a", "u1", { groups: ["g1"], statuses: { slow: true } });
  cs.put("b", "u2", { groups: ["g2"] });
  assert.deepEqual(cs.ofGroup("g1").map((x) => x.id), ["a"]);
  cs.put("a", "u1", { groups: [] });
  assert.equal(cs.ofGroup("g1").length, 0);
});

test("aumentos e diminuições em passos", () => {
  const s = summarize({ statuses: { dexUp: true, migUp: -2, wlpUp: 5, insUp: false } });
  assert.deepEqual(s.b, { dexUp: 1, migUp: -2, wlpUp: 3 });
  assert.deepEqual(s.c, ["dexUp", "migUp", "wlpUp"]);
});

test("companheiro na luta: nome e PV, só quando está nela", () => {
  const pet = { on: true, name: "Lobo", hp: 12, maxHp: 30, mp: 5 };
  assert.deepEqual(summarize({ companionCombat: pet }).p, { n: "Lobo", hp: [12, 30] });
  assert.equal(summarize({ companionCombat: { ...pet, on: false } }).p, undefined);
});

test("terioformas ativas viram status", () => {
  const s = summarize({ classes: [{ spells: [{ spellType: "therioform", activeForms: [{ name: "mutant_therioform_amphibia", description: "x" }, { name: "mutant_therioform_custom_name", customName: "Garra", description: "Corta" }] }] }] });
  assert.deepEqual(JSON.parse(JSON.stringify(s.s)), [
    { k: "therio", t: "mutant_therioform_amphibia", n: "mutant_therioform_amphibia" },
    { k: "therio", t: "Garra", n: "mutant_therioform_custom_name", x: "Corta" },
  ]);
});

test("humor fica de fora quando a ficha pede (sheetPrefs.hideMood)", async () => {
  const { summarize } = await import("../src/charstate.js");
  const mood = { emoji: "😀", label: "Feliz" };
  assert.ok(summarize({ mood }).m);
  assert.equal(summarize({ mood, sheetPrefs: { hideMood: true } }).m, undefined);
});
