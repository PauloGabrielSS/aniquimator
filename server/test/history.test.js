import { test } from "node:test";
import assert from "node:assert/strict";
import { createHistory, HISTORY } from "../src/history.js";

test("guarda no máximo uma versão a cada intervalo; force ignora", async () => {
  let now = 1e9;
  let inserts = 0;
  const pool = { query: async (sql) => (/INSERT/.test(sql) ? (inserts++, { rows: [{ id: 1 }] }) : { rows: [] }) };
  const h = createHistory(pool, () => now);
  assert.equal(await h.keep("c", "u"), true);
  now += HISTORY.everyMs - 1;
  assert.equal(await h.keep("c", "u"), false);
  assert.equal(await h.keep("outra", "u"), true);
  assert.equal(await h.keep("c", "u", { force: true }), true);
  now += HISTORY.everyMs;
  assert.equal(await h.keep("c", "u"), true);
  assert.equal(inserts, 4);
});
