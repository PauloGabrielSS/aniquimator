import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import { createApp } from "../src/app.js";

function fakeDeps() {
  const calls = { maxSeq: 0, changesSince: 0, key: 0, getImage: 0 };
  let hint = null;
  const png = "data:image/png;base64," + Buffer.from("PNGDATA").toString("base64");
  const store = {
    async maxSeq() {
      calls.maxSeq++;
      hint = Math.max(hint ?? 0, 10);
      return 10;
    },
    seqHint: () => hint,
    async changesSince() {
      calls.changesSince++;
      return [];
    },
    async getImage() {
      calls.getImage++;
      return png;
    },
  };
  const groups = {
    async key() {
      calls.key++;
      return { key: "g1:1", ids: ["g1"] };
    },
    async seen() {},
  };
  const auth = { readSession: (t) => (t === "ok" ? { uid: "u1", name: "U" } : null) };
  return { store, groups, auth, calls, png };
}

async function call(handler, path, token = "ok") {
  const server = http.createServer(handler);
  await new Promise((r) => server.listen(0, r));
  const { port } = server.address();
  const res = await fetch(`http://127.0.0.1:${port}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  const body = res.headers.get("content-type")?.includes("json") ? await res.json() : Buffer.from(await res.arrayBuffer());
  server.close();
  return { status: res.status, body, headers: res.headers };
}

test("/api/changes responde da memória quando nada mudou", async () => {
  const d = fakeDeps();
  const handler = createApp({ store: d.store, groups: d.groups, auth: d.auth, chat: null });
  const first = await call(handler, "/api/changes?since=0");
  assert.equal(first.status, 200);
  assert.equal(first.body.seq, 10);
  assert.equal(d.calls.changesSince, 1);
  const second = await call(handler, "/api/changes?since=10");
  assert.equal(second.status, 200);
  assert.deepEqual(second.body.changes, []);
  assert.equal(second.body.groupsKey, "g1:1");
  assert.equal(d.calls.changesSince, 1, "não consultou o banco de novo");
  assert.equal(d.calls.key, 1);
});

test("/api/img serve a imagem com cache longo e confere o hash", async () => {
  const d = fakeDeps();
  const handler = createApp({ store: d.store, groups: d.groups, auth: d.auth, chat: null });
  const hash = crypto.createHash("md5").update(d.png).digest("hex").slice(0, 16);
  const ok = await call(handler, `/api/img/group/g1/${hash}`, null);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("content-type"), "image/png");
  assert.match(ok.headers.get("cache-control"), /immutable/);
  assert.equal(ok.body.toString(), "PNGDATA");
  await call(handler, `/api/img/group/g1/${hash}`, null);
  assert.equal(d.calls.getImage, 1, "segunda vez veio do cache");
  const bad = await call(handler, `/api/img/group/g1/0000000000000000`, null);
  assert.equal(bad.status, 404);
});
