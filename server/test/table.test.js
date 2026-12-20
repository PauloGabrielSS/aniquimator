import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { cleanClock, cleanHandout, createTables } from "../src/table.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

function setup() {
  const sql = [];
  const pool = { query: async (q, p) => (sql.push(q), { rows: [], p }) };
  const tables = createTables(pool);
  const groups = {
    seen() {},
    key: async () => ({ key: "g1:1", ids: ["g1"] }),
    memberUids: async () => ["mestre", "ana"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features: {} }),
    charStates: async () => [{ id: "c1", owner: "ana", data: { groups: ["g1"] } }, { id: "c2", owner: "mestre", data: { groups: ["g1"], groupHidden: true } }],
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

test("limites de relógio e de item mostrado", () => {
  assert.deepEqual(cleanClock({ name: " Ritual  sombrio ", sections: 99, filled: 50 }), { name: "Ritual sombrio", sections: 30, filled: 30, public: false });
  assert.deepEqual(cleanClock({ filled: 2 }, { name: "A", sections: 4, filled: 1, public: true }), { name: "A", sections: 4, filled: 2, public: true });
  assert.throws(() => cleanClock({ name: " " }));
  assert.throws(() => cleanHandout({}));
  assert.deepEqual(cleanHandout({}, {}, true), { title: "", text: "" });
});

test("jogador só recebe o que o mestre liberou, e não mexe em nada", async () => {
  const s = setup();
  await s.call("mestre", "POST", `${T}/clocks`, { name: "Secreto", sections: 4 });
  await s.call("mestre", "POST", `${T}/clocks`, { name: "Fuga", sections: 6, public: true });
  const { table } = await s.call("mestre", "POST", `${T}/handouts`, { title: "Carta", text: "segredo", image: PNG });
  assert.equal(table.clocks.length, 2);
  assert.match(table.handouts[0].image, /\/api\/img\/handout\/h[\w-]+\/[0-9a-f]{16}$/);
  let ana = (await s.call("ana", "GET", T)).table;
  assert.deepEqual(ana.clocks.map((c) => c.name), ["Fuga"]);
  assert.equal("public" in ana.clocks[0], false);
  assert.deepEqual(ana.handouts, []);
  const id = table.handouts[0].id;
  assert.equal((await s.call("ana", "PATCH", `${T}/handouts/${id}`, { show: true })).status, 403);
  assert.equal((await s.call("ze", "GET", T)).status, 404);
  await s.call("mestre", "PATCH", `${T}/handouts/${id}`, { show: true });
  ana = (await s.call("ana", "GET", T)).table;
  assert.equal(ana.handouts[0].title, "Carta");
  assert.ok(ana.handouts[0].shownAt);
  await s.call("mestre", "PATCH", `${T}/handouts/${id}`, { show: false });
  assert.deepEqual((await s.call("ana", "GET", T)).table.handouts, []);
  s.close();
});

test("acompanhar a mesa não vai ao banco, e a versão muda com as alterações", async () => {
  const s = setup();
  const changes = () => s.call("ana", "GET", "/api/changes?since=1").then((r) => r.tables);
  assert.deepEqual(await changes(), []);
  const { table } = await s.call("mestre", "POST", `${T}/clocks`, { name: "Fuga", public: true });
  const n = s.sql.length;
  const [a] = await changes();
  await s.call("ana", "GET", T);
  assert.equal(s.sql.length, n);
  // Toques seguidos: nenhum se perde.
  const id = table.clocks[0].id;
  await Promise.all([1, 2, 3].map((filled) => s.call("mestre", "PATCH", `${T}/clocks/${id}`, { filled })));
  const [b] = await changes();
  assert.notEqual(a.v, b.v);
  assert.equal((await s.call("mestre", "DELETE", `${T}/clocks/${id}`)).table.clocks.length, 0);
  assert.equal((await s.call("mestre", "DELETE", `${T}/clocks/${id}`)).status, 404);
  assert.equal((await changes()).length, 1, "a mesa que esvaziou ainda avisa");
  assert.equal((await s.call("mestre", "POST", `${T}/clocks`, {})).status, 400);
  s.close();
});

test("loja: só abre quando o mestre quer, e o estoque vale para todos", async () => {
  const s = setup();
  const [a, b] = (await s.call("mestre", "POST", `${T}/shops`, { name: "Empório" }), (await s.call("mestre", "POST", `${T}/shops`, { name: "Ferreiro" })).table.shops);
  assert.equal((await s.call("ana", "POST", `${T}/shops`, { name: "x" })).status, 403);
  await s.call("mestre", "POST", `${T}/goods`, { shopId: b.id, kind: "item", name: "Espada", item: { name: "Espada" }, price: 10 });
  await s.call("mestre", "POST", `${T}/goods`, { shopId: a.id, kind: "item", name: "Poção", item: { name: "Poção" }, price: 50, stock: 2 });
  assert.equal((await s.call("mestre", "POST", `${T}/goods`, { shopId: a.id, kind: "x", item: {} })).status, 400);
  assert.deepEqual((await s.call("ana", "GET", T)).table.shops, []);
  const { table } = await s.call("mestre", "PATCH", `${T}/shops/${a.id}`, { open: true });
  const id = table.shops[0].items[0].id;
  assert.equal((await s.call("ana", "POST", `${T}/buy`, { id: table.shops[1].items[0].id, qty: 1, price: 10, charId: "c1" })).status, 400, "loja fechada não vende");
  const buy = (over = {}) => s.call("ana", "POST", `${T}/buy`, { id, qty: 1, price: 50, charId: "c1", name: "Kaito", ...over });
  assert.equal((await buy({ charId: "c2" })).status, 403, "personagem de outra pessoa");
  assert.match((await buy({ price: 1 })).error, /preço mudou/);
  // Três compras ao mesmo tempo com duas no estoque: uma fica de fora.
  const all = await Promise.all([buy(), buy(), buy()]);
  assert.deepEqual(all.map((r) => r.status).sort(), [200, 200, 400]);
  const open = (await s.call("ana", "GET", T)).table.shops;
  assert.deepEqual(open.map((x) => x.name), ["Empório"]);
  const ana = open[0];
  assert.equal(ana.items[0].stock, 0);
  assert.equal("sales" in ana, false);
  assert.equal((await s.call("mestre", "GET", T)).table.shops[0].sales.length, 2);
  assert.equal((await s.call("ana", "PATCH", `${T}/goods/${id}`, { price: 1 })).status, 403);
  assert.deepEqual((await s.call("mestre", "DELETE", `${T}/shops/${a.id}`)).table.shops.map((x) => x.name), ["Ferreiro"]);
  s.close();
});

test("ver como jogador: o mestre recebe só o liberado; para os outros não muda nada", async () => {
  const s = setup();
  await s.call("mestre", "POST", `${T}/clocks`, { name: "Secreto", sections: 4 });
  await s.call("mestre", "POST", `${T}/clocks`, { name: "Fuga", sections: 6, public: true });
  assert.deepEqual((await s.call("mestre", "GET", `${T}?as=player`)).table, (await s.call("ana", "GET", T)).table);
  assert.equal((await s.call("mestre", "GET", T)).table.clocks.length, 2);
  assert.deepEqual((await s.call("ana", "GET", `${T}?as=player`)).table.clocks.map((c) => c.name), ["Fuga"]);
  s.close();
});

test("próxima sessão: mudar a data pede nova confirmação", async () => {
  const s = setup();
  const at = Date.now() + 86400000;
  assert.equal((await s.call("ana", "POST", `${T}/rsvp`, { answer: "yes" })).status, 409);
  await s.call("mestre", "PUT", `${T}/next`, { at, note: "Online" });
  assert.equal((await s.call("ana", "PUT", `${T}/next`, { at })).status, 403);
  assert.deepEqual((await s.call("ana", "POST", `${T}/rsvp`, { answer: "yes" })).table.next.rsvp, { ana: "yes" });
  assert.deepEqual((await s.call("mestre", "PUT", `${T}/next`, { at, note: "Na casa do Zé" })).table.next.rsvp, { ana: "yes" });
  assert.deepEqual((await s.call("mestre", "PUT", `${T}/next`, { at: at + 1000 })).table.next.rsvp, {});
  assert.equal((await s.call("mestre", "PUT", `${T}/next`, { at: 5 })).status, 400);
  assert.equal((await s.call("mestre", "PUT", `${T}/next`, { at: null })).table.next, null);
  s.close();
});

test("pedir teste: dificuldade escondida, cada um rola o seu, uma vez", async () => {
  const s = setup();
  const before = s.sql.length;
  const { table } = await s.call("mestre", "POST", `${T}/call`, { attrs: ["DES", "AST"], dl: 10, text: "Perceber a armadilha", charIds: ["c1", "c2", "nada"] });
  assert.equal(table.call.dl, 10);
  assert.equal(table.call.targets.length, 2);
  const ana = (await s.call("ana", "GET", T)).table.call;
  assert.equal(ana.dl, null);
  assert.deepEqual(ana.targets.map((c) => c.name), ["Kaito"], "o oculto não aparece");
  const roll = (uid, charId) => s.call(uid, "POST", `${T}/roll`, { id: ana.id, charId, total: 12 });
  assert.equal((await roll("ana", "c2")).status, 409);
  assert.equal((await roll("ana", "c1")).table.call.rolls.c1.total, 12);
  assert.equal((await roll("ana", "c1")).status, 409);
  assert.equal((await s.call("mestre", "DELETE", `${T}/call`)).table.call, null);
  assert.ok(s.sql.slice(before).every((q) => !/UPDATE|INSERT/.test(q)), "nada é gravado no banco");
  s.close();
});
