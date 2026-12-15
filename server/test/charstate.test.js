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
