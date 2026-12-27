import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createTables } from "../src/table.js";

test("o dono mexe na própria ficha no mapa e a mesa vê na hora; o mestre não perde o movimento ao publicar", async () => {
  let watch = null;
  const shares = {
    watchToken: async () => watch,
    watchCreate: async () => (watch ||= "A".repeat(24)),
    watchRevoke: async () => ((watch = null), true),
    watchGroup: async (t) => (t === watch ? "g1" : null),
    readFull: async (t) => (t === "B".repeat(24) ? { charId: "c1", sheet: { name: "Kaito <b>", lvl: 30, info: { identity: "Espadachim", imgurl: "https://x/k.png" }, classes: [{ name: "Inventor", lvl: 10 }] } } : null),
  };
  const groups = {
    memberUids: async () => ["mestre", "ana"],
    hideStatuses: async () => ({ owner: "mestre", hide: false, features: {} }),
    charStates: async () => [{ id: "c1", owner: "ana", data: { groups: ["g1"] } }, { id: "c2", owner: "ana", data: { groups: ["g1"], groupHidden: true } }],
    key: async () => ({ key: "k", ids: ["g1"] }),
    seen: async () => {},
    saveBattle: async () => {},
    listForUser: async () => [{ id: "g1", name: "Os Errantes", members: [], effects: [], npcs: [], features: {}, characters: [{ id: "c1", name: "Kaito", uid: "ana", info: { imgurl: "x.png" } }, { id: "c2", name: "Sombra", uid: "ana", groupHidden: true, info: {} }] }],
  };
  const pool = { query: async () => ({ rows: [] }) };
  const server = http.createServer(createApp({ store: { npcImages: async () => ({}) }, groups, shares, tables: createTables(pool), auth: { readSession: (t) => (t ? { uid: t } : null) }, chat: null, log: { error: console.error } }));
  await new Promise((r) => server.listen(0, r));
  const call = async (uid, method, path, body) => {
    const r = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method, headers: uid ? { Authorization: `Bearer ${uid}` } : {}, body: body && JSON.stringify(body) });
    return { status: r.status, ...(await r.json()) };
  };
  try {
    const battle = (pins) => ({ title: "Emboscada", round: 1, npcs: [{ key: "k1", name: "Lobo" }], party: [{ id: "c1" }], board: { shown: true, bg: "none", pins } });
    const pub = (pins) => call("mestre", "PUT", "/api/groups/g1/battle", { encounterId: "e1", open: true, battle: battle(pins) });
    const pinsFor = async (uid) => (await call(uid, "GET", "/api/groups/g1/battle")).battle?.board?.pins;
    await pub([{ k: "pc:c1", x: 10, y: 10 }]);
    // outra pessoa não mexe na ficha dos outros
    assert.equal((await call("mestre", "POST", "/api/groups/g1/battle/actions", { charId: "c1", kind: "move", title: "Moveu", pos: { x: 50, y: 50 } })).status, 403);
    const r = await call("ana", "POST", "/api/groups/g1/battle/actions", { ref: "move:pc:c1", charId: "c1", kind: "move", title: "Moveu no mapa", pos: { x: 55.55, y: 120 } });
    assert.equal(r.status, 201);
    assert.deepEqual(await pinsFor("ana"), [{ k: "pc:c1", x: 55.6, y: 100 }]);
    // o mestre publica de novo com a posição antiga: o movimento que espera resposta é mantido
    await pub([{ k: "pc:c1", x: 10, y: 10 }]);
    assert.deepEqual(await pinsFor("ana"), [{ k: "pc:c1", x: 55.6, y: 100 }]);
    // mapa fechado para a mesa: sem pedido de mover
    await call("mestre", "PUT", "/api/groups/g1/battle", { encounterId: "e1", open: true, battle: { ...battle([]), board: undefined } });
    assert.equal((await call("ana", "POST", "/api/groups/g1/battle/actions", { charId: "c1", kind: "move", title: "Moveu", pos: { x: 1, y: 1 } })).status, 409);
  } finally {
    server.close();
  }
});
