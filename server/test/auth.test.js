// Testes do login (rode com: npm test, dentro de server/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { createAuth, parseAllowedEmails } from "../src/auth.js";

const CID = "cid.apps.googleusercontent.com";
const google = (info) => async () => ({
  ok: true,
  json: async () => ({
    aud: CID,
    iss: "https://accounts.google.com",
    exp: String(Math.floor(Date.now() / 1000) + 3600),
    email_verified: "true",
    sub: "42",
    email: "ana@gmail.com",
    name: "Ana",
    ...info,
  }),
});
const make = (fetchImpl, emails = "ana@gmail.com") =>
  createAuth({ googleClientId: CID, sessionSecret: "x".repeat(32), allowedEmails: parseAllowedEmails(emails), fetchImpl });
const CRED = "c".repeat(40);

test("lista de e-mails ignora maiúsculas, espaços e separadores", () => {
  assert.deepEqual([...parseAllowedEmails(" Ana@Gmail.com, bia@x.com;carl@y.com\nd@z.com ")], [
    "ana@gmail.com", "bia@x.com", "carl@y.com", "d@z.com",
  ]);
});

test("login liberado gera sessão válida", async () => {
  const auth = make(google({}));
  const user = await auth.verifyGoogleCredential(CRED);
  assert.equal(user.uid, "google:42");
  const token = auth.createSession(user);
  assert.equal(auth.readSession(token).email, "ana@gmail.com");
  assert.equal(auth.readSession(token + "x"), null);
  assert.equal(auth.readSession("lixo"), null);
});

test("recusa e-mail fora da lista, outro app, e-mail não verificado e token expirado", async () => {
  await assert.rejects(make(google({ email: "eve@gmail.com" })).verifyGoogleCredential(CRED), { status: 403 });
  await assert.rejects(make(google({ aud: "outro" })).verifyGoogleCredential(CRED), { status: 401 });
  await assert.rejects(make(google({ email_verified: "false" })).verifyGoogleCredential(CRED), { status: 401 });
  await assert.rejects(make(google({ exp: "1" })).verifyGoogleCredential(CRED), { status: 401 });
  await assert.rejects(make(async () => ({ ok: false })).verifyGoogleCredential(CRED), { status: 401 });
});

test("tirar o e-mail da lista derruba a sessão", async () => {
  const token = make(google({})).createSession({ uid: "google:42", email: "ana@gmail.com" });
  assert.ok(make(google({})).readSession(token));
  assert.equal(make(google({}), "bia@gmail.com").readSession(token), null);
});
