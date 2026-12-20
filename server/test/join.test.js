import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createTries, hashPass, passMatches } from "../src/join.js";

test("senha do grupo: guardada só em resumo, com limites", async () => {
  const saved = await hashPass(" dragão ");
  assert.equal(saved.includes("drag"), false);
  assert.notEqual(saved, await hashPass("dragão"));
  assert.equal(await passMatches("dragão", saved), true);
  for (const x of ["Dragão", "", null, "x".repeat(100)]) assert.equal(await passMatches(x, saved), false);
  assert.equal(await passMatches("a", null), false);
  await assert.rejects(hashPass("abc"), /4 a 64/);
});

test("cinco erros bloqueiam por 10 minutos", () => {
  let t = 0;
  const k = createTries(() => t);
  for (let i = 0; i < 5; i++) k.count("a");
  assert.equal(k.blocked("a"), true);
  assert.equal(k.blocked("b"), false);
  t = 11 * 60 * 1000;
  assert.equal(k.blocked("a"), false);
});

test("entrar: com senha e com autorização", async (tc) => {
  const members = new Set(["mestre"]);
  const asks = new Map();
  const g = { id: "g1", join: "password" };
  const pass = await hashPass("segredo");
  const groups = {
    seen() {},
    key: async () => ({ key: "", ids: [] }),
    preview: async () => ({ ...g }),
    role: async (_g, uid) => (members.has(uid) ? "player" : null),
    countMembers: async () => members.size,
    join: async (_g, uid) => (asks.delete(uid), members.add(uid)),
    joinPass: async () => pass,
    requestState: async (_g, uid) => asks.get(uid) || null,
    ask: async (_g, uid) => !!asks.set(uid, "pending"),
    denyAsk: async (_g, uid) => asks.get(uid) === "pending" && !!asks.set(uid, "denied"),
    get: async () => ({ id: "g1", owner_uid: "mestre" }),
    listForUser: async () => [{ id: "g1" }],
  };
  const server = http.createServer(createApp({ store: { maxSeq: async () => 1, seqHint: () => 1 }, groups, auth: { readSession: (x) => ({ uid: x, email: `${x}@b.c` }) }, chat: null }));
  await new Promise((r) => server.listen(0, r));
  tc.after(() => (server.closeAllConnections(), server.close()));
  const call = async (uid, method, path, body) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/groups/${path}`, { method, headers: { authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  const enter = (uid, password) => call(uid, "POST", "join/ABCDEFGH", { password });
  assert.equal((await enter("ana")).status, 403);
  assert.equal((await enter("ana", "errada")).status, 403);
  assert.equal((await enter("ana", "segredo")).status, 200);
  assert.ok(members.has("ana"));
  // Muitas tentativas ao mesmo tempo: só cinco são conferidas, e depois nem a certa passa.
  const many = await Promise.all(Array.from({ length: 8 }, () => enter("ze", "x")));
  assert.equal(many.filter((r) => r.status === 403).length, 5);
  assert.equal((await enter("ze", "segredo")).status, 429);

  g.join = "approval";
  const r = await enter("bia");
  assert.equal(r.asked, "pending");
  assert.equal(members.has("bia"), false);
  assert.equal((await call("bia", "GET", "join/ABCDEFGH")).asked, "pending");
  assert.equal((await call("bia", "POST", "g1/requests/bia", { accept: true })).status, 404, "ninguém aprova o próprio pedido");
  assert.equal((await call("mestre", "POST", "g1/requests/caio", { accept: true })).status, 404, "só quem pediu");
  assert.equal((await call("mestre", "POST", "g1/requests/bia", { accept: true })).status, 200);
  assert.ok(members.has("bia"));
  await enter("caio");
  await call("mestre", "POST", "g1/requests/caio", { accept: false });
  assert.equal((await enter("caio")).status, 403);
});
