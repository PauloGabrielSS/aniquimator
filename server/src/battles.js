// Combate aberto para a mesa. O aparelho do mestre manda só o que os jogadores
// podem ver (NPC escondido nem chega aqui); esta lista confere campo por campo
// para que nada além disso seja guardado ou repassado. Um combate por grupo.

const TTL = 12 * 60 * 60 * 1000; // esquecido aberto: some sozinho
const STATES = ["ok", "hurt", "crisis", "down"];
const CONDITIONS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n).filter((x) => x && typeof x === "object") : []);

export function cleanBattle(b = {}) {
  const showHp = b.showHp === true;
  return {
    title: str(b.title, 80) || "Combate",
    round: int(b.round, 1, 999),
    npcs: list(b.npcs, 30).map((n) => ({
      key: str(n.key, 160),
      npcId: str(n.npcId, 100),
      name: str(n.name, 120) || "???",
      note: str(n.note, 50) || undefined,
      state: STATES.includes(n.state) ? n.state : "ok",
      hp: showHp && Array.isArray(n.hp) ? [int(n.hp[0], 0, 99999), int(n.hp[1], 1, 99999)] : undefined,
      conds: CONDITIONS.filter((c) => Array.isArray(n.conds) && n.conds.includes(c)),
      turns: (Array.isArray(n.turns) ? n.turns : []).slice(0, 6).map(Boolean),
    })),
    clocks: list(b.clocks, 9).map((c) => {
      const sections = int(c.sections, 2, 30);
      return { name: str(c.name, 30), sections, filled: int(c.filled, 0, sections) };
    }),
    party: list(b.party, 40).map((m) => ({ id: str(m.id, 100), acted: !!m.acted })),
  };
}

/** Guarda na memória e no banco; o banco só é lido uma vez, quando a API sobe. */
export function createBattles(groups, now = Date.now) {
  const live = new Map(); // groupId -> { encounterId, openedAt, at, data }
  let loading = null;
  const load = () =>
    (loading ||= Promise.resolve(groups.loadBattles?.() ?? []).then(
      (rows) => rows.forEach((r) => r.battle && !live.has(r.id) && live.set(r.id, r.battle)),
      (e) => {
        loading = null;
        throw e;
      }
    ));
  return {
    async get(gid) {
      await load();
      const b = live.get(gid);
      if (b && now() - b.at > TTL) {
        live.delete(gid);
        await groups.saveBattle(gid, null);
        return null;
      }
      return b || null;
    },
    async put(gid, encounterId, data, open) {
      const cur = await this.get(gid);
      // Outro encontro tomou o lugar, ou foi encerrado em outro aparelho.
      if (!open && cur?.encounterId !== encounterId) return null;
      const same = cur?.encounterId === encounterId;
      const b = { encounterId, openedAt: same ? cur.openedAt : now(), at: now(), data };
      live.set(gid, b);
      await groups.saveBattle(gid, b);
      return b;
    },
    async close(gid, encounterId) {
      const cur = await this.get(gid);
      if (!cur || (encounterId && cur.encounterId !== encounterId)) return false;
      live.delete(gid);
      await groups.saveBattle(gid, null);
      return true;
    },
    forget: (gid) => live.delete(gid),
    async any() {
      await load();
      return live.size > 0;
    },
  };
}
