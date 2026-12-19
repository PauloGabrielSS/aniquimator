import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createCharStates } from "../src/charstate.js";

const sheet = (x = {}) => ({ name: "Kaito", lvl: 5, groups: ["g1"], classes: [{ name: "Elementalist", lvl: 2 }], ...x });

test("a versão da lista só muda quando o resumo da ficha muda", () => {
  const s = createCharStates();
  s.saved("c", "ana", sheet());
  const v = s.rosterRev("g1");
  s.saved("c", "ana", sheet({ statuses: { slow: true }, stats: { hp: { current: 1, max: 9 } } }));
  assert.equal(s.rosterRev("g1"), v, "PV e condições não contam");
  s.put("c", "ana", sheet()); // leitura do banco
  s.saved("c", "ana", sheet());
  assert.equal(s.rosterRev("g1"), v);
  const seen = new Set([v]);
  const changed = (why) => {
    const now = s.rosterRev("g1");
    assert.ok(!seen.has(now), why);
    seen.add(now);
  };
  s.saved("c", "ana", sheet({ lvl: 6 }));
  changed("nível");
  s.saved("c", "ana", sheet({ lvl: 6, groupHidden: true }));
  changed("oculta");
  s.saved("c", "ana", sheet({ lvl: 6, groups: ["g2"] }));
  changed("saiu do grupo");
  s.saved("c", "ana", sheet());
  changed("voltou");
  s.drop("c");
  changed("excluída");
});

test("página do grupo parada não vai ao banco; quem é removido perde o acesso na hora", async (t) => {
  let reads = 0;
  let members = ["mestre", "ana"];
  const read = (v) => async () => (reads++, v());
  const groups = {
    seen() {},
    key: read(() => ({ key: "g1:1", ids: ["g1"] })),
    memberUids: read(() => members),
    hideStatuses: read(() => ({ owner: "mestre", hide: false, features: {} })),
    charStates: read(() => []),
    get: async () => ({ id: "g1", owner_uid: "mestre" }),
    role: async () => "master",
    removeMember: async (_g, uid) => void (members = members.filter((m) => m !== uid)),
  };
  const auth = { readSession: (x) => ({ uid: x, email: "a@b.c" }) };
  const server = http.createServer(createApp({ store: { maxSeq: async () => 1 }, groups, auth, chat: null }));
  await new Promise((r) => server.listen(0, r));
  t.after(() => server.close());
  const call = (uid, path, method = "GET") =>
    fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { authorization: `Bearer ${uid}` } });
  const first = await (await call("ana", "/api/groups/g1/presence")).json();
  const base = reads;
  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  for (let i = 0; i < 10; i++) {
    t.mock.timers.tick(10 * 60 * 1000);
    const r = await (await call("ana", "/api/groups/g1/presence")).json();
    assert.equal(r.v, first.v);
  }
  assert.equal(reads, base, "100 minutos sem nenhuma consulta");
  assert.equal((await call("mestre", "/api/groups/g1/members/ana", "DELETE")).status, 200);
  assert.equal((await call("ana", "/api/groups/g1/presence")).status, 404);
});
