import test from "node:test";
import assert from "node:assert/strict";
import { cleanBattle } from "../src/battles.js";
import { createStore } from "../src/store.js";

test("a fase do NPC só leva o identificador da ficha em uso", () => {
  const b = cleanBattle({ npcs: [{ key: "k", npcId: "n1", name: "A", form: "f1", forms: ["x"], phases: 3 }, { key: "j", npcId: "n2", name: "B" }] });
  assert.equal(b.npcs[0].form, "f1");
  assert.equal("forms" in b.npcs[0] || "phases" in b.npcs[0], false);
  assert.equal(b.npcs[1].form, undefined);
});

test("retrato de uma fase é buscado pelo NPC e pela fase", async () => {
  const calls = [];
  const store = createStore({ query: async (q, p) => (calls.push(p), { rows: [{ img: "data:x" }] }) });
  assert.equal(await store.getImage("npc", "n1~f1"), "data:x");
  await store.getImage("npc", "n1");
  assert.deepEqual(calls, [["n1", "f1"], ["n1"]]);
});
