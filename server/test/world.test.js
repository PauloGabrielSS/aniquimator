import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { cleanMap, cleanPage, createTables } from "../src/table.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

function setup(features = {}) {
  const pool = { query: async () => ({ rows: [] }) };
  const tables = createTables(pool);
  const groups = {
    seen() {},
    key: async () => ({ key: "g1:1", ids: ["g1"] }),
    memberUids: async () => ["mestre", "ana", "bia"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features }),
    charStates: async () => [{ id: "c1", owner: "ana", data: { groups: ["g1"] } }, { id: "c3", owner: "bia", data: { groups: ["g1"] } }],
    charInGroup: async () => null,
  };
  const store = { maxSeq: async () => 1, seqHint: () => 1, changesSince: async () => [] };
  const auth = { readSession: (x) => ({ uid: x, email: "a@b.c" }) };
  const server = http.createServer(createApp({ store, groups, tables, auth, chat: null }));
  const call = async (uid, method, path, body) => {
    if (!server.listening) await new Promise((r) => server.listen(0, r));
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: res.status, ...(await res.json()) };
  };
  return { call, close: () => server.close() };
}
const T = "/api/groups/g1/table";

test("baú: só com a função ligada, com personagem próprio e com registro", async () => {
  const off = setup();
  assert.equal((await off.call("ana", "POST", `${T}/chest/zenit`, { charId: "c1", delta: 10 })).status, 403);
  assert.equal((await off.call("ana", "GET", T)).table.chest, null);
  off.close();

  const { call, close } = setup({ partyChest: true });
  assert.equal((await call("ana", "POST", `${T}/chest/deposit`, { charId: "c3", kind: "item", item: { name: "Poção" } })).status, 403); // personagem de outra pessoa
  let r = await call("ana", "POST", `${T}/chest/deposit`, { charId: "c1", who: "Kaito", kind: "item", item: { name: "Poção" }, qty: 2 });
  assert.equal(r.status, 200);
  r = await call("ana", "POST", `${T}/chest/deposit`, { charId: "c1", who: "Kaito", kind: "item", item: { name: "Poção" }, qty: 1 });
  assert.equal(r.table.chest.items.length, 1);
  assert.equal(r.table.chest.items[0].qty, 3); // pilha
  const id = r.table.chest.items[0].id;
  r = await call("bia", "POST", `${T}/chest/take`, { charId: "c3", who: "Lia", id, qty: 5 });
  assert.equal(r.status, 400);
  r = await call("bia", "POST", `${T}/chest/take`, { charId: "c3", who: "Lia", id, qty: 2 });
  assert.deepEqual(r.taken, { kind: "item", item: { name: "Poção" }, qty: 2 });
  assert.equal((await call("mestre", "POST", `${T}/chest/zenit`, { delta: 100 })).table.chest.zenit, 100);
  assert.equal((await call("ana", "POST", `${T}/chest/zenit`, { charId: "c1", who: "Kaito", delta: -150 })).status, 400);
  r = await call("ana", "POST", `${T}/chest/zenit`, { charId: "c1", who: "Kaito", delta: -40 });
  assert.equal(r.table.chest.zenit, 60);
  assert.deepEqual(r.table.chest.log.map((l) => `${l.who} ${l.text}`), ["Kaito guardou 2× Poção", "Kaito guardou Poção", "Lia pegou 2× Poção", "Mestre guardou 100 z", "Kaito pegou 40 z"]);
  assert.equal((await call("ana", "DELETE", `${T}/chest/${id}`)).status, 403);
  assert.equal((await call("mestre", "DELETE", `${T}/chest/${id}`)).table.chest.items.length, 0);
  close();
});

test("wiki e mapas: jogadores veem só o revelado", async () => {
  const { call, close } = setup();
  assert.equal((await call("ana", "POST", `${T}/wiki`, { title: "X" })).status, 403);
  const a = await call("mestre", "POST", `${T}/wiki`, { title: "Vila de Arvoredo", kind: "place", text: "Fica perto de [[Torre Negra]].", revealed: true, image: PNG });
  const b = await call("mestre", "POST", `${T}/wiki`, { title: "Torre Negra", kind: "place", text: "Segredo do vilão." });
  assert.match(a.table.wiki[0].image, /\/api\/img\/tablepic\//);
  const m = await call("mestre", "POST", `${T}/maps`, {
    name: "Reino",
    revealed: true,
    image: PNG,
    party: { x: 0.5, y: 2 },
    markers: [
      { label: "Arvoredo", x: 0.1, y: 0.2, pageId: a.id, revealed: true },
      { label: "Torre", x: 0.9, y: 0.9, pageId: b.id, revealed: true },
      { label: "Covil", x: 0.3, y: 0.3, revealed: false },
    ],
  });
  assert.equal(m.status, 200);
  await call("mestre", "POST", `${T}/maps`, { name: "Masmorra", image: PNG });
  const ana = (await call("ana", "GET", T)).table;
  assert.deepEqual(ana.wiki.map((p) => p.title), ["Vila de Arvoredo"]);
  assert.equal(ana.maps.length, 1);
  assert.deepEqual(ana.maps[0].markers.map((k) => [k.label, k.pageId]), [["Arvoredo", a.id], ["Torre", null]]);
  assert.deepEqual(ana.maps[0].party, { x: 0.5, y: 1 });
  // Excluir a página tira o link dos marcadores.
  await call("mestre", "DELETE", `${T}/wiki/${a.id}`);
  const mestre = (await call("mestre", "GET", T)).table;
  assert.equal(mestre.maps[0].markers[0].pageId, null);
  // Local sem mapa vale; a descrição vai junto e o mapa pode entrar depois.
  const s = await call("mestre", "POST", `${T}/maps`, { name: "Sem imagem", desc: "Um porto." });
  assert.equal(s.status, 200);
  const porto = async () => (await call("mestre", "GET", T)).table.maps.find((x) => x.id === s.id);
  assert.deepEqual([(await porto()).image, (await porto()).desc], [null, "Um porto."]);
  await call("mestre", "PATCH", `${T}/maps/${s.id}`, { image: PNG });
  assert.match((await porto()).image, /\/api\/img\/tablepic\//);
  await call("mestre", "PATCH", `${T}/maps/${s.id}`, { image: null });
  assert.equal((await porto()).image, null);
  assert.equal((await call("mestre", "PATCH", `${T}/maps/${s.id}`, { desc: "x".repeat(1001) })).status, 400);
  close();
});

test("conferência de página e mapa", () => {
  assert.throws(() => cleanPage({ title: " " }));
  assert.equal(cleanPage({ title: "A", kind: "dragão" }).kind, "other");
  assert.throws(() => cleanMap({ name: "M", markers: Array(81).fill({}) }));
  const map = cleanMap({ name: "M", markers: [{ id: "<script>", x: -1, y: 0.33333, kind: "x" }, { x: 0.5 }] });
  assert.match(map.markers[1].id, /^m/); // sem id: ganha um
  assert.notEqual(map.markers[0].id, "<script>");
  assert.deepEqual([map.markers[0].x, map.markers[0].y, map.markers[0].kind, map.markers[0].label], [0, 0.3333, "place", "Marcador"]);
});
