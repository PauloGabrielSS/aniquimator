import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { catName, newNpc, patchNpc, setCategory, viewEffects, viewNpcs } from "../src/group-npcs.js";

test("jogador só recebe NPC mostrado, com o nome escolhido para ele", () => {
  const a = { ...newNpc({ id: "x1", name: "Barão Vorn" }), alias: "Homem encapuzado", shown: true };
  const b = newNpc({ name: "Traidor" });
  const docs = { x1: { name: "Barão Vorn II", img: "/i" } };
  const seen = viewNpcs([a, b], docs, false);
  assert.equal(seen.length, 1);
  assert.equal(seen[0].name, "Homem encapuzado");
  assert.equal(JSON.stringify(seen).includes("Vorn"), false);
  assert.equal(JSON.stringify(seen).includes("x1"), false);
  const all = viewNpcs([a, b], docs, true);
  assert.deepEqual(all.map((n) => [n.name, n.shown]), [["Barão Vorn II", true], ["Traidor", false]]);
  const fx = [{ id: 1, targetId: a.id, npc: true, targetName: "Barão Vorn" }, { id: 2, targetId: b.id, npc: true }, { id: 3, targetId: "c1", targetName: "Kaito" }];
  assert.deepEqual(viewEffects(fx, [a, b], seen, false).map((e) => [e.id, e.targetName]), [[1, "Homem encapuzado"], [3, "Kaito"]]);
  assert.equal(viewEffects(fx, [a, b], all, true).length, 3);
});

test("categorias: criar, renomear, juntar e desfazer; jogador só vê se liberado", () => {
  const [a, b, c] = ["A", "B", "C"].map((name) => ({ ...newNpc({ name }), id: name, shown: true }));
  const cats = (l) => l.map((n) => n.cat || "");
  let l = setCategory([a, b, c], { cat: " Vilões ", ids: ["A", "B"] });
  assert.deepEqual(cats(l), ["Vilões", "Vilões", ""]);
  l = setCategory(l, { from: "Vilões", cat: "Corte", ids: ["B", "C"] });
  assert.deepEqual(cats(l), ["", "Corte", "Corte"]);
  l = setCategory(l, { cat: "corte", ids: ["A"] });
  assert.deepEqual(cats(l), ["Corte", "Corte", "Corte"]);
  assert.equal(catName(l, "CORTE"), "Corte");
  assert.deepEqual(cats(setCategory(l, { from: "Corte", cat: "corte" })), ["corte", "corte", "corte"]);
  assert.equal(setCategory(l, { cat: "Vazia", ids: [] }), null);
  assert.equal(setCategory(l, {}), null);
  assert.equal(JSON.stringify(viewNpcs(l, {}, false)).includes("Corte"), false);
  assert.equal(viewNpcs(l, {}, false, true)[0].cat, "Corte");
  assert.deepEqual(cats(setCategory(l, { from: "Corte" })), ["", "", ""]);
});

test("mudanças aceitas: situação conhecida, e nome só em quem não tem ficha", () => {
  const n = newNpc({ id: "x1", name: "A" });
  assert.deepEqual([n.status, n.shown], ["alive", false]);
  const p = patchNpc(n, { status: "zumbi", name: "B", npcId: "y", shown: "sim", note: " oi " });
  assert.deepEqual([p.status, p.name, p.npcId, p.shown, p.note], ["alive", "A", "x1", false, "oi"]);
  assert.equal(patchNpc(newNpc({ name: "A" }), { name: "B" }).name, "B");
});

test("rotas: só o mestre muda; efeito em NPC oculto, só dele", async (tc) => {
  const g = { id: "g1", owner_uid: "mestre", npcs: null, effects: [], features: {} };
  const groups = {
    seen() {},
    role: async (_g, uid) => (uid === "mestre" ? "master" : "player"),
    get: async () => ({ ...g }),
    ownNpcs: async (_u, ids) => ids.filter((x) => x !== "deoutro").map((id) => ({ id, name: `NPC ${id}` })),
    setNpcs: async (_g, npcs, effects) => Object.assign(g, { npcs, ...(effects && { effects }) }),
    setEffects: async (_g, effects) => Object.assign(g, { effects }),
    charInGroup: async () => null,
    listForUser: async () => [{ id: "g1" }],
  };
  const server = http.createServer(createApp({ store: { maxSeq: async () => 1, seqHint: () => 1 }, groups, auth: { readSession: (x) => ({ uid: x, email: "a@b.c" }) }, chat: null }));
  await new Promise((r) => server.listen(0, r));
  tc.after(() => (server.closeAllConnections(), server.close()));
  const call = async (uid, method, path, body) => (await fetch(`http://127.0.0.1:${server.address().port}/api/groups/g1/${path}`, { method, headers: { authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) })).status;
  assert.equal(await call("ana", "POST", "npcs", { name: "X" }), 403);
  assert.equal(await call("mestre", "POST", "npcs", { npcIds: ["deoutro"] }), 400);
  // Ao mesmo tempo: nenhuma gravação apaga a outra, e o repetido não entra duas vezes.
  await Promise.all([call("mestre", "POST", "npcs", { npcIds: ["a", "b"] }), call("mestre", "POST", "npcs", { npcIds: ["b", "c"] }), call("mestre", "POST", "npcs", { name: "Livre" })]);
  assert.deepEqual(g.npcs.map((n) => n.name).sort(), ["Livre", "NPC a", "NPC b", "NPC c"]);
  const id = g.npcs[0].id;
  const fx = { targetId: id, title: "Barreira" };
  assert.equal(await call("ana", "POST", "effects", fx), 400);
  assert.equal(await call("mestre", "PATCH", `npcs/${id}`, { shown: true, status: "missing" }), 200);
  assert.equal(await call("ana", "POST", "effects", fx), 201);
  assert.deepEqual([g.effects[0].npc, g.effects[0].targetOwner], [true, "mestre"]);
  assert.equal(await call("ana", "PATCH", `npcs/${id}`, { status: "dead" }), 403);
  assert.equal(await call("ana", "PATCH", "npcs", { cat: "X", ids: [id] }), 403);
  assert.equal(await call("mestre", "PATCH", "npcs", { cat: "", ids: [id] }), 400);
  assert.equal(await call("mestre", "PATCH", "npcs", { cat: "Porto", ids: [id] }), 200);
  assert.equal(g.npcs.find((n) => n.id === id).cat, "Porto");
  await call("mestre", "DELETE", `npcs/${id}`);
  assert.deepEqual([g.npcs.length, g.effects.length], [3, 0]);
});
