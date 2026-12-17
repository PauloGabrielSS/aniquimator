// Quem está com uma ficha aberta agora. Fica só em memória: cada aparelho
// avisa de tempos em tempos enquanto a ficha está na tela.

const TTL = 30 * 1000; // sem aviso por esse tempo = fechou
const ACCESS_TTL = 5 * 60 * 1000; // permissão de abrir, para não ir ao banco a cada aviso

export function createViews(now = Date.now) {
  const chars = new Map(); // ficha -> Map(uid -> { name, owner, gids, at })
  const access = new Map(); // "uid:ficha" -> { who, at }
  const live = (charId) => {
    const m = chars.get(charId);
    if (!m) return [];
    m.forEach((v, uid) => now() - v.at > TTL && m.delete(uid));
    if (!m.size) chars.delete(charId);
    return [...m].map(([uid, v]) => ({ uid, ...v }));
  };
  return {
    live,
    beat(charId, uid, who) {
      if (!chars.has(charId)) chars.set(charId, new Map());
      chars.get(charId).set(uid, { ...who, at: now() });
    },
    leave(charId, uid) {
      chars.get(charId)?.delete(uid);
      if (!chars.get(charId)?.size) chars.delete(charId);
    },
    access(charId, uid) {
      const hit = access.get(`${uid}:${charId}`);
      return hit && now() - hit.at < ACCESS_TTL ? hit.who : null;
    },
    allow(charId, uid, who) {
      if (access.size > 5000) access.clear();
      access.set(`${uid}:${charId}`, { who, at: now() });
    },
    /** A ficha mudou de grupo ou sumiu: confere as permissões de novo. */
    forget(charId) {
      for (const k of access.keys()) if (k.endsWith(`:${charId}`)) access.delete(k);
    },
  };
}
