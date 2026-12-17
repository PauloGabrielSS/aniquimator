// Versões anteriores das fichas de personagem, para o dono ver o que mudou e
// voltar atrás. A cópia é feita dentro do banco, sem trazer a ficha para cá, e
// no máximo uma a cada 5 minutos por ficha. Imagens embutidas ficam de fora.

export const HISTORY = { everyMs: 5 * 60 * 1000, recent: 40, days: 30, page: 10 };
export const IMG_MARK = "__img__";

export const HISTORY_SCHEMA = `
CREATE TABLE IF NOT EXISTS sheet_versions (
  id BIGSERIAL PRIMARY KEY,
  char_id TEXT NOT NULL,
  owner_uid TEXT NOT NULL,
  data JSONB NOT NULL,
  at BIGINT NOT NULL,
  saved_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sheet_versions_char_idx ON sheet_versions (char_id, id DESC);
`;

const NO_IMAGES = `regexp_replace(d.data::text, '"data:image/[^"]{255}[^"]*"', '"${IMG_MARK}"', 'g')::jsonb`;

const SQL = {
  // A ficha como está no banco, antes de ser trocada pela nova.
  keep: `
    INSERT INTO sheet_versions (char_id, owner_uid, data, at, saved_at)
    SELECT d.id, d.owner_uid, ${NO_IMAGES}, d.updated_at, $3 FROM docs d
    WHERE d.collection = 'player-personal' AND d.id = $1 AND d.owner_uid = $2 AND NOT d.deleted
      AND NOT EXISTS (SELECT 1 FROM sheet_versions v WHERE v.char_id = $1 AND v.owner_uid = $2 AND (v.saved_at > $4 OR v.at = d.updated_at))
    RETURNING id`,
  // Ficam as mais recentes e, das antigas, a última de cada dia.
  prune: `
    DELETE FROM sheet_versions WHERE id IN (
      SELECT id FROM (
        SELECT id, at, row_number() OVER (ORDER BY id DESC) AS n,
               row_number() OVER (PARTITION BY (at - 10800000) / 86400000 ORDER BY id DESC) AS of_day
        FROM sheet_versions WHERE char_id = $1
      ) v WHERE n > $2 AND (of_day > 1 OR at < $3)
    )`,
  list: `
    SELECT id, data, at FROM sheet_versions
    WHERE char_id = $1 AND owner_uid = $2 AND ($3::bigint IS NULL OR id < $3)
    ORDER BY id DESC LIMIT $4`,
  drop: `DELETE FROM sheet_versions WHERE char_id = $1 AND owner_uid = $2`,
};

export function createHistory(pool, now = Date.now) {
  const last = new Map(); // "uid:ficha" -> quando guardou, para não ir ao banco a cada gravação
  return {
    async ensureSchema() {
      await pool.query(HISTORY_SCHEMA);
    },
    /** Guarda a versão atual do banco. `force` ignora o intervalo (antes de restaurar). */
    async keep(charId, uid, { force = false } = {}) {
      const t = now();
      if (!force && t - (last.get(`${uid}:${charId}`) || 0) < HISTORY.everyMs) return false;
      if (last.size > 5000) last.clear();
      last.set(`${uid}:${charId}`, t);
      const { rows } = await pool.query(SQL.keep, [charId, uid, t, force ? t : t - HISTORY.everyMs]);
      if (rows.length) await pool.query(SQL.prune, [charId, HISTORY.recent, t - HISTORY.days * 86400000]);
      return rows.length > 0;
    },
    async list(charId, uid, before = null) {
      const { rows } = await pool.query(SQL.list, [charId, uid, before, HISTORY.page + 1]);
      return {
        versions: rows.slice(0, HISTORY.page).map((r) => ({ id: Number(r.id), at: Number(r.at), data: r.data })),
        more: rows.length > HISTORY.page,
      };
    },
    async drop(charId, uid) {
      last.delete(`${uid}:${charId}`);
      await pool.query(SQL.drop, [charId, uid]);
    },
  };
}
