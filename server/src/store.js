// Acesso ao Postgres. Uma tabela genérica de documentos (como o Firestore),
// com dono, exclusão lógica e um número de sequência para sincronizar mudanças.

export const SCHEMA_SQL = `
CREATE SEQUENCE IF NOT EXISTS docs_seq;

CREATE TABLE IF NOT EXISTS users (
  uid TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  picture TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS docs (
  collection TEXT NOT NULL,
  id TEXT NOT NULL,
  owner_uid TEXT NOT NULL,
  data JSONB NOT NULL,
  deleted BOOLEAN NOT NULL DEFAULT false,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL,
  seq BIGINT NOT NULL DEFAULT nextval('docs_seq'),
  PRIMARY KEY (collection, id)
);

CREATE INDEX IF NOT EXISTS docs_seq_idx ON docs (seq);
CREATE INDEX IF NOT EXISTS docs_owner_idx ON docs (owner_uid);
`;

export const SQL = {
  upsertUser: `
    INSERT INTO users (uid, email, name, picture)
    VALUES ($1, $2, $3, $4)
    ON CONFLICT (uid) DO UPDATE
      SET email = EXCLUDED.email, name = EXCLUDED.name,
          picture = EXCLUDED.picture, last_login = now()`,

  maxSeq: `SELECT COALESCE(MAX(seq), 0)::bigint AS seq FROM docs`,

  listCollection: `
    SELECT id, data, seq FROM docs
    WHERE collection = $1 AND NOT deleted`,

  getDoc: `
    SELECT id, data, owner_uid, deleted, seq FROM docs
    WHERE collection = $1 AND id = $2`,

  // Grava se o documento é novo, se já é seu ou se tinha sido excluído.
  // Se pertence a outra pessoa, nenhuma linha volta (o servidor responde 403).
  upsertDoc: `
    INSERT INTO docs (collection, id, owner_uid, data, deleted, created_at, updated_at, seq)
    VALUES ($1, $2, $3, $4::jsonb, false, $5, $5, nextval('docs_seq'))
    ON CONFLICT (collection, id) DO UPDATE
      SET data = EXCLUDED.data,
          owner_uid = EXCLUDED.owner_uid,
          deleted = false,
          updated_at = EXCLUDED.updated_at,
          seq = nextval('docs_seq')
      WHERE docs.owner_uid = EXCLUDED.owner_uid OR docs.deleted
    RETURNING seq`,

  deleteDoc: `
    UPDATE docs
      SET deleted = true, data = '{}'::jsonb, updated_at = $4, seq = nextval('docs_seq')
    WHERE collection = $1 AND id = $2 AND owner_uid = $3 AND NOT deleted
    RETURNING seq`,

  changesSince: `
    SELECT collection, id, data, deleted, seq FROM docs
    WHERE seq > $1
    ORDER BY seq
    LIMIT $2`,

  exportMine: `
    SELECT collection, id, data, created_at, updated_at FROM docs
    WHERE owner_uid = $1 AND NOT deleted
    ORDER BY collection, id`,
};

const toNum = (v) => (v === null || v === undefined ? v : Number(v));

export function createStore(pool) {
  const q = (text, params) => pool.query(text, params);

  return {
    async migrate() {
      await q(SCHEMA_SQL);
    },

    async ping() {
      await q("SELECT 1");
    },

    async upsertUser(user) {
      await q(SQL.upsertUser, [user.uid, user.email, user.name || null, user.picture || null]);
    },

    async maxSeq() {
      const { rows } = await q(SQL.maxSeq);
      return toNum(rows[0].seq);
    },

    async listCollection(collection) {
      const { rows } = await q(SQL.listCollection, [collection]);
      return rows.map((r) => ({ id: r.id, data: r.data, seq: toNum(r.seq) }));
    },

    async getDoc(collection, id) {
      const { rows } = await q(SQL.getDoc, [collection, id]);
      const r = rows[0];
      if (!r || r.deleted) return null;
      return { id: r.id, data: r.data, owner: r.owner_uid, seq: toNum(r.seq) };
    },

    // Retorna { ok: true, seq } ou { ok: false } se o dono for outra pessoa.
    async putDoc(collection, id, ownerUid, data) {
      const { rows } = await q(SQL.upsertDoc, [
        collection,
        id,
        ownerUid,
        JSON.stringify(data),
        Date.now(),
      ]);
      return rows.length ? { ok: true, seq: toNum(rows[0].seq) } : { ok: false };
    },

    // Retorna { ok: true } (inclusive se já não existia) ou { ok: false } se é de outra pessoa.
    async deleteDoc(collection, id, ownerUid) {
      const { rows } = await q(SQL.deleteDoc, [collection, id, ownerUid, Date.now()]);
      if (rows.length) return { ok: true, seq: toNum(rows[0].seq) };
      const existing = await this.getDoc(collection, id);
      return existing ? { ok: false } : { ok: true };
    },

    async changesSince(since, limit = 500) {
      const { rows } = await q(SQL.changesSince, [since, limit]);
      return rows.map((r) => ({
        collection: r.collection,
        id: r.id,
        data: r.deleted ? null : r.data,
        deleted: r.deleted,
        seq: toNum(r.seq),
      }));
    },

    async exportMine(ownerUid) {
      const { rows } = await q(SQL.exportMine, [ownerUid]);
      return rows.map((r) => ({
        collection: r.collection,
        id: r.id,
        data: r.data,
        created_at: toNum(r.created_at),
        updated_at: toNum(r.updated_at),
      }));
    },
  };
}
