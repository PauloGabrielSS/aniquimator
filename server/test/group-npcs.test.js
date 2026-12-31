import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { catName, cleanCats, newNpc, patchNpc, setCategory, viewCats, viewEffects, viewNpcs } from "../src/group-npcs.js";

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

test("a música tema do NPC mostrado chega para a mesa", () => {
  const music = { youtube: { type: "video", id: "dQw4w9WgXcQ" } };
  const a = { ...newNpc({ id: "x1", name: "A" }), shown: true };
  assert.deepEqual(viewNpcs([a], { x1: { name: "A", music } }, false)[0].music, music);
  assert.equal(viewNpcs([{ ...a, shown: false }], { x1: { name: "A", music } }, false).length, 0);
});

test("categorias: criar, renomear, juntar, ocultar, ordenar e excluir", () => {
  const [a, b, c] = ["A", "B", "C"].map((name) => ({ ...newNpc({ name }), id: name, shown: name !== "C" }));
  const of = (s) => s.npcs.map((n) => n.cat || "");
  const names = (s) => s.cats.map((x) => x.name + (x.hidden ? "*" : ""));
  let s = setCategory([a, b, c], null, { cat: " Vilões ", ids: ["A", "B"] });
  assert.deepEqual([of(s), names(s)], [["Vilões", "Vilões", ""], ["Vilões"]]);
  const go = (body) => (s = setCategory(s.npcs, s.cats, body));
  go({ from: "Vilões", hidden: true });
  go({ from: "Vilões", cat: "Corte", ids: ["B", "C"] });
  assert.deepEqual([of(s), names(s)], [["", "Corte", "Corte"], ["Corte*"]], "renomear não revela");
  go({ cat: "Porto" });
  go({ cat: "corte", ids: ["A"] });
  assert.deepEqual([of(s), names(s)], [["Corte", "Corte", "Corte"], ["Corte*", "Porto"]]);
  assert.equal(catName(s.cats, "PORTO"), "Porto");
  go({ order: ["Porto"] });
  assert.deepEqual(names(s), ["Porto", "Corte*"]);
  go({ from: "Corte", cat: "Porto" });
  assert.deepEqual([of(s), names(s)], [["Porto", "Porto", "Porto"], ["Porto*"]], "juntar com uma oculta não revela");
  assert.equal(setCategory(s.npcs, s.cats, {}), null);
  assert.equal(setCategory(s.npcs, s.cats, { from: "Nada" }), null);
  go({ from: "Porto" });
  assert.deepEqual([of(s), names(s)], [["", "", ""], []]);
  assert.deepEqual(cleanCats(null, [{ cat: "B" }, { cat: "A" }, { cat: "B" }]).map((x) => x.name), ["A", "B"]);
});

test("categorias: o jogador não recebe as ocultas nem as que só têm NPC oculto", () => {
  const npcs = [["A", "Traidores", true], ["B", "Corte", true], ["C", "Final", false]].map(([name, cat, shown]) => ({ ...newNpc({ name }), cat, shown }));
  const cats = [{ name: "Traidores", hidden: true }, { name: "Corte" }];
  const seen = viewNpcs(npcs, {}, false, cats);
  assert.deepEqual(seen.map((n) => [n.name, n.cat]), [["A", undefined], ["B", "Corte"]]);
  assert.deepEqual(viewCats(cats, npcs, seen, false), [{ name: "Corte" }]);
  assert.equal(viewCats(cats, npcs, viewNpcs(npcs, {}, true, cats), true).length, 3);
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
    setNpcs: async (_g, npcs, effects, npc_cats) => Object.assign(g, { npcs, npc_cats, ...(effects && { effects }) }),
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
  assert.equal(await call("mestre", "PATCH", "npcs", { from: "Porto", hidden: true }), 200);
  assert.equal(await call("mestre", "PATCH", `npcs/${id}`, { cat: "" }), 200);
  assert.equal(await call("mestre", "PATCH", `npcs/${id}`, { cat: "porto" }), 200);
  assert.deepEqual([g.npcs.find((n) => n.id === id).cat, g.npc_cats], ["Porto", [{ name: "Porto", hidden: true }]], "esvaziar e voltar mantém oculta");
  await call("mestre", "DELETE", `npcs/${id}`);
  assert.deepEqual([g.npcs.length, g.effects.length], [3, 0]);
});
