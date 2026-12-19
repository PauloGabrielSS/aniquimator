import test from "node:test";
import assert from "node:assert/strict";
import { createSeen } from "../src/seen.js";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const MIN = 60 * 1000;

test("visto por último: fica em memória e só grava de carona em outra consulta", async () => {
  let t = 1000;
  const calls = [];
  const seen = createSeen({ query: async (q, p) => calls.push(p) }, { now: () => t, delayMs: 1 });
  seen.mark("a");
  t += 60 * MIN;
  seen.mark("a");
  seen.mark("b");
  await wait(10);
  assert.equal(calls.length, 0, "marcar não vai ao banco");
  assert.equal(seen.at("a"), t);
  seen.dbInUse();
  seen.dbInUse();
  await wait(10);
  assert.deepEqual(calls, [[["a", "b"], [t, t]]]);
  // A própria gravação usa o banco, mas não puxa outra.
  seen.mark("a");
  seen.dbInUse();
  await wait(10);
  assert.equal(calls.length, 1);
  t += 11 * MIN;
  seen.dbInUse();
  await wait(10);
  assert.equal(calls.length, 2);
  assert.equal(await seen.flush(), false, "nada pendente");
});

test("visto por último: se a gravação falha, tenta de novo", async () => {
  let fail = true;
  let ok = 0;
  const seen = createSeen({ query: async () => { if (fail) throw new Error("x"); ok++; } });
  seen.mark("a");
  await assert.rejects(seen.flush());
  fail = false;
  assert.equal(await seen.flush(), true);
  assert.equal(ok, 1);
});
