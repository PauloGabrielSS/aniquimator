// Login com Google e sessão própria do Aniquimator.
//
// 1. O navegador recebe do Google um "ID token" (prova de quem é a pessoa).
// 2. A API confere esse token direto com o Google e se o e-mail está na
//    lista ALLOWED_EMAILS.
// 3. A API devolve uma sessão assinada (válida por 30 dias), usada nas
//    próximas chamadas. Assim ninguém precisa logar de novo toda hora.

import crypto from "node:crypto";

const SESSION_DAYS = 30;
const GOOGLE_ISSUERS = new Set(["accounts.google.com", "https://accounts.google.com"]);

export function parseAllowedEmails(value) {
  return new Set(
    String(value || "")
      .split(/[\s,;]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean)
  );
}

function b64url(buf) {
  return Buffer.from(buf).toString("base64url");
}

export function createAuth({ googleClientId, sessionSecret, allowedEmails, fetchImpl = fetch, now = () => Date.now() }) {
  if (!sessionSecret || sessionSecret.length < 16) {
    throw new Error("SESSION_SECRET ausente ou curto demais (mínimo 16 caracteres).");
  }

  const sign = (payload) =>
    crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");

  function isAllowed(email) {
    return allowedEmails.has(String(email || "").toLowerCase());
  }

  async function verifyGoogleCredential(credential) {
    if (!googleClientId) throw httpError(500, "GOOGLE_CLIENT_ID não configurado no servidor.");
    if (typeof credential !== "string" || credential.length < 20) {
      throw httpError(400, "Credencial do Google ausente.");
    }
    const res = await fetchImpl(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!res.ok) throw httpError(401, "Login do Google inválido ou expirado.");
    const info = await res.json();
    if (info.aud !== googleClientId) throw httpError(401, "Login emitido para outro aplicativo.");
    if (!GOOGLE_ISSUERS.has(info.iss)) throw httpError(401, "Emissor do login inválido.");
    if (Number(info.exp) * 1000 < now()) throw httpError(401, "Login do Google expirado.");
    if (info.email_verified !== true && info.email_verified !== "true") {
      throw httpError(401, "E-mail do Google não verificado.");
    }
    const email = String(info.email || "").toLowerCase();
    if (!isAllowed(email)) {
      throw httpError(403, `O e-mail ${email} não está liberado. Peça para adicionarem em ALLOWED_EMAILS.`);
    }
    return {
      uid: `google:${info.sub}`,
      email,
      name: info.name || email.split("@")[0],
      picture: info.picture || null,
    };
  }

  function createSession(user) {
    const payload = b64url(
      JSON.stringify({ ...user, exp: now() + SESSION_DAYS * 24 * 3600 * 1000 })
    );
    return `${payload}.${sign(payload)}`;
  }

  // Retorna o usuário da sessão ou null.
  function readSession(token) {
    if (typeof token !== "string") return null;
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expected = sign(payload);
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    let data;
    try {
      data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    } catch {
      return null;
    }
    if (!data.exp || data.exp < now()) return null;
    // Se o e-mail sair da lista, a sessão deixa de valer na hora.
    if (!isAllowed(data.email)) return null;
    const { exp, ...user } = data;
    return user;
  }

  return { verifyGoogleCredential, createSession, readSession, isAllowed };
}

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
