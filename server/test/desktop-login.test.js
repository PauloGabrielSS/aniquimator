import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import { createDesktopLogin } from "../src/desktop-login.js";
import { createAuth, parseAllowedEmails } from "../src/auth.js";
import { createApp } from "../src/app.js";

const verifier = crypto.randomBytes(32).toString("base64url");
const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
const user = { uid: "neon:1", email: "ana@x.com", name: "Ana", picture: null };

test("código vale uma vez, só com o segredo certo e por 2 minutos", () => {
  let t = 0;
  const d = createDesktopLogin({ now: () => t });
  const a = d.issue(user, challenge);
  assert.deepEqual(d.redeem(a, verifier), user);
  assert.throws(() => d.redeem(a, verifier), /vencido/);
  const b = d.issue(user, challenge);
  assert.throws(() => d.redeem(b, "errado"), /vencido/);
  assert.throws(() => d.redeem(b, verifier), /vencido/);
  const c = d.issue(user, challenge);
  t = 121000;
  assert.throws(() => d.redeem(c, verifier), /vencido/);
});

test("pedido novo cancela o anterior e desafio malformado é recusado", () => {
  const d = createDesktopLogin();
  const a = d.issue(user, challenge);
  d.issue(user, challenge);
  assert.throws(() => d.redeem(a, verifier), /vencido/);
  assert.throws(() => d.issue(user, "curto"), /inválido/);
});

test("rotas: pedir código exige login; trocar devolve sessão válida", async () => {
  const auth = createAuth({ neonAuthUrl: "https://n.x/auth", sessionSecret: "x".repeat(32), allowedEmails: parseAllowedEmails("*") });
  const store = { getProfile: async () => ({ name: "Ana B." }) };
  const handler = createApp({ store, groups: {}, chat: {}, offers: {}, history: {}, auth, log: { error() {}, log() {} } });
  const server = http.createServer(handler);
  await new Promise((r) => server.listen(0, r));
  const call = async (path, body, token) => {
    const res = await fetch(`http://127.0.0.1:${server.address().port}${path}`, { method: "POST", headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  assert.equal((await call("/api/auth/desktop", { challenge })).status, 401);
  const { body } = await call("/api/auth/desktop", { challenge }, auth.createSession(user));
  const ok = await call("/api/auth/desktop/finish", { code: body.code, verifier });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.user.name, "Ana B.");
  assert.equal(auth.readSession(ok.body.token).uid, user.uid);
  assert.equal((await call("/api/auth/desktop/finish", { code: body.code, verifier })).status, 401);
  server.close();
});
