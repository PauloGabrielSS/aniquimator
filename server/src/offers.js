// Ofertas entre personagens do mesmo grupo: itens (o outro aceita ou recusa)
// e zênites (recebidos automaticamente). As fichas são alteradas pelos donos,
// no próprio aparelho: aqui só fica o registro da oferta e o estado dela.

export const OFFER_LIMITS = { itemBytes: 20000, maxPending: 30, maxZenit: 10_000_000 };

export const OFFERS_SCHEMA = `
CREATE TABLE IF NOT EXISTS item_offers (
  id BIGSERIAL PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  from_char TEXT NOT NULL,
  from_uid TEXT NOT NULL,
  from_name TEXT,
  to_char TEXT NOT NULL,
  to_uid TEXT NOT NULL,
  to_name TEXT,
  kind TEXT NOT NULL,
  item JSONB,
  amount BIGINT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS item_offers_to_idx ON item_offers (to_char, status);
CREATE INDEX IF NOT EXISTS item_offers_from_idx ON item_offers (from_char, status);
`;

const row = (r) => ({
  id: Number(r.id),
  groupId: r.group_id,
  fromChar: r.from_char,
  fromUid: r.from_uid,
  fromName: r.from_name,
  toChar: r.to_char,
  toUid: r.to_uid,
  toName: r.to_name,
  kind: r.kind,
  item: r.item,
  amount: r.amount == null ? null : Number(r.amount),
  status: r.status,
  createdAt: Number(r.created_at),
});

export function createOffers(pool) {
  const q = (text, params) => pool.query(text, params);
  // Cache por ficha: a lista só muda por aqui, então a consulta de 30 em 30 s
  // não acorda o banco à toa.
  const cache = new Map();
  const drop = (o) => {
    cache.delete(o.fromChar);
    cache.delete(o.toChar);
    cache.delete(`uid:${o.toUid}`);
  };
  return {
    async ensureSchema() {
      await q(OFFERS_SCHEMA);
    },

    async create(o) {
      const now = Date.now();
      const { rows: pend } = await q(`SELECT count(*)::int AS n FROM item_offers WHERE from_uid = $1 AND status = 'pending' AND kind <> 'heal'`, [o.fromUid]);
      if (pend[0].n >= OFFER_LIMITS.maxPending) return { error: "Muitas ofertas pendentes. Espere responderem." };
      const { rows } = await q(
        `INSERT INTO item_offers (group_id, from_char, from_uid, from_name, to_char, to_uid, to_name, kind, item, amount, status, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$12) RETURNING *`,
        [o.groupId, o.fromChar, o.fromUid, o.fromName, o.toChar, o.toUid, o.toName, o.kind, o.item ? JSON.stringify(o.item) : null, o.amount ?? null, "pending", now]
      );
      const offer = row(rows[0]);
      drop(offer);
      return { offer };
    },

    /** O que interessa a uma ficha: ofertas recebidas pendentes e as próprias recusadas (para devolver). */
    async forChar(charId) {
      if (cache.has(charId)) return cache.get(charId);
      const { rows } = await q(
        `SELECT * FROM item_offers
         WHERE (to_char = $1 AND status = 'pending') OR (from_char = $1 AND status IN ('pending','declined'))
         ORDER BY id`,
        [charId]
      );
      const list = rows.map(row);
      if (cache.size > 2000) cache.clear();
      cache.set(charId, list);
      return list;
    },

    /** Presentes que esperam esta pessoa, em qualquer ficha dela (só o resumo, para os avisos). */
    async forUser(uid) {
      const key = `uid:${uid}`;
      if (cache.has(key)) return cache.get(key);
      const { rows } = await q(`SELECT * FROM item_offers WHERE to_uid = $1 AND status = 'pending' ORDER BY id DESC LIMIT 20`, [uid]);
      const list = rows.map(row).map((o) => ({ id: o.id, groupId: o.groupId, fromName: o.fromName, toChar: o.toChar, toName: o.toName, kind: o.kind, name: o.item?.name || null, amount: o.amount, ...(o.kind === "heal" && { hp: o.item?.hp, mp: o.item?.mp, crisisHp: o.item?.crisisHp, conds: o.item?.conds, at: o.createdAt }) }));
      if (cache.size > 2000) cache.clear();
      cache.set(key, list);
      return list;
    },

    /** Recompensas que o mestre entregou no grupo desde `since` (resumo da sessão). */
    async rewardsSince(groupId, since) {
      const { rows } = await q(
        `SELECT to_name, kind, item->>'name' AS name, (item->>'quantity')::text AS quantity, amount FROM item_offers
         WHERE group_id = $1 AND from_char = '' AND created_at > $2 AND status IN ('pending', 'accepted') ORDER BY id LIMIT 100`,
        [groupId, since]
      );
      return rows.map((r) => ({ to: r.to_name, kind: r.kind, name: r.name, quantity: Number(r.quantity) || 1, amount: r.amount == null ? null : Number(r.amount) }));
    },

    /** Muda o estado se a pessoa puder (devolve null se não pôde ou já mudou). */
    async transition(id, uid, from, to, who) {
      const col = who === "to" ? "to_uid" : "from_uid";
      const { rows } = await q(
        `UPDATE item_offers SET status = $4, updated_at = $5 WHERE id = $1 AND ${col} = $2 AND status = $3 RETURNING *`,
        [id, uid, from, to, Date.now()]
      );
      if (!rows[0]) return null;
      const offer = row(rows[0]);
      drop(offer);
      return offer;
    },
  };
}
