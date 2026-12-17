import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { cleanBattle, createBattles } from "../src/battles.js";

test("só passa o que os jogadores podem ver", () => {
  const b = cleanBattle({
    title: "Ponte", round: 2, showHp: false, segredo: 1,
    npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "xx", hp: [10, 40], conds: ["slow", "outra"], turns: [1], notes: "fraqueza", mp: 9 }],
    clocks: [{ name: "Fuga", sections: 4, filled: 9, state: [] }],
    party: [{ id: "c1", acted: 1, groupId: "g1" }],
  });
  assert.deepEqual(JSON.parse(JSON.stringify(b)), {
    title: "Ponte", round: 2,
    npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "ok", conds: ["slow"], turns: [true] }],
    clocks: [{ name: "Fuga", sections: 4, filled: 4 }],
    party: [{ id: "c1", acted: true }],
  });
  assert.deepEqual(cleanBattle({ showHp: true, npcs: [{ hp: [10, 40] }] }).npcs[0].hp, [10, 40]);
});

test("combate esquecido aberto some sozinho", async () => {
  let now = 1000;
  let db = null;
  const groups = { saveBattle: async (_g, b) => (db = b), loadBattles: async () => [{ id: "g1", battle: { encounterId: "e0", openedAt: 1, at: 1000, data: {} } }] };
  const b = createBattles(groups, () => now);
  assert.equal((await b.get("g1")).encounterId, "e0", "volta do banco quando a API reinicia");
  now += 13 * 60 * 60 * 1000;
  assert.equal(await b.get("g1"), null);
  assert.equal(db, null);
});

test("mestre abre, jogador acompanha, estranho não vê", async () => {
  const pcs = [
    { id: "c1", owner: "ana", data: { groups: ["g1"], statuses: { slow: true }, stats: { hp: { current: 5, max: 40 } } } },
    { id: "c2", owner: "ze", data: { groups: ["g1"], groupHidden: true } },
  ];
  const groups = {
    memberUids: async () => ["mestre", "ana", "bia"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features: { showVitals: false } }),
    charStates: async () => pcs,
    key: async (uid) => ({ key: "k", ids: uid === "x" ? [] : ["g1"] }),
    saveBattle: async () => {},
    seen: async () => {},
  };
  const store = { npcImages: async () => ({ n1: { hash: "0123456789abcdef" } }) };
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups, auth, chat: null, log: { error: console.error } }));
  await new Promise((r) => server.listen(0, r));
  const call = async (uid, method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: { Authorization: `Bearer ${uid}` }, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  const P = "/api/groups/g1/battle";
  const battle = { title: "Ponte", round: 1, npcs: [{ key: "k", npcId: "n1", name: "Lobo", state: "ok", turns: [false] }], party: [{ id: "c1" }, { id: "c2" }, { id: "fora" }] };
  try {
    assert.equal((await call("ana", "GET", P)).battle, null);
    assert.equal((await call("ana", "PUT", P, { encounterId: "e1", open: true, battle })).status, 403);
    assert.equal((await call("mestre", "PUT", P, { encounterId: "e1", battle })).status, 409, "atualizar não reabre");
    assert.equal((await call("mestre", "PUT", P, { encounterId: "e1", open: true, battle })).status, 200);
    assert.equal((await call("x", "GET", P)).status, 404);

    const a = await call("ana", "GET", P);
    assert.equal(a.battle.encounterId, undefined);
    assert.match(a.battle.npcs[0].img, /\/api\/img\/npc\/n1\/0123456789abcdef$/);
    assert.deepEqual(a.battle.party.map((m) => [m.id, m.mine]), [["c1", true]], "personagem oculto e de fora não aparecem");
    assert.deepEqual(a.battle.party[0].state.v.hp, [5, 40]);
    assert.equal((await call("ana", "GET", `${P}?v=${a.v}`)).same, true);
    const bia = await call("bia", "GET", P);
    assert.equal(bia.battle.party[0].state.v, undefined, "PV dos outros segue a regra do grupo");
    assert.deepEqual(bia.battle.party[0].state.c, ["slow"]);
    assert.equal((await call("mestre", "GET", P)).battle.party.length, 2);

    const open = (await call("ana", "POST", "/api/presence", { state: "online" })).battles;
    assert.deepEqual(open.map((b) => [b.groupId, b.title, b.encounterId]), [["g1", "Ponte", undefined]]);
    assert.deepEqual((await call("x", "POST", "/api/presence", {})).battles, []);

    assert.equal((await call("mestre", "DELETE", `${P}?encounter=e2`)).ok, false, "outro encontro não encerra este");
    assert.equal((await call("mestre", "DELETE", `${P}?encounter=e1`)).ok, true);
    assert.equal((await call("ana", "GET", P)).battle, null);
  } finally {
    server.close();
  }
});
