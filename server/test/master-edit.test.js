import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { merge3 } from "../../src/local-db/merge.js";

// Imita as regras do SQL: c1 é da Ana, no grupo g1, cujo mestre é o Mestre. O Zé só joga em g1.
function setup() {
  const doc = { id: "c1", owner: "ana", seq: 5, data: { uid: "ana", name: "Kaito", groups: ["g1"] } };
  const kept = [];
  const sees = (uid) => ["ana", "mestre"].includes(uid);
  const store = {
    docOwner: async (_c, id) => (id === "c1" ? doc.owner : null),
    getVisibleDoc: async (_c, id, uid) => (id === "c1" && sees(uid) ? doc : null),
    async putDoc(_c, _id, uid, data, base) {
      if (uid !== doc.owner || (base && doc.seq > base)) return { ok: false };
      Object.assign(doc, { data, seq: doc.seq + 1 });
      return { ok: true, seq: doc.seq };
    },
    async putAsMaster(_id, uid, data, base) {
      if (uid !== "mestre" || doc.seq > (base ?? 0)) return { ok: false };
      Object.assign(doc, { data: { ...data, uid: doc.data.uid, groups: doc.data.groups }, seq: doc.seq + 1 });
      return { ok: true, seq: doc.seq, owner: doc.owner, groups: doc.data.groups };
    },
    deleteDoc: async (_c, _id, uid) => ({ ok: uid === doc.owner }),
  };
  const groups = { key: async () => ({ key: "k", ids: ["g1"] }), seen: async () => {} };
  const history = { keep: async (id, uid) => kept.push([id, uid]), drop: async () => {} };
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups, auth, history, chat: null }));
  const send = async (uid, method, body) => {
    if (!server.listening) await new Promise((r) => server.listen(0, r));
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/docs/player-personal/c1`, { method, headers: { Authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  return { doc, kept, send, close: () => server.close() };
}

test("o mestre edita a ficha do grupo; dono e grupos não mudam", async () => {
  const s = setup();
  const r = await s.send("mestre", "PUT", { data: { name: "Kaito II", uid: "mestre", groups: [] }, base: 5 });
  assert.equal(r.status, 200);
  assert.deepEqual(s.doc.data, { name: "Kaito II", uid: "ana", groups: ["g1"] });
  assert.deepEqual(s.kept, [["c1", "ana"]], "a versão anterior fica no histórico do dono");
  s.close();
});

test("outro jogador não edita, e o mestre não exclui", async () => {
  const s = setup();
  assert.equal((await s.send("ze", "PUT", { data: { name: "x" }, base: 99 })).status, 403);
  assert.equal((await s.send("mestre", "DELETE")).status, 403);
  assert.equal(s.doc.data.name, "Kaito");
  assert.deepEqual(s.kept, []);
  s.close();
});

test("quem parte de uma versão antiga recebe a atual e não sobrescreve", async () => {
  const s = setup();
  await s.send("ana", "PUT", { data: { uid: "ana", name: "Novo", groups: ["g1"] }, base: 5 });
  const r = await s.send("mestre", "PUT", { data: { name: "Velho" }, base: 5 });
  assert.equal(r.status, 409);
  assert.equal(r.body.doc.data.name, "Novo");
  assert.equal(r.body.doc.seq, 6);
  assert.equal((await s.send("mestre", "PUT", { data: { name: "Velho" } })).status, 409, "o mestre nunca grava sem dizer a versão");
  assert.equal((await s.send("ana", "PUT", { data: { name: "Antigo", groups: ["g1"] } })).status, 200, "aparelho com a página antiga continua salvando");
  s.close();
});

test("juntar edições: cada um fica com o que mudou", () => {
  const base = { hp: 40, mp: 20, items: [{ name: "a", q: 1 }, { name: "b", q: 1 }], info: { zenit: 10 } };
  const dono = { ...base, hp: 30, items: [{ name: "a", q: 2 }, { name: "b", q: 1 }, { name: "c" }] };
  const mestre = { ...base, mp: 5, items: [{ name: "a", q: 1 }, { name: "d" }], info: { zenit: 99 } };
  assert.deepEqual(merge3(base, dono, mestre), { hp: 30, mp: 5, items: [{ name: "a", q: 2 }, { name: "c" }, { name: "d" }], info: { zenit: 99 } });
  assert.equal(merge3({ x: 1 }, { x: 2 }, { x: 3 }).x, 2, "mesma coisa: vale quem grava por último");
  assert.deepEqual(merge3({ a: 1, b: 2 }, { a: 1 }, { a: 5, b: 2 }), { a: 5 }, "campo apagado continua apagado");
  // Resposta do servidor perdida: o que volta já é a minha edição anterior.
  assert.deepEqual(merge3({ l: ["a"] }, { l: ["a", "b", "c"] }, { l: ["a", "b"] }), { l: ["a", "b", "c"] });
});
