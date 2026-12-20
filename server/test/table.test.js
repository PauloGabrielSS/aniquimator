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
