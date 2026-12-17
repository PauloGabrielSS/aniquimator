import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createViews } from "../src/views.js";

test("quem parou de avisar some da lista", () => {
  let now = 0;
  const v = createViews(() => now);
  v.beat("c1", "a", { name: "A" });
  now = 20_000;
  v.beat("c1", "b", { name: "B" });
  assert.deepEqual(v.live("c1").map((x) => x.uid), ["a", "b"]);
  now = 31_000;
  assert.deepEqual(v.live("c1").map((x) => x.uid), ["b"]);
  v.leave("c1", "b");
  assert.deepEqual(v.live("c1"), []);
});

function setup(features = {}) {
  let docReads = 0;
  // c1 é da Ana e está no grupo g1, cujo mestre é o Mestre. O Zé joga em g1, mas não abre a ficha.
  const docs = { c1: { id: "c1", owner: "ana", data: { groups: ["g1"] } } };
  const store = {
    async getVisibleDoc(_c, id, uid) {
      docReads++;
      return ["ana", "mestre"].includes(uid) ? docs[id] || null : null;
    },
    async getProfile(uid) {
      return { name: uid.toUpperCase() };
    },
  };
  const groups = {
    async key() {
      return { key: "k", ids: ["g1"] };
    },
    async seen() {},
    async hideStatuses() {
      return { owner: "mestre", hide: false, features };
    },
  };
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups, auth, chat: null }));
  const post = async (uid, body = {}) => {
    if (!server.listening) await new Promise((r) => server.listen(0, r));
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/views/c1`, { method: "POST", headers: { Authorization: `Bearer ${uid}` }, body: JSON.stringify(body) });
    return (await res.json()).viewers;
  };
  return { post, close: () => server.close(), reads: () => docReads };
}

test("dono e mestre se veem; quem não abre a ficha não vê nem aparece", async () => {
  const s = setup();
  assert.deepEqual(await s.post("ana"), []);
  assert.deepEqual(await s.post("mestre"), [{ uid: "ana", name: "ANA", isOwner: true, isMaster: false }]);
  assert.deepEqual(await s.post("ana"), [{ uid: "mestre", name: "MESTRE", isOwner: false, isMaster: true }]);
  assert.equal(s.reads(), 2, "não relê a ficha a cada aviso");
  assert.deepEqual(await s.post("ze"), []);
  assert.equal((await s.post("ana")).length, 1);
  await s.post("mestre", { leave: true });
  assert.deepEqual(await s.post("ana"), []);
  s.close();
});

test("com 'quem está online' desligado, só o mestre vê", async () => {
  const s = setup({ showPresence: false });
  await s.post("ana");
  assert.equal((await s.post("mestre")).length, 1);
  assert.deepEqual(await s.post("ana"), []);
  s.close();
});
