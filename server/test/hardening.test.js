// Proteções da auditoria de dezembro/2026: coleções conhecidas, imagens só raster e cabeçalhos.
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import crypto from "node:crypto";
import { createApp } from "../src/app.js";
import { COLLECTIONS } from "../src/store.js";

const SVG = "data:image/svg+xml;base64," + Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>').toString("base64");
const PNG = "data:image/png;base64,iVBORw0KGgo=";
const md5 = (s) => crypto.createHash("md5").update(s).digest("hex").slice(0, 16);

async function start(store) {
  const auth = { readSession: (t) => (t ? { uid: t, name: t } : null) };
  const server = http.createServer(createApp({ store, groups: { async seen() {}, key: async () => ({ ids: [] }) }, auth, chat: null, log: { error() {} } }));
  await new Promise((r) => server.listen(0, r));
  return { server, base: `http://127.0.0.1:${server.address().port}` };
}

test("a API só grava nas coleções conhecidas", async () => {
  const saved = [];
  const store = {
    putDoc: async (c, id) => (saved.push(`${c}/${id}`), { ok: true, seq: 1 }),
    docOwner: async () => null,
    listCollection: async () => [],
    maxSeq: async () => 1,
  };
  const { server, base } = await start(store);
  const put = (c) => fetch(`${base}/api/docs/${c}/x1`, { method: "PUT", headers: { Authorization: "Bearer ana", "Content-Type": "application/json" }, body: JSON.stringify({ data: { a: 1 } }) });
  try {
    assert.equal((await put("inventada")).status, 400);
    assert.equal((await put("npc-personal")).status, 200);
    const imp = await fetch(`${base}/api/import`, { method: "POST", headers: { Authorization: "Bearer ana", "Content-Type": "application/json" }, body: JSON.stringify({ docs: [{ collection: "lixo", id: "a", data: {} }, { collection: "encounters", id: "b", data: {} }] }) });
    assert.deepEqual(await imp.json(), { imported: 1, skipped: 1 });
    assert.deepEqual(saved, ["npc-personal/x1", "encounters/b"]);
    assert.ok(COLLECTIONS.includes("rolls") && COLLECTIONS.includes("player-personal"));
  } finally {
    server.close();
  }
});

test("imagens: SVG não é servido e as respostas levam nosniff", async () => {
  const imgs = { a: SVG, b: PNG };
  const { server, base } = await start({ getImage: async (_k, id) => imgs[id] || null });
  try {
    const svg = await fetch(`${base}/api/img/char/a/${md5(SVG)}`);
    assert.equal(svg.status, 404);
    assert.equal(svg.headers.get("x-content-type-options"), "nosniff");
    const png = await fetch(`${base}/api/img/char/b/${md5(PNG)}`);
    assert.equal(png.status, 200);
    assert.equal(png.headers.get("x-content-type-options"), "nosniff");
    assert.match(png.headers.get("content-security-policy"), /sandbox/);
  } finally {
    server.close();
  }
});

test("CORS: com lista em ALLOWED_ORIGIN, só as origens da lista recebem resposta", async () => {
  const auth = { readSession: () => null };
  const server = http.createServer(createApp({ store: {}, groups: {}, auth, chat: null, allowedOrigin: "https://aniquimator.onrender.com, http://localhost:3000", log: { error() {} } }));
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const pre = (origin) => fetch(`${base}/api/me`, { method: "OPTIONS", headers: { Origin: origin } });
  try {
    assert.equal((await pre("https://aniquimator.onrender.com")).headers.get("access-control-allow-origin"), "https://aniquimator.onrender.com");
    assert.equal((await pre("http://localhost:3000")).headers.get("access-control-allow-origin"), "http://localhost:3000");
    assert.equal((await pre("https://mal.example")).headers.get("access-control-allow-origin"), null);
    const err = await fetch(`${base}/api/me`, { headers: { Origin: "http://localhost:3000" } });
    assert.equal(err.status, 401);
    assert.equal(err.headers.get("access-control-allow-origin"), "http://localhost:3000");
  } finally {
    server.close();
  }
});
