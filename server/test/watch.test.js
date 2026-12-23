import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";
import { createTables } from "../src/table.js";

test("espectador: sem login vê o combate como jogador, sem os ocultos e sem pedidos", async () => {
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
    assert.equal((await call("ana", "POST", "/api/groups/g1/watch")).status, 403);
    const { token } = await call("mestre", "POST", "/api/groups/g1/watch");
    let w = await call(null, "GET", `/api/public/watch/${token}`);
    assert.equal(w.battle, null);
    assert.equal(w.name, "Os Errantes");
    assert.deepEqual(w.chars.map((c) => c.name), ["Kaito"]);
    const battle = { title: "Emboscada", round: 2, npcs: [{ key: "k1", name: "Lobo" }], party: [{ id: "c1" }, { id: "c2" }], zones: [{ id: "z1", name: "Ponte", tokens: ["pc:c1", "pc:c2", "k1"] }] };
    await call("mestre", "PUT", "/api/groups/g1/battle", { encounterId: "e1", open: true, battle });
    await call("ana", "POST", "/api/groups/g1/battle/actions", { charId: "c1", kind: "turn", title: "Fim" });
    w = await call(null, "GET", `/api/public/watch/${token}`);
    assert.equal(w.battle.title, "Emboscada");
    assert.deepEqual(w.battle.party.map((m) => m.id), ["c1"]);
    assert.deepEqual(w.battle.zones[0].tokens, ["pc:c1", "k1"]);
    assert.deepEqual(w.battle.actions, []);
    assert.equal(w.battle.encounterId, undefined);
    assert.equal((await call(null, "GET", `/api/public/watch/${token}?v=${w.v}`)).same, true);
    // Prévias de link: título, imagem e o endereço do site, com o texto escapado.
    const port = server.address().port;
    let html = await (await fetch(`http://127.0.0.1:${port}/w/${token}`)).text();
    assert.match(html, /og:title" content="Os Errantes · assistir à mesa"/);
    assert.match(html, /#\/assistir\//);
    html = await (await fetch(`http://127.0.0.1:${port}/s/${"B".repeat(24)}`)).text();
    assert.match(html, /og:title" content="Kaito &lt;b&gt; · Nível 30"/);
    assert.match(html, /og:image" content="https:\/\/x\/k.png"/);
    assert.match(html, /#\/ficha\/B{24}/);
    html = await (await fetch(`http://127.0.0.1:${port}/s/${"C".repeat(24)}`)).text();
    assert.match(html, /og:title" content="Aniquimator"/);
    await call("mestre", "DELETE", "/api/groups/g1/watch");
    assert.equal((await call(null, "GET", `/api/public/watch/${token}`)).status, 404);
  } finally {
    server.close();
  }
});
