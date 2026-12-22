// Link público da ficha: só leitura, para mostrar o personagem a quem não está
// na mesa. O dono cria e desliga; o link é um código aleatório guardado aqui,
// nunca na ficha (assim ninguém copia o código de outra pessoa para a própria).

import { randomBytes } from "node:crypto";

export const SHARES_SCHEMA = `
CREATE TABLE IF NOT EXISTS sheet_shares (
  token TEXT PRIMARY KEY,
  char_id TEXT NOT NULL UNIQUE,
  owner_uid TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
`;

export const SHARE_TOKEN = /^[A-Za-z0-9_-]{24}$/;
const CACHE_MS = 60 * 1000;
/** Partes da ficha que não saem no link: dono, mesas, anotações e controles internos. */
const PRIVATE = ["uid", "groups", "groupHidden", "notes", "guide", "timelineSeen", "sessionCopyOf", "sessionUntil", "selfEffects", "mood"];

/** A ficha como aparece para quem tem o link. */
export function publicSheet(data) {
  const out = { ...(data && typeof data === "object" ? data : {}) };
  for (const k of PRIVATE) delete out[k];
  return out;
}

export function createShares(pool, now = Date.now) {
  const q = (text, params) => pool.query(text, params);
  const cache = new Map(); // token -> { sheet, at }
  return {
    async ensureSchema() {
      await q(SHARES_SCHEMA);
    },
    async get(charId, uid) {
      const { rows } = await q(`SELECT token FROM sheet_shares WHERE char_id = $1 AND owner_uid = $2`, [charId, uid]);
      return rows[0]?.token || null;
    },
    /** Cria (ou devolve o que já existe). null se a ficha não é desta pessoa. */
    async create(charId, uid) {
      const { rows: own } = await q(`SELECT 1 FROM docs WHERE collection = 'player-personal' AND id = $1 AND owner_uid = $2 AND NOT deleted`, [charId, uid]);
      if (!own.length) return null;
      await q(`INSERT INTO sheet_shares (token, char_id, owner_uid, created_at) VALUES ($1, $2, $3, $4) ON CONFLICT (char_id) DO NOTHING`, [randomBytes(18).toString("base64url"), charId, uid, now()]);
      return this.get(charId, uid);
    },
    async revoke(charId, uid) {
      const { rows } = await q(`DELETE FROM sheet_shares WHERE char_id = $1 AND owner_uid = $2 RETURNING token`, [charId, uid]);
      rows.forEach((r) => cache.delete(r.token)); // desligou: some na hora
      return rows.length > 0;
    },
    /** A ficha pública, ou null (link desligado ou ficha apagada). */
    async read(token) {
      if (!SHARE_TOKEN.test(String(token))) return null;
      const hit = cache.get(token);
      if (hit && now() - hit.at < CACHE_MS) return hit.sheet;
      const { rows } = await q(
        `SELECT d.data FROM sheet_shares s JOIN docs d ON d.collection = 'player-personal' AND d.id = s.char_id AND d.owner_uid = s.owner_uid AND NOT d.deleted WHERE s.token = $1`,
        [token]
      );
      const sheet = rows[0] ? publicSheet(rows[0].data) : null;
      cache.set(token, { sheet, at: now() });
      if (cache.size > 500) cache.delete(cache.keys().next().value);
      return sheet;
    },
  };
}
