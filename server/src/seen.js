// "Visto por último" de cada pessoa. A hora fica em memória e só vai para o
// banco de carona: quando outra consulta já o acordou, ou quando a API desliga.
// Assim, uma aba esquecida aberta não mantém o Neon ligado.

const EVERY_MS = 10 * 60 * 1000; // no máximo uma gravação a cada 10 min

export const SEEN_SQL = `
  UPDATE users u SET last_seen = v.at
  FROM unnest($1::text[], $2::bigint[]) AS v(uid, at)
  WHERE u.uid = v.uid AND COALESCE(u.last_seen, 0) < v.at`;

export function createSeen(pool, { now = Date.now, delayMs = 1000 } = {}) {
  const at = new Map(); // uid -> última requisição
  const dirty = new Set(); // ainda não gravados
  let last = now(); // início ou última gravação
  let timer = null;

  async function flush() {
    clearTimeout(timer);
    timer = null;
    if (!dirty.size) return false;
    const uids = [...dirty];
    dirty.clear();
    last = now();
    try {
      await pool.query(SEEN_SQL, [uids, uids.map((u) => at.get(u))]);
      return true;
    } catch (e) {
      uids.forEach((u) => dirty.add(u)); // tenta de novo na próxima carona
      throw e;
    }
  }

  return {
    mark(uid) {
      at.set(uid, now());
      dirty.add(uid);
    },
    /** Última requisição da pessoa desde que a API subiu, ou 0. */
    at: (uid) => at.get(uid) || 0,
    /** O banco está em uso: aproveita para gravar logo em seguida. */
    dbInUse() {
      if (timer || !dirty.size || now() - last < EVERY_MS) return;
      timer = setTimeout(() => flush().catch((e) => console.warn("Visto por último:", e.message)), delayMs);
      timer.unref?.();
    },
    flush,
  };
}
