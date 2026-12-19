import test from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import zlib from "node:zlib";
import { createApp } from "../src/app.js";
import { createPresence } from "../src/presence.js";

const big = Array.from({ length: 200 }, (_, i) => ({ id: `f${i}`, data: { name: "Ação" } }));

async function serve(fn) {
  const store = { maxSeq: async () => 1, listCollection: async () => big };
  const groups = { seen() {} };
  const auth = { readSession: () => ({ uid: "u1", email: "a@b.c" }) };
  const server = http.createServer(createApp({ store, groups, auth, chat: null }));
  await new Promise((r) => server.listen(0, r));
  const get = (path, headers) =>
    new Promise((resolve, reject) =>
      http.get({ port: server.address().port, path, headers: { authorization: "Bearer x", ...headers } }, (res) => {
        const c = [];
        res.on("data", (d) => c.push(d));
        res.on("end", () => resolve({ headers: res.headers, body: Buffer.concat(c) }));
      }).on("error", reject)
    );
  try {
    await fn(get);
  } finally {
    server.close();
  }
}

test("respostas grandes saem em gzip só para quem aceita", () =>
  serve(async (get) => {
    const plain = await get("/api/docs/player-personal", {});
    assert.equal(plain.headers["content-encoding"], undefined);
    const zip = await get("/api/docs/player-personal", { "accept-encoding": "gzip, br" });
    assert.equal(zip.headers["content-encoding"], "gzip");
    assert.ok(zip.body.length < plain.body.length / 3);
    assert.deepEqual(zlib.gunzipSync(zip.body), plain.body);
    assert.equal(JSON.parse(plain.body).docs.length, 200);
    const small = await get("/health", { "accept-encoding": "gzip" });
    assert.equal(small.headers["content-encoding"], undefined);
  }));

test("presença: ausente aguenta batidas espaçadas, online não", (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const p = createPresence();
  p.beat("a", "away");
  p.beat("b", "online");
  t.mock.timers.tick(130 * 1000);
  assert.equal(p.status("a"), "away");
  assert.equal(p.status("b"), "offline");
  t.mock.timers.tick(200 * 1000);
  assert.equal(p.status("a"), "offline");
});
