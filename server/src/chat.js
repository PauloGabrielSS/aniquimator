// Chat dos grupos: conversa da mesa e conversas particulares entre membros.

export const CHAT_LIMITS = { text: 1000, page: 60 };

export function createChat(pool) {
  const q = (text, params) => pool.query(text, params);

  // Mensagens visíveis para "me" numa conversa: mesa (peer = null) ou particular com peer.
  const THREAD = `
    group_id = $1 AND (
      ($3::text IS NULL AND to_uid IS NULL)
      OR ($3::text IS NOT NULL AND (
        (from_uid = $2 AND to_uid = $3) OR (from_uid = $3 AND to_uid = $2)
      ))
    )`;

  const row = (r) => ({
    id: Number(r.id),
    from: r.from_uid,
    to: r.to_uid || null,
    text: r.text,
    at: Number(r.created_at),
  });

  return {
    /** Últimas mensagens (ou as mais novas que "after", ou as anteriores a "before"). */
    async list(groupId, me, peer, { after = 0, before = 0 } = {}) {
      if (after) {
        const { rows } = await q(
          `SELECT * FROM group_messages WHERE ${THREAD} AND id > $4 ORDER BY id LIMIT ${CHAT_LIMITS.page * 3}`,
          [groupId, me, peer, after]
        );
        return rows.map(row);
      }
      const { rows } = await q(
        `SELECT * FROM group_messages WHERE ${THREAD} ${before ? "AND id < $4" : ""} ORDER BY id DESC LIMIT ${CHAT_LIMITS.page}`,
        before ? [groupId, me, peer, before] : [groupId, me, peer]
      );
      return rows.reverse().map(row);
    },

    async send(groupId, from, to, text) {
      const { rows } = await q(
        `INSERT INTO group_messages (group_id, from_uid, to_uid, text, created_at)
         VALUES ($1, $2, $3, $4, $5) RETURNING *`,
        [groupId, from, to || null, text, Date.now()]
      );
      return row(rows[0]);
    },

    async remove(groupId, id, uid, isMaster) {
      const { rows } = await q(
        `DELETE FROM group_messages WHERE group_id = $1 AND id = $2 AND (from_uid = $3 OR ($4 AND to_uid IS NULL)) RETURNING id`,
        [groupId, id, uid, isMaster]
      );
      return rows.length > 0;
    },

    /** Id da última mensagem de cada grupo (0 quando não há). */
    async lastIds(groupIds) {
      if (!groupIds.length) return {};
      const { rows } = await q(
        `SELECT group_id, max(id) AS last FROM group_messages WHERE group_id = ANY($1::text[]) GROUP BY group_id`,
        [groupIds]
      );
      return Object.fromEntries(rows.map((r) => [r.group_id, Number(r.last)]));
    },

    /** Última mensagem de cada conversa minha em todos os meus grupos (sino de avisos). */
    async summaryAll(me) {
      const { rows } = await q(
        `SELECT DISTINCT ON (group_id, peer) group_id, peer, id, from_uid, text, created_at FROM (
           SELECT group_id,
                  CASE WHEN to_uid IS NULL THEN '' WHEN from_uid = $1 THEN to_uid ELSE from_uid END AS peer,
                  id, from_uid, text, created_at
           FROM group_messages
           WHERE group_id IN (SELECT group_id FROM group_members WHERE uid = $1)
             AND (to_uid IS NULL OR from_uid = $1 OR to_uid = $1)
             AND created_at > $2
         ) t ORDER BY group_id, peer, id DESC`,
        [me, Date.now() - 30 * 24 * 60 * 60 * 1000]
      );
      return rows.map((r) => ({
        groupId: r.group_id,
        peer: r.peer || null,
        lastId: Number(r.id),
        lastFrom: r.from_uid,
        lastText: String(r.text).slice(0, 120),
        lastAt: Number(r.created_at),
      }));
    },

    /** Última mensagem de cada conversa minha no grupo (para os avisos de não lidas). */
    async summary(groupId, me) {
      const { rows } = await q(
        `SELECT DISTINCT ON (peer) peer, id, from_uid, text, created_at FROM (
           SELECT CASE WHEN to_uid IS NULL THEN '' WHEN from_uid = $2 THEN to_uid ELSE from_uid END AS peer,
                  id, from_uid, text, created_at
           FROM group_messages
           WHERE group_id = $1 AND (to_uid IS NULL OR from_uid = $2 OR to_uid = $2)
         ) t ORDER BY peer, id DESC`,
        [groupId, me]
      );
      return rows.map((r) => ({
        peer: r.peer || null,
        lastId: Number(r.id),
        lastFrom: r.from_uid,
        lastText: String(r.text).slice(0, 120),
        lastAt: Number(r.created_at),
      }));
    },
  };
}
