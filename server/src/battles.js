// Combate aberto para a mesa. O aparelho do mestre manda só o que os jogadores
// podem ver (NPC escondido nem chega aqui); esta lista confere campo por campo
// para que nada além disso seja guardado ou repassado. Um combate por grupo.

const TTL = 12 * 60 * 60 * 1000; // esquecido aberto: some sozinho
const STATES = ["ok", "hurt", "crisis", "down"];
const CONDITIONS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
const list = (v, n) => (Array.isArray(v) ? v.slice(0, n).filter((x) => x && typeof x === "object") : []);

const TYPES = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const ATTR = ["dexterity", "insight", "might", "will"];
const attr = (v) => (ATTR.includes(v) ? v : undefined);

/**
 * O que a mesa descobriu com Estudo. Cada nível só leva os campos dele, mesmo
 * que o aparelho do mestre mande mais.
 */
function cleanProfile(p) {
  if (!p || typeof p !== "object") return undefined;
  const level = int(p.level, 0, 3);
  if (!level) return undefined;
  const out = { level, rank: str(p.rank, 30), species: str(p.species, 30), maxHp: int(p.maxHp, 0, 99999), maxMp: int(p.maxMp, 0, 99999) };
  if (level >= 2)
    Object.assign(out, {
      traits: str(p.traits, 200),
      attrs: Object.fromEntries(ATTR.map((k) => [k, int(p.attrs?.[k], 6, 12)])),
      def: int(p.def, 0, 99),
      mdef: int(p.mdef, 0, 99),
      affinities: Object.fromEntries(TYPES.filter((t) => ["vu", "rs", "im", "ab"].includes(p.affinities?.[t])).map((t) => [t, p.affinities[t]])),
    });
  if (level >= 3)
    Object.assign(out, {
      attacks: list(p.attacks, 12).map((a) => ({ name: str(a.name, 80), far: !!a.far, a1: attr(a.a1), a2: attr(a.a2), bonus: int(a.bonus, -20, 40), damage: a.damage == null ? undefined : int(a.damage, -20, 200), type: TYPES.includes(a.type) ? a.type : undefined, text: str(a.text, 600) || undefined })),
      spells: list(p.spells, 16).map((s) => ({ name: str(s.name, 80), off: !!s.off, a1: attr(s.a1), a2: attr(s.a2), bonus: int(s.bonus, -20, 40), mp: int(s.mp, 0, 999), target: str(s.target, 60) || undefined, duration: str(s.duration, 60) || undefined, text: str(s.text, 800) || undefined })),
    });
  return out;
}

export function cleanBattle(b = {}) {
  const showHp = b.showHp === true;
  // Zonas do campo de batalha: só fichas que estão no combate que os jogadores veem.
  const known = new Set([...list(b.party, 40).map((m) => `pc:${str(m.id, 100)}`), ...list(b.npcs, 30).map((n) => str(n.key, 160))]);
  const zones = list(b.zones, 8).map((z, i) => ({ id: str(z.id, 24) || `z${i}`, name: str(z.name, 30) || `Zona ${i + 1}`, tokens: [...new Set((Array.isArray(z.tokens) ? z.tokens.slice(0, 70) : []).map((t) => str(t, 170)))].filter((t) => known.has(t)) }));
  return {
    zones: zones.length ? zones : undefined,
    title: str(b.title, 80) || "Combate",
    // Nomes dos dois grupos do combate (vazio = o padrão de cada um).
    groups: b.groups && typeof b.groups === "object" ? { pc: str(b.groups.pc, 30), npc: str(b.groups.npc, 30) } : undefined,
    round: int(b.round, 1, 999),
    npcs: list(b.npcs, 30).map((n) => ({
      key: str(n.key, 160),
      npcId: str(n.npcId, 100),
      form: str(n.form, 40) || undefined, // fase do vilão em uso
      name: str(n.name, 120) || "???",
      note: str(n.note, 50) || undefined,
      state: STATES.includes(n.state) ? n.state : "ok",
      hp: showHp && Array.isArray(n.hp) ? [int(n.hp[0], 0, 99999), int(n.hp[1], 1, 99999)] : undefined,
      conds: CONDITIONS.filter((c) => Array.isArray(n.conds) && n.conds.includes(c)),
      turns: (Array.isArray(n.turns) ? n.turns : []).slice(0, 6).map(Boolean),
      known: cleanProfile(n.known),
      g: n.g === "pc" ? "pc" : undefined, // NPC no grupo dos jogadores
    })),
    clocks: list(b.clocks, 9).map((c) => {
      const sections = int(c.sections, 2, 30);
      return { name: str(c.name, 30), sections, filled: int(c.filled, 0, sections) };
    }),
    party: list(b.party, 40).map((m) => ({ id: str(m.id, 100), acted: !!m.acted, g: m.g === "npc" ? "npc" : undefined })),
    // Quem agiu nesta rodada, em ordem (só personagens e NPCs deste combate).
    log: list(b.log, 60)
      .map((x) => ({ ...(x.pc ? { pc: str(x.pc, 100) } : { npc: str(x.npc, 160) }), ...(x.skip === true && { skip: true }) }))
      .filter((x) => known.has(x.pc ? `pc:${x.pc}` : x.npc)),
    // De quem é a vez: um personagem ou um NPC que os jogadores veem.
    turn: b.turn?.pc ? { pc: str(b.turn.pc, 100) } : b.turn?.npc ? { npc: str(b.turn.npc, 160) } : undefined,
    // Lado que age agora, quando a iniciativa já foi decidida.
    side: ["pc", "npc", "end"].includes(b.side) ? b.side : undefined,
    // Regras opcionais: rodada surpresa e Pontos de Superioridade (positivo = jogadores).
    surprise: ["pc", "npc"].includes(b.surprise) ? b.surprise : undefined,
    superiority: b.superiority == null ? undefined : int(b.superiority, -5, 5),
    // Teste de Iniciativa em andamento. A dificuldade não sai: entregaria a Iniciativa inimiga.
    init: b.init?.leader ? { id: str(b.init.id, 40), leader: str(b.init.leader, 100), rolls: list(b.init.rolls, 40).map((r) => ({ id: str(r.id, 100), total: int(r.total, -99, 999) })) } : undefined,
  };
}

const opt = (v, min, max) => (v === null || v === undefined || v === "" || !Number.isFinite(Number(v)) ? undefined : int(v, min, max));
export const ACTION_KINDS = ["attack", "spell", "note", "turn", "claim", "study", "objective", "init"];
const MAX_LOG = 60; // pedidos e golpes guardados por combate

/** Pedido do jogador: ataque, feitiço, teste, outra ação, pedir a vez ou fim de turno. */
export function cleanAction(b = {}, npcKeys = []) {
  return {
    ref: str(b.ref, 60),
    kind: ACTION_KINDS.includes(b.kind) ? b.kind : "note",
    title: str(b.title, 120) || "Ação",
    text: str(b.text, 300) || undefined,
    total: opt(b.total, -99, 999),
    crit: b.crit === true || undefined,
    fumble: b.fumble === true || undefined,
    damage: opt(b.damage, 0, 9999),
    type: TYPES.includes(b.type) ? b.type : undefined,
    vs: b.vs === "mdef" ? "mdef" : "def",
    // Objetivo: em qual relógio, e se é para preencher ou apagar.
    clock: b.clock && typeof b.clock === "object" ? { i: int(b.clock.i, 0, 8), name: str(b.clock.name, 30) } : undefined,
    erase: b.erase === true || undefined,
    bond: opt(b.bond, 0, 6), // força do Laço com o líder, no teste de Iniciativa
    targets: [...new Set((Array.isArray(b.targets) ? b.targets : []).map(String))].filter((k) => npcKeys.includes(k)).slice(0, 30),
  };
}

/** Golpe, cura ou condição que o mestre manda para um personagem. */
export function cleanHit(b = {}) {
  return {
    mode: ["damage", "heal", "mploss", "mpgain"].includes(b.mode) ? b.mode : "damage",
    amount: int(b.amount, 0, 9999),
    type: TYPES.includes(b.type) ? b.type : undefined,
    conds: CONDITIONS.filter((c) => Array.isArray(b.conds) && b.conds.includes(c)),
    from: str(b.from, 120) || undefined,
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
      // Quando a rodada atual começou (para "começou há 3 min"), sem ida ao banco além da de sempre.
      const roundAt = same && cur.data?.round === data.round && cur.roundAt ? cur.roundAt : now();
      const b = { encounterId, openedAt: same ? cur.openedAt : now(), roundAt, at: now(), data, actions: same ? cur.actions || [] : [], hits: same ? cur.hits || [] : [] };
      live.set(gid, b);
      await groups.saveBattle(gid, b);
      return b;
    },
    /** Muda pedidos ou golpes. `fn` recebe o combate e devolve o que responder. */
    async edit(gid, fn) {
      const b = await this.get(gid);
      if (!b) return null;
      b.actions ||= [];
      b.hits ||= [];
      const out = fn(b);
      // Guarda os mais novos, mas nunca perde o que ainda espera resposta.
      for (const k of ["actions", "hits"])
        if (b[k].length > MAX_LOG) {
          const extra = b[k].length - MAX_LOG;
          let n = 0;
          b[k] = b[k].filter((x) => x.status === "pending" || ++n > extra);
        }
      b.at = now();
      await groups.saveBattle(gid, b);
      return out;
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
