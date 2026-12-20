// Como se entra no grupo pelo link ou pelo código: direto, com senha ou com a
// autorização do mestre. Quem o mestre adiciona por e-mail entra sempre direto.
import crypto from "node:crypto";
import { promisify } from "node:util";

export const JOIN_MODES = ["link", "password", "approval"];
export const PASS = { min: 4, max: 64 };
const scrypt = promisify(crypto.scrypt);

const plain = (v) => String(v ?? "").normalize("NFKC").trim();

/** Senha para guardar: "sal:resumo". Lança Error com a mensagem para a tela. */
export async function hashPass(value) {
  const pass = plain(value);
  if (pass.length < PASS.min || pass.length > PASS.max) throw new Error(`A senha precisa ter de ${PASS.min} a ${PASS.max} caracteres.`);
  const salt = crypto.randomBytes(16).toString("base64url");
  return `${salt}:${(await scrypt(pass, salt, 32)).toString("base64url")}`;
}

export async function passMatches(value, saved) {
  const [salt, hash] = String(saved || "").split(":");
  const pass = plain(value);
  if (!salt || !hash || !pass || pass.length > PASS.max) return false;
  const want = Buffer.from(hash, "base64url");
  const got = await scrypt(pass, salt, 32);
  return want.length === got.length && crypto.timingSafeEqual(want, got);
}

/** Tentativas de senha: 5 erros em 10 min bloqueiam a pessoa naquele grupo. Só em memória. */
export function createTries(now = Date.now, max = 5, windowMs = 10 * 60 * 1000) {
  const tries = new Map();
  const get = (key) => {
    const t = tries.get(key);
    return t && now() - t.at < windowMs ? t : null;
  };
  return {
    blocked: (key) => (get(key)?.n || 0) >= max,
    /** Conta antes de conferir, para várias tentativas ao mesmo tempo não passarem. */
    count(key) {
      if (tries.size > 2000) for (const [k, t] of tries) if (now() - t.at >= windowMs) tries.delete(k);
      const t = get(key);
      tries.set(key, t ? { ...t, n: t.n + 1 } : { n: 1, at: now() });
    },
    clear: (key) => tries.delete(key),
  };
}
