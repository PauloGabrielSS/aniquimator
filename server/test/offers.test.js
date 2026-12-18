import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";

function deps() {
  const made = [];
  const chars = { a: { owner_uid: "u1", name: "Ana" }, b: { owner_uid: "u2", name: "Beto" } };
  const groups = {
    async get(id) {
      return id === "g1" ? { id, owner_uid: "m" } : null;
    },
    async role(id, uid) {
      return ["u1", "u2", "m"].includes(uid) ? "member" : null;
    },
    async charInGroup(charId) {
      return chars[charId] || null;
    },
  };
  groups.seen = async () => {};
  const offers = {
    async create(o) {
      made.push(o);
      return { offer: { id: made.length, ...o, status: "pending" } };
    },
    async transition(id, uid, from, to, who) {
      const o = made[id - 1];
      if (!o || (who === "to" ? o.toUid : o.fromUid) !== uid || (o.status || "pending") !== from) return null;
      o.status = to;
      return { id, ...o };
    },
  };
  const auth = { readSession: (t) => ({ t1: { uid: "u1" }, t2: { uid: "u2" }, tm: { uid: "m" } })[t] || null };
  return { handler: createApp({ store: { seqHint: () => null, maxSeq: async () => 1 }, groups, offers, auth, chat: null }), made };
}

async function call(handler, method, path, token, body) {
  const server = http.createServer(handler);
  await new Promise((r) => server.listen(0, r));
  const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  server.close();
  return { status: res.status, body: json };
}

test("oferta de item: só o dono oferece, só o destinatário aceita", async () => {
  const { handler, made } = deps();
  const item = { name: "Poção", quantity: 2, isEquipped: true };
  const bad = await call(handler, "POST", "/api/groups/g1/offers", "t2", { fromCharId: "a", toCharId: "b", kind: "item", item });
  assert.equal(bad.status, 403);
  const ok = await call(handler, "POST", "/api/groups/g1/offers", "t1", { fromCharId: "a", toCharId: "b", kind: "item", item });
  assert.equal(ok.status, 201);
  assert.equal(made[0].toUid, "u2");
  assert.equal(made[0].item.isEquipped, undefined);
  const wrong = await call(handler, "POST", "/api/offers/1/accept", "t1");
  assert.equal(wrong.status, 409);
  const acc = await call(handler, "POST", "/api/offers/1/accept", "t2");
  assert.equal(acc.status, 200);
  assert.equal(acc.body.offer.status, "accepted");
});

test("zênites: quantia precisa ser positiva", async () => {
  const { handler } = deps();
  const r = await call(handler, "POST", "/api/groups/g1/offers", "t1", { fromCharId: "a", toCharId: "b", kind: "zenit", amount: -5 });
  assert.equal(r.status, 400);
  const ok = await call(handler, "POST", "/api/groups/g1/offers", "t1", { fromCharId: "a", toCharId: "b", kind: "zenit", amount: 50 });
  assert.equal(ok.status, 201);
  assert.equal(ok.body.offer.amount, 50);
});

test("recompensa do mestre: entrega sem personagem de origem; jogador não pode", async () => {
  const { handler, made } = deps();
  const gift = { toCharId: "a", kind: "zenit", amount: 100 };
  assert.equal((await call(handler, "POST", "/api/groups/g1/offers", "t2", gift)).status, 400, "jogador precisa dizer de qual personagem sai");
  const { handler: h2, made: m2 } = deps();
  const asMaster = await call(h2, "POST", "/api/groups/g1/offers", "tm", gift);
  assert.equal(asMaster.status, 201);
  assert.deepEqual([m2[0].fromChar, m2[0].fromName, m2[0].toUid, m2[0].amount], ["", "O mestre", "u1", 100]);
  assert.equal(made.length, 0);
});
