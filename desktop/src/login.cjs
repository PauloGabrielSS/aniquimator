// Login pelo navegador do PC (o Google recusa login dentro de aplicativos).
//
// 1. O app cria um segredo e abre o site no navegador só com o "desafio" (hash).
// 2. A pessoa confirma no navegador; o site volta por aniquimator://login?code=...
// 3. O app troca código + segredo pela sessão. Sem o segredo, o código não serve.
const crypto = require("node:crypto");

const TTL_MS = 10 * 60 * 1000;

function createLogin({ site, now = () => Date.now() }) {
  let pending = null;
  return {
    start() {
      const verifier = crypto.randomBytes(32).toString("base64url");
      const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
      pending = { verifier, at: now() };
      return `${site}/#/desktop-login?c=${challenge}`;
    },
    /** Recebe o endereço aniquimator://... e devolve { code, verifier } ou null. */
    finish(link) {
      const code = codeFrom(link);
      if (!code || !pending) return null;
      const { verifier, at } = pending;
      pending = null;
      return now() - at > TTL_MS ? null : { code, verifier };
    },
  };
}

function codeFrom(link) {
  try {
    const u = new URL(link);
    if (u.protocol !== "aniquimator:" || (u.hostname || u.pathname.replace(/\//g, "")) !== "login") return null;
    const code = u.searchParams.get("code") || "";
    return /^[\w-]{20,200}$/.test(code) ? code : null;
  } catch {
    return null;
  }
}

const linkFromArgs = (argv) => (argv || []).find((a) => typeof a === "string" && a.startsWith("aniquimator://")) || null;

module.exports = { createLogin, codeFrom, linkFromArgs };
