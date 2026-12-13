// Ponte com o bot DRolling (Discord).
//
// O bot não precisa de endereço público: ele pergunta à API, de tempos em
// tempos ("long polling"), se há rolagens novas para os canais que vinculou.
// As rolagens ficam numa fila em memória por poucos minutos, então a
// consulta do bot não toca no banco (o Neon pode continuar dormindo).

import crypto from "node:crypto";

const KEEP_MS = 3 * 60 * 1000; // rolagem não entregue some depois disso
const MAX_QUEUE = 200;

export const hashToken = (t) => crypto.createHash("sha256").update(String(t)).digest("hex");
export const newToken = () => crypto.randomBytes(32).toString("base64url");

// Código curto que o mestre digita no Discord (sem letras ambíguas).
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export function newLinkCode() {
  const bytes = crypto.randomBytes(8);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export function createBotBridge({ groups }) {
  const queues = new Map(); // groupId -> [{ id, at, roll }]
  const tokenCache = new Map(); // tokenHash -> groupId | null
  const waiters = new Set(); // { groupIds:Set, wake() }
  const lastPoll = new Map(); // groupId -> ms (bot está ouvindo?)
  let nextId = 1;

  const prune = (list) => {
    const cut = Date.now() - KEEP_MS;
    while (list.length && list[0].at < cut) list.shift();
    while (list.length > MAX_QUEUE) list.shift();
  };

  async function groupForToken(token) {
    const h = hashToken(token);
    if (tokenCache.has(h)) return tokenCache.get(h);
    const g = await groups.groupByDiscordToken(h);
    tokenCache.set(h, g ? g.id : null);
    return g ? g.id : null;
  }

  return {
    /** O bot pediu rolagens deste grupo há pouco? */
    listening(groupId) {
      return Date.now() - (lastPoll.get(groupId) || 0) < 90 * 1000;
    },

    enqueue(groupId, roll) {
      const list = queues.get(groupId) || [];
      list.push({ id: nextId++, at: Date.now(), roll });
      prune(list);
      queues.set(groupId, list);
      for (const w of waiters) if (w.groupIds.has(groupId)) w.wake();
    },

    forget(groupId) {
      queues.delete(groupId);
      for (const [h, id] of tokenCache) if (id === groupId) tokenCache.set(h, null);
    },

    remember(tokenHash, groupId) {
      tokenCache.set(tokenHash, groupId);
    },

    /**
     * tokens: lista de tokens do bot (um por canal vinculado).
     * Devolve { rolls: [{ token, roll }], invalid: [token] }, esperando até waitMs.
     */
    async poll(tokens, waitMs) {
      const map = new Map(); // groupId -> [tokens]
      const invalid = [];
      for (const t of tokens.slice(0, 100)) {
        const gid = await groupForToken(t);
        if (!gid) invalid.push(t);
        else map.set(gid, [...(map.get(gid) || []), t]);
      }
      const take = () => {
        const out = [];
        for (const [gid, toks] of map) {
          lastPoll.set(gid, Date.now());
          const list = queues.get(gid);
          if (!list?.length) continue;
          prune(list);
          for (const item of list.splice(0)) for (const t of toks) out.push({ token: t, roll: item.roll });
        }
        return out;
      };
      let rolls = take();
      if (!rolls.length && map.size && waitMs > 0) {
        const w = { groupIds: new Set(map.keys()), wake: null };
        await new Promise((resolve) => {
          w.wake = resolve;
          waiters.add(w);
          setTimeout(resolve, waitMs);
        });
        waiters.delete(w);
        rolls = take();
      }
      return { rolls, invalid };
    },
  };
}
