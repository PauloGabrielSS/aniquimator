// Diário da campanha: mundo, lugares, personagens, vilões, mistérios e sessões.
// Uma linha por anotação. O que é segredo só sai da API para o mestre.

import { randomBytes } from "node:crypto";

export const JOURNAL_KINDS = ["world", "place", "npc", "villain", "mystery", "session"];
export const JOURNAL_LIMITS = { entries: 400, title: 120, body: 8000 };

export const JOURNAL_SCHEMA = `
CREATE TABLE IF NOT EXISTS group_journal (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  secret BOOLEAN NOT NULL DEFAULT false,
  data JSONB,
  author_uid TEXT NOT NULL,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS group_journal_group_idx ON group_journal (group_id, created_at);
`;

const whole = (v, max) => Math.max(0, Math.min(max, Math.trunc(Number(v)) || 0));

/** Anotação conferida. Lança Error com a mensagem para a tela. Segredo é só do mestre. */
export function cleanEntry(body, master) {
  const kind = JOURNAL_KINDS.includes(body?.kind) ? body.kind : null;
  if (!kind) throw new Error("Tipo de anotação desconhecido.");
  const title = String(body.title ?? "").replace(/\s+/g, " ").trim();
  const text = String(body.body ?? "").trim();
  if (!title) throw new Error("Dê um título à anotação.");
  if (title.length > JOURNAL_LIMITS.title) throw new Error(`O título pode ter até ${JOURNAL_LIMITS.title} caracteres.`);
  if (text.length > JOURNAL_LIMITS.body) throw new Error(`O texto pode ter até ${JOURNAL_LIMITS.body} caracteres.`);
  const d = kind === "session" && master && body.data && typeof body.data === "object" ? body.data : null;
  return {
    kind,
    title,
    body: text,
    secret: master && body.secret === true,
    data: d && { exp: whole(d.exp, 99), fabula: whole(d.fabula, 999), ultima: whole(d.ultima, 999), players: whole(d.players, 40) },
  };
}

const row = (r) => ({
  id: r.id,
  kind: r.kind,
  title: r.title,
  body: r.body,
  secret: !!r.secret,
  data: r.data || null,
  uid: r.author_uid,
  createdAt: Number(r.created_at),
  updatedAt: Number(r.updated_at),
});

export function createJournal(pool, now = Date.now) {
  const q = (text, params) => pool.query(text, params);
  return {
    async ensureSchema() {
      await q(JOURNAL_SCHEMA);
    },
    async list(groupId, master) {
      const { rows } = await q(`SELECT * FROM group_journal WHERE group_id = $1 AND ($2 OR NOT secret) ORDER BY created_at`, [groupId, !!master]);
      return rows.map(row);
    },
    async get(groupId, id) {
      const { rows } = await q(`SELECT * FROM group_journal WHERE group_id = $1 AND id = $2`, [groupId, id]);
      return rows[0] ? row(rows[0]) : null;
    },
    /** null = diário cheio. */
    async create(groupId, uid, e) {
      const id = "j" + randomBytes(9).toString("base64url");
      const t = now();
      const { rows } = await q(
        `INSERT INTO group_journal (id, group_id, kind, title, body, secret, data, author_uid, created_at, updated_at)
         SELECT $1, $2, $3, $4, $5, $6, $7::jsonb, $8, $9, $9
         WHERE (SELECT count(*) FROM group_journal WHERE group_id = $2) < ${JOURNAL_LIMITS.entries}
         RETURNING *`,
        [id, groupId, e.kind, e.title, e.body, e.secret, e.data ? JSON.stringify(e.data) : null, uid, t]
      );
      return rows[0] ? row(rows[0]) : null;
    },
    /** null = mudou desde `base` (outra pessoa gravou antes). */
    async update(groupId, id, e, base) {
      const { rows } = await q(
        `UPDATE group_journal SET kind = $3, title = $4, body = $5, secret = $6, data = COALESCE($7::jsonb, data), updated_at = GREATEST($8, updated_at + 1)
         WHERE group_id = $1 AND id = $2 AND updated_at = $9 RETURNING *`,
        [groupId, id, e.kind, e.title, e.body, e.secret, e.data ? JSON.stringify(e.data) : null, now(), Number(base) || 0]
      );
      return rows[0] ? row(rows[0]) : null;
    },
    async remove(groupId, id) {
      await q(`DELETE FROM group_journal WHERE group_id = $1 AND id = $2`, [groupId, id]);
    },
  };
}
