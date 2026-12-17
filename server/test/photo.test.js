import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { createApp } from "../src/app.js";

const PNG = "data:image/png;base64,iVBORw0KGgo=";

test("foto para o Discord: só quem vê a ficha recebe o endereço, e ele abre sem login", async () => {
  const docs = { c1: { info: { imgurl: PNG } }, c2: { info: { imgurl: "https://site.com/a.png" } }, c3: { info: {} } };
  const store = {
    getVisibleDoc: async (_c, id, uid) => (uid === "ana" && docs[id] ? { id, owner: "ana", data: docs[id] } : null),
    getImage: async (_k, id) => docs[id]?.info.imgurl || null,
  };
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups: { async seen() {} }, auth, chat: null }));
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const ask = (id, uid) => fetch(`${base}/api/photo/${id}`, { headers: uid ? { Authorization: `Bearer ${uid}` } : {} });
  const url = async (id, uid) => (await (await ask(id, uid)).json()).url;
  try {
    const link = await url("c1", "ana");
    assert.match(link, /\/api\/img\/char\/c1\/[0-9a-f]{16}$/);
    const img = await fetch(base + new URL(link, base).pathname);
    assert.equal(img.status, 200);
    assert.equal(img.headers.get("content-type"), "image/png");
    assert.equal(await url("c2", "ana"), "https://site.com/a.png");
    assert.equal(await url("c3", "ana"), null);
    assert.equal(await url("c1", "ze"), null);
    assert.equal((await ask("c1")).status, 401);
  } finally {
    server.close();
  }
});
