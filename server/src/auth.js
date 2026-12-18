// Login (Neon Auth) e sessão própria do Aniquimator.
//
// 1. A pessoa entra no site com Google, Discord ou com e-mail e senha. Quem cuida
//    disso é o Neon Auth, que devolve um token assinado (JWT, EdDSA).
// 2. A API confere a assinatura com as chaves públicas do Neon Auth, se o
//    e-mail foi confirmado e se está na lista ALLOWED_EMAILS ("*" = qualquer um).
// 3. A API devolve uma sessão própria (30 dias), usada nas próximas chamadas.

import crypto from "node:crypto";

const SESSION_DAYS = 30;
const JWKS_MIN_REFRESH_MS = 60 * 1000;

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

export function createAuth({ neonAuthUrl, sessionSecret, allowedEmails, fetchImpl = fetch, now = () => Date.now() }) {
  if (!sessionSecret || sessionSecret.length < 16) {
    throw new Error("SESSION_SECRET ausente ou curto demais (mínimo 16 caracteres).");
  }

  const sign = (payload) =>
    crypto.createHmac("sha256", sessionSecret).update(payload).digest("base64url");

  // "*" na lista libera qualquer e-mail confirmado.
  function isAllowed(email) {
    const e = String(email || "").toLowerCase();
    return Boolean(e) && (allowedEmails.has("*") || allowedEmails.has(e));
  }

  // ---- Chaves públicas do Neon Auth (JWKS), com cache ----
  const base = String(neonAuthUrl || "").replace(/\/+$/, "");
  const origin = base ? new URL(base).origin : "";
  let jwks = { keys: new Map(), fetchedAt: 0 };

  async function refreshJwks() {
    const res = await fetchImpl(`${base}/.well-known/jwks.json`);
    if (!res.ok) throw httpError(502, "Não foi possível falar com o Neon Auth.");
    const body = await res.json();
    const keys = new Map();
    for (const jwk of body.keys || []) {
      try {
        keys.set(jwk.kid, crypto.createPublicKey({ key: jwk, format: "jwk" }));
      } catch {
        /* chave em formato desconhecido: ignora */
      }
    }
    jwks = { keys, fetchedAt: now() };
  }

  async function getKey(kid) {
    if (!jwks.keys.has(kid) && now() - jwks.fetchedAt > JWKS_MIN_REFRESH_MS) await refreshJwks();
    return jwks.keys.get(kid);
  }

  function decodePart(part) {
    try {
      return JSON.parse(Buffer.from(part, "base64url").toString("utf8"));
    } catch {
      throw httpError(401, "Login inválido.");
    }
  }

  async function verifyNeonToken(token) {
    if (!base) throw httpError(500, "NEON_AUTH_URL não configurado no servidor.");
    if (typeof token !== "string" || token.split(".").length !== 3) {
      throw httpError(400, "Token de login ausente.");
    }
    const [h, p, s] = token.split(".");
    const header = decodePart(h);
    if (header.alg !== "EdDSA") throw httpError(401, "Login inválido.");
    const key = await getKey(header.kid);
    if (!key) throw httpError(401, "Login inválido.");
    const ok = crypto.verify(null, Buffer.from(`${h}.${p}`), key, Buffer.from(s, "base64url"));
    if (!ok) throw httpError(401, "Login inválido.");

    const claims = decodePart(p);
    const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    if (claims.iss !== origin || !aud.includes(origin)) throw httpError(401, "Login emitido para outro aplicativo.");
    if (!claims.exp || claims.exp * 1000 < now()) throw httpError(401, "Login expirado. Entre de novo.");
    if (claims.banned) throw httpError(403, "Conta bloqueada.");

    const email = String(claims.email || "").toLowerCase();
    if (claims.emailVerified !== true) {
      throw httpError(403, "Confirme o seu e-mail antes de entrar: com o código enviado ou, se usou o Discord, nas configurações da conta do Discord.");
    }
    if (!isAllowed(email)) {
      throw httpError(403, `O e-mail ${email} não está liberado. Peça para adicionarem em ALLOWED_EMAILS.`);
    }
    return {
      uid: `neon:${claims.sub}`,
      email,
      name: claims.name || email.split("@")[0],
      picture: claims.image || null,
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

  return { verifyNeonToken, createSession, readSession, isAllowed };
}

export function httpError(status, message) {
  const err = new Error(message);
  err.status = status;
  return err;
}
