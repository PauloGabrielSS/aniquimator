import test from "node:test";
import assert from "node:assert/strict";
import { addAward } from "../src/moments.js";
import { cleanEntry, createJournal } from "../src/journal.js";
import { createChecks } from "../src/checks.js";

test("EXP do fim da sessão: só fichas válidas, com limite e as últimas entregas", () => {
  assert.equal(addAward({}, null, 1), null);
  assert.equal(addAward({}, { a: 0, "x y": 5 }, 1), null);
  assert.deepEqual(addAward({}, { a: 7.9, b: 500 }, 10), [{ at: 10, exp: { a: 7, b: 99 } }]);
  const many = Array.from({ length: 8 }, (_, i) => ({ at: i, exp: { a: 1 } }));
  const out = addAward({ awards: many }, { a: 5 }, 99);
  assert.equal(out.length, 8);
  assert.deepEqual([out[0].at, out[7].at], [1, 99]);
});

test("diário: confere os campos, e segredo e números da sessão são só do mestre", () => {
  const e = { kind: "session", title: "  Sessão   1 ", body: " oi ", secret: true, data: { exp: 8, fabula: -3, ultima: 1e9, x: 1 } };
  assert.deepEqual(cleanEntry(e, true), { kind: "session", title: "Sessão 1", body: "oi", secret: true, data: { exp: 8, fabula: 0, ultima: 999, players: 0 } });
  assert.deepEqual(cleanEntry(e, false), { kind: "session", title: "Sessão 1", body: "oi", secret: false, data: null });
  assert.throws(() => cleanEntry({ kind: "outro", title: "a" }, true));
  assert.throws(() => cleanEntry({ kind: "place", title: "  " }, true));
  assert.throws(() => cleanEntry({ kind: "place", title: "a", body: "x".repeat(9000) }, true));
});

test("diário: o jogador não recebe segredos", async () => {
  const seen = [];
  const j = createJournal({ query: async (q, p) => (seen.push([q, p]), { rows: [] }) });
  await j.list("g", false);
  assert.match(seen[0][0], /\$2 OR NOT secret/);
  assert.deepEqual(seen[0][1], ["g", false]);
});

test("teste em grupo: apoio uma vez por personagem, líder resolve, expira", () => {
  let t = 1000;
  const c = createChecks(() => t);
  assert.throws(() => c.start("g", { uid: "a", leader: { uid: "a", charId: "A" }, attrs: ["DES", "xx"] }));
  const k = c.start("g", { uid: "a", leader: { uid: "a", charId: "A", name: "Ana" }, attrs: ["AST", "VON"], dl: 13, text: "x".repeat(300) });
  assert.equal(k.text.length, 160);
  assert.equal(c.start("g", { uid: "b", leader: { uid: "b", charId: "B" }, attrs: ["DES", "DES"] }), null, "outro jogador não atropela");
  assert.equal(c.support("g", k.id, { uid: "a", charId: "A" }, { total: 12 }), null, "o líder não apoia");
  assert.equal(c.support("g", "velho", { uid: "b", charId: "B" }, { total: 12 }), null);
  assert.ok(c.support("g", k.id, { uid: "b", charId: "B", name: "Bia" }, { total: 12, bond: 99, crit: "sim" }));
  assert.deepEqual(c.get("g").supports.B, { uid: "b", name: "Bia", total: 12, crit: false, fumble: false, bond: 6 });
  assert.equal(c.support("g", k.id, { uid: "b", charId: "B" }, { total: 20 }), null, "rola uma vez só");
  assert.equal(c.lead("g", k.id, "b", { total: 9 }), null, "só o líder");
  assert.ok(c.lead("g", k.id, "a", { total: 9 }));
  assert.equal(c.support("g", k.id, { uid: "z", charId: "Z" }, { total: 20 }), null, "depois do líder, acabou");
  assert.deepEqual(c.brief(["g", "h"]), [{ groupId: "g", id: k.id, v: 3 }]);
  t += 6 * 60 * 1000;
  assert.equal(c.get("g"), null);
});
