// Login do app de computador pelo navegador (código de uso único + PKCE).
//
// O app guarda um segredo e manda só o hash dele (desafio). A pessoa, já logada
// no navegador, confirma e recebe um código que vale 2 minutos. O código só vira
// sessão junto com o segredo, então quem interceptar o link não consegue entrar.
import crypto from "node:crypto";
import { httpError } from "./auth.js";

const TTL_MS = 2 * 60 * 1000;
const MAX = 2000;
const sha = (v) => crypto.createHash("sha256").update(v).digest("base64url");

export function createDesktopLogin({ now = () => Date.now() } = {}) {
  const codes = new Map(); // hash do código -> { challenge, user, exp }
  const clean = () => {
    for (const [k, v] of codes) if (v.exp <= now()) codes.delete(k);
  };
  return {
    issue(user, challenge) {
      if (!/^[\w-]{43}$/.test(String(challenge || ""))) throw httpError(400, "Pedido de login inválido. Comece de novo pelo aplicativo.");
      clean();
      // Um pedido por pessoa: o mais novo cancela o anterior.
      for (const [k, v] of codes) if (v.user.uid === user.uid) codes.delete(k);
      if (codes.size >= MAX) throw httpError(503, "Muitos logins ao mesmo tempo. Tente de novo em um minuto.");
      const code = crypto.randomBytes(32).toString("base64url");
      codes.set(sha(code), { challenge, user, exp: now() + TTL_MS });
      return code;
    },
    redeem(code, verifier) {
      clean();
      const key = sha(String(code || ""));
      const hit = codes.get(key);
      codes.delete(key); // uma tentativa só, certa ou errada
      const a = Buffer.from(sha(String(verifier || "")));
      if (!hit || !crypto.timingSafeEqual(a, Buffer.from(hit.challenge))) throw httpError(401, "Código de login vencido. Tente entrar de novo.");
      return hit.user;
    },
  };
}
