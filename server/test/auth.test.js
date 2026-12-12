// Testes do login (rode com: npm test, dentro de server/).
import { test } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { createAuth, parseAllowedEmails } from "../src/auth.js";

const BASE = "https://ep-x.neonauth.c-1.us-east-1.aws.neon.tech/neondb/auth";
const ORIGIN = new URL(BASE).origin;
const { publicKey, privateKey } = crypto.generateKeyPairSync("ed25519");
const other = crypto.generateKeyPairSync("ed25519");
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "k1", alg: "EdDSA" };

let jwksCalls = 0;
const fetchJwks = async (url) => {
  assert.equal(url, `${BASE}/.well-known/jwks.json`);
  jwksCalls++;
  return { ok: true, json: async () => ({ keys: [jwk] }) };
};

function jwt(claims = {}, { key = privateKey, kid = "k1", alg = "EdDSA" } = {}) {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  const h = enc({ alg, kid, typ: "JWT" });
  const p = enc({
    sub: "u-123",
    email: "Ana@Gmail.com",
    name: "Ana",
    image: null,
    emailVerified: true,
    iss: ORIGIN,
    aud: ORIGIN,
    exp: Math.floor(Date.now() / 1000) + 900,
    ...claims,
  });
  const sig = crypto.sign(null, Buffer.from(`${h}.${p}`), key).toString("base64url");
  return `${h}.${p}.${sig}`;
}

const make = (emails = "ana@gmail.com") =>
  createAuth({ neonAuthUrl: BASE, sessionSecret: "x".repeat(32), allowedEmails: parseAllowedEmails(emails), fetchImpl: fetchJwks });

test("lista de e-mails ignora maiúsculas, espaços e separadores", () => {
  assert.deepEqual([...parseAllowedEmails(" Ana@Gmail.com, bia@x.com;carl@y.com\nd@z.com ")], [
    "ana@gmail.com", "bia@x.com", "carl@y.com", "d@z.com",
  ]);
});

test("token válido do Neon gera sessão; chaves ficam em cache", async () => {
  const auth = make();
  jwksCalls = 0;
  const user = await auth.verifyNeonToken(jwt());
  assert.deepEqual(user, { uid: "neon:u-123", email: "ana@gmail.com", name: "Ana", picture: null });
  await auth.verifyNeonToken(jwt());
  assert.equal(jwksCalls, 1);
  const session = auth.createSession(user);
  assert.equal(auth.readSession(session).uid, "neon:u-123");
  assert.equal(auth.readSession(session + "x"), null);
});

test("recusa assinatura falsa, algoritmo errado, outro emissor, expirado e e-mail não confirmado", async () => {
  const auth = make();
  const tok = jwt();
  const [h, p] = tok.split(".");
  const forged = `${h}.${Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(p, "base64url")), email: "ana@gmail.com", sub: "hacker" })).toString("base64url")}.${tok.split(".")[2]}`;
  await assert.rejects(auth.verifyNeonToken(forged), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({}, { key: other.privateKey })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({}, { alg: "HS256" })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({}, { kid: "desconhecida" })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({ iss: "https://evil.example" })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({ aud: "https://evil.example" })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({ exp: 1 })), { status: 401 });
  await assert.rejects(auth.verifyNeonToken(jwt({ emailVerified: false })), { status: 403 });
  await assert.rejects(auth.verifyNeonToken("lixo"), { status: 400 });
});

test("e-mail fora da lista é recusado; tirar da lista derruba a sessão", async () => {
  await assert.rejects(make("bia@gmail.com").verifyNeonToken(jwt()), { status: 403 });
  const token = make().createSession({ uid: "neon:u-123", email: "ana@gmail.com" });
  assert.ok(make().readSession(token));
  assert.equal(make("bia@gmail.com").readSession(token), null);
});

test("\"*\" libera qualquer e-mail confirmado, mas ainda exige confirmação", async () => {
  const auth = make("*");
  const user = await auth.verifyNeonToken(jwt({ email: "qualquer@x.com", sub: "z" }));
  assert.equal(user.email, "qualquer@x.com");
  await assert.rejects(auth.verifyNeonToken(jwt({ email: "qualquer@x.com", emailVerified: false })), { status: 403 });
  assert.ok(auth.readSession(auth.createSession(user)));
});
