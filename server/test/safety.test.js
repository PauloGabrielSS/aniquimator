import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createTables } from "../src/table.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

function setup(features = {}) {
  const sql = [];
  const pool = { query: async (q, p) => (sql.push(q), { rows: [], p }) };
  const tables = createTables(pool);
  const groups = {
    seen() {},
    key: async () => ({ key: "g1:1", ids: ["g1"] }),
    memberUids: async () => ["mestre", "ana", "bia"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features }),
    charStates: async () => [{ id: "c1", owner: "ana", data: { groups: ["g1"] } }, { id: "c3", owner: "bia", data: { groups: ["g1"], groupHidden: true } }, { id: "c2", owner: "mestre", data: { groups: ["g1"], groupHidden: true } }],
    charInGroup: async (id) => ({ c1: { owner_uid: "ana", name: "Kaito" }, c2: { owner_uid: "mestre", name: "Oculto" } })[id] || null,
  };
  const store = { maxSeq: async () => 1, seqHint: () => 1, changesSince: async () => [] };
  const auth = { readSession: (x) => ({ uid: x, email: "a@b.c" }) };
  const server = http.createServer(createApp({ store, groups, tables, auth, chat: null }));
  const call = async (uid, method, path, body) => {
    if (!server.listening) await new Promise((r) => server.listen(0, r));
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  return { call, sql, close: () => server.close() };
}
const T = "/api/groups/g1/table";

test("enquete: um voto por pessoa, anônima por padrão, e só quem criou ou o mestre encerra", async () => {
  const s = setup();
  assert.equal((await s.call("ana", "POST", `${T}/poll`, { question: "Pizza?", options: ["Sim"] })).status, 400);
  const { table } = await s.call("ana", "POST", `${T}/poll`, { question: "Pizza ou lanche?", options: ["Pizza", "Lanche", "Pizza"] });
  assert.deepEqual(table.poll.options, ["Pizza", "Lanche"]);
  assert.equal(table.poll.anonymous, true);
  const id = table.poll.id;
  assert.equal((await s.call("bia", "POST", `${T}/poll`, { question: "Outra", options: ["a", "b"] })).status, 400);
  await s.call("bia", "POST", `${T}/vote`, { id, option: 0 });
  await s.call("bia", "POST", `${T}/vote`, { id, option: 1 }); // mudou de ideia
  let t = (await s.call("mestre", "POST", `${T}/vote`, { id, option: 1 })).table;
  assert.deepEqual(t.poll.counts, [0, 2]);
  assert.equal(t.poll.voters, null);
  assert.equal(t.poll.mine, 1);
  assert.equal((await s.call("bia", "POST", `${T}/poll/close`)).status, 400);
  t = (await s.call("ana", "POST", `${T}/poll/close`)).table;
  assert.equal(t.poll.closed, true);
  assert.equal((await s.call("bia", "POST", `${T}/vote`, { id, option: 0 })).status, 409);
  // Não anônima: aparece quem votou em quê.
  t = (await s.call("mestre", "POST", `${T}/poll`, { question: "Sessão sábado?", options: ["Sim", "Não"], anonymous: false })).table;
  t = (await s.call("ana", "POST", `${T}/vote`, { id: t.poll.id, option: 0 })).table;
  assert.deepEqual(t.poll.voters, [["ana"], []]);
  assert.equal((await s.call("mestre", "DELETE", `${T}/poll`)).table.poll, null);
  s.close();
});

test("enquetes dos jogadores desligadas: só o mestre cria", async () => {
  const s = setup({ polls: false });
  assert.equal((await s.call("ana", "POST", `${T}/poll`, { question: "A?", options: ["a", "b"] })).status, 403);
  assert.equal((await s.call("mestre", "POST", `${T}/poll`, { question: "A?", options: ["a", "b"] })).status, 200);
  s.close();
});

test("carta X: todos sabem, quem tocou só o mestre e só se quiser saber", async () => {
  const s = setup();
  await s.call("ana", "POST", `${T}/xcard`);
  let m = (await s.call("mestre", "GET", T)).table;
  assert.ok(m.xcard.at);
  assert.equal(m.xcard.by, null);
  assert.equal((await s.call("ana", "GET", T)).table.xcard.mine, true);
  assert.equal((await s.call("bia", "GET", T)).table.xcard.mine, false);
  assert.equal((await s.call("bia", "DELETE", `${T}/xcard`)).status, 400);
  assert.equal((await s.call("ana", "PATCH", `${T}/safety`, { reveal: true })).status, 403);
  m = (await s.call("mestre", "PATCH", `${T}/safety`, { reveal: true })).table;
  assert.equal(m.xcard.by, "ana");
  assert.equal((await s.call("bia", "GET", T)).table.xcard.by, null);
  assert.equal((await s.call("mestre", "DELETE", `${T}/xcard`)).table.xcard, null);
  assert.ok(s.sql.every((q) => !/xcard/.test(q))); // a carta X não vai para o banco
  s.close();
});

test("linhas e véus: qualquer um sugere sem aparecer o nome; tira o próprio ou o mestre", async () => {
  const s = setup();
  await s.call("ana", "POST", `${T}/safety`, { kind: "line", text: "  aranhas  " });
  await s.call("ana", "POST", `${T}/safety`, { kind: "line", text: "Aranhas" }); // repetido
  let t = (await s.call("bia", "POST", `${T}/safety`, { kind: "veil", text: "tortura" })).table;
  assert.deepEqual(t.safety.items.map((i) => [i.kind, i.text, i.mine]), [["line", "aranhas", false], ["veil", "tortura", true]]);
  assert.equal(JSON.stringify(t).includes('"by":"ana"'), false);
  const line = t.safety.items[0].id;
  assert.equal((await s.call("bia", "DELETE", `${T}/safety/${line}`)).status, 400);
  t = (await s.call("ana", "DELETE", `${T}/safety/${line}`)).table;
  assert.equal(t.safety.items.length, 1);
  assert.ok(s.sql.some((q) => /table_safety/.test(q)));
  s.close();
});

test("ferramentas de segurança desligadas", async () => {
  const s = setup({ safetyTools: false });
  assert.equal((await s.call("ana", "POST", `${T}/xcard`)).status, 403);
  s.close();
});

test("rolagens da mesa: só com personagem próprio, e o oculto só para o dono e o mestre", async () => {
  const s = setup();
  assert.equal((await s.call("ana", "POST", `${T}/rolls`, { charId: "c3", title: "x", total: 3 })).status, 403);
  await s.call("ana", "POST", `${T}/rolls`, { charId: "c1", who: "Kaito", title: "Golpe", total: 14, dice: "DES 6 + VIG 8", crit: false });
  await s.call("bia", "POST", `${T}/rolls`, { charId: "c3", who: "Sombra", title: "Furtividade", total: 9 });
  const ana = (await s.call("ana", "GET", T)).table.rolls;
  assert.deepEqual(ana.map((r) => r.who), ["Kaito"]);
  assert.equal("hidden" in ana[0], false);
  assert.deepEqual((await s.call("bia", "GET", T)).table.rolls.map((r) => r.who), ["Sombra", "Kaito"]);
  assert.equal((await s.call("mestre", "GET", T)).table.rolls.length, 2);
  s.close();
});

test("rolagens da mesa desligadas: cada um vê as próprias", async () => {
  const s = setup({ tableRolls: false });
  await s.call("ana", "POST", `${T}/rolls`, { charId: "c1", who: "Kaito", title: "Golpe", total: 14 });
  assert.deepEqual((await s.call("bia", "GET", T)).table.rolls, []);
  assert.equal((await s.call("ana", "GET", T)).table.rolls.length, 1);
  assert.equal((await s.call("mestre", "GET", T)).table.rolls.length, 1);
  s.close();
});
