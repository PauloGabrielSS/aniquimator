// Combate aberto para a mesa. O aparelho do mestre manda só o que os jogadores
// podem ver (NPC escondido nem chega aqui); esta lista confere campo por campo
// para que nada além disso seja guardado ou repassado. Até MAX_OPEN combates por grupo.

const TTL = 12 * 60 * 60 * 1000; // esquecido aberto: some sozinho
const CALM_TTL = 21 * 24 * 60 * 60 * 1000; // mapa aberto sem combate: dura entre as sessões
const STATES = ["ok", "hurt", "crisis", "down"];
const CONDITIONS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
const pct = (v) => Math.round(Math.max(0, Math.min(100, Number(v) || 0)) * 10) / 10;
/** Põe (ou troca) a posição de uma ficha no mapa. Até 70 fichas. */
export function upsertPin(pins, k, pos) {
  const rest = pins.filter((p) => p.k !== k);
  const s = pins.find((p) => p.k === k)?.s; // o tamanho que o mestre deu continua
  return pos ? [...rest, { k, x: pct(pos.x), y: pct(pos.y), ...(s && { s }) }].slice(-70) : rest;
}
/** Número entre min e max, com uma casa, ou nada. */
const size = (v, min, max) => (Number(v) > 0 ? Math.round(Math.max(min, Math.min(max, Number(v))) * 10) / 10 : undefined);
// Enquadramento da imagem do mapa (mesma regra de src/libs/mapImage.js: mude junto).
const mnum = (v, min, max, d, step) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(Math.max(min, Math.min(max, n)) / step) * step : d;
};
export function cleanMapImg(v) {
  if (!v || typeof v !== "object") return undefined;
  const o = { fit: v.fit === "contain" ? "contain" : "cover", x: mnum(v.x, 0, 100, 50, 0.5), y: mnum(v.y, 0, 100, 50, 0.5), zoom: mnum(v.zoom, 1, 4, 1, 0.05), rot: ((Math.round(mnum(v.rot, -360, 720, 0, 1) / 90) % 4) + 4) % 4 * 90, flipX: v.flipX === true, flipY: v.flipY === true };
  return o.fit === "cover" && o.x === 50 && o.y === 50 && o.zoom === 1 && !o.rot && !o.flipX && !o.flipY ? undefined : o;
}
const word = (v) => (/^[a-z]{1,16}$/.test(String(v || "")) ? String(v) : undefined);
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
  // PV e PM vistos no momento do Estudo (e a rodada), não os de agora.
  if (p.seen && typeof p.seen === "object") out.seen = { hp: int(p.seen.hp, 0, 99999), mp: int(p.seen.mp, 0, 99999), round: int(p.seen.round, 1, 999) };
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
  // box: posição e tamanho da zona no mapa, em % (o mapa de zonas).
  const box = (v) => (v && typeof v === "object" ? { x: Math.max(0, Math.min(100, Number(v.x) || 0)), y: Math.max(0, Math.min(100, Number(v.y) || 0)), w: Math.max(5, Math.min(100, Number(v.w) || 25)), h: Math.max(5, Math.min(100, Number(v.h) || 25)) } : undefined);
  const zones = list(b.zones, 8).map((z, i) => ({ id: str(z.id, 24) || `z${i}`, name: str(z.name, 30) || `Zona ${i + 1}`, tokens: [...new Set((Array.isArray(z.tokens) ? z.tokens.slice(0, 70) : []).map((t) => str(t, 170)))].filter((t) => known.has(t)), ...(box(z.box) && { box: box(z.box) }) }));
  // Mapa temporário (experimental): posições em % só de fichas que estão neste combate.
  const bd = b.board && typeof b.board === "object" ? b.board : null;
  const boardUrl = bd && /^https:\/\/\S+$/i.test(String(bd.url || "")) ? str(bd.url, 600) : undefined;
  const boardBg = bd?.bg === "combat" ? "combat" : bd?.bg === "url" && boardUrl ? "url" : "none";
  const pinSeen = new Set();
  const board = !bd ? undefined : {
    bg: boardBg,
    ...(bd.hud === true && { hud: true }),
    ...(bd.id && { id: str(bd.id, 12) }), // só para a tela saber que a cena mudou
    ...(boardBg === "url" && { url: boardUrl }),
    ...(cleanMapImg(bd.img) && { img: cleanMapImg(bd.img) }),
    ...(size(bd.tok, 1, 12) && { tok: size(bd.tok, 1, 12) }), // tamanho dos tokens, em % da largura do mapa
    pins: list(bd.pins, 70)
      .map((p) => ({ k: str(p.k, 170), x: pct(p.x), y: pct(p.y), ...(size(p.s, 0.5, 4) && Number(p.s) !== 1 && { s: size(p.s, 0.5, 4) }) }))
      .filter((p) => known.has(p.k) && !pinSeen.has(p.k) && pinSeen.add(p.k)),
  };
  return {
    ...(b.calm === true && { calm: true }), // mapa aberto, sem combate
    ...(b.scenario === true && { scenario: true }), // o cenário da mesa: não fecha sozinho
    zones: zones.length ? zones : undefined,
    board,
    title: str(b.title, 80) || "Combate",
    // Nomes dos dois grupos do combate (vazio = o padrão de cada um).
    groups: b.groups && typeof b.groups === "object" ? { pc: str(b.groups.pc, 30), npc: str(b.groups.npc, 30) } : undefined,
    // Cor e ícone de cada grupo e o ícone do combate: só nomes curtos de letras (a lista fica no site).
    styles: b.styles && typeof b.styles === "object" ? Object.fromEntries(["pc", "npc"].map((g) => [g, { color: word(b.styles[g]?.color), icon: word(b.styles[g]?.icon) }])) : undefined,
    icon: word(b.icon),
    // Plano de fundo do combate: um sinal curto de que mudou (a imagem vem do encontro, pela API de imagens),
    // ou um link https.
    bgSig: str(b.bgSig, 40) || undefined,
    bgUrl: /^https:\/\/\S+$/i.test(String(b.bgUrl || "")) ? str(b.bgUrl, 600) : undefined,
    // Imagem de perfil do combate: o mesmo esquema do fundo (sinal ou link https).
    imgSig: str(b.imgSig, 40) || undefined,
    imgUrl: /^https:\/\/\S+$/i.test(String(b.imgUrl || "")) ? str(b.imgUrl, 600) : undefined,
    round: int(b.round, 1, 999),
    npcs: list(b.npcs, 30).map((n) => ({
      key: str(n.key, 160),
      npcId: str(n.npcId, 100),
      form: str(n.form, 40) || undefined, // fase do vilão em uso
      name: str(n.name, 120) || "???",
      note: str(n.note, 50) || undefined,
      state: STATES.includes(n.state) ? n.state : "ok",
      hp: showHp && Array.isArray(n.hp) ? [int(n.hp[0], 0, 99999), int(n.hp[1], 1, 99999)] : undefined,
      mp: showHp && Array.isArray(n.mp) ? [int(n.mp[0], 0, 99999), int(n.mp[1], 0, 99999)] : undefined,
      conds: CONDITIONS.filter((c) => Array.isArray(n.conds) && n.conds.includes(c)),
      // Dado de atributo aumentado ou diminuído (ex.: { dexterity: 1 }).
      dice: n.dice && typeof n.dice === "object" && ATTR.some((k) => int(n.dice[k], -3, 3)) ? Object.fromEntries(ATTR.filter((k) => int(n.dice[k], -3, 3)).map((k) => [k, int(n.dice[k], -3, 3)])) : undefined,
      turns: (Array.isArray(n.turns) ? n.turns : []).slice(0, 10).map(Boolean),
      known: cleanProfile(n.known),
      g: n.g === "pc" ? "pc" : undefined, // NPC no grupo dos jogadores
    })),
    clocks: list(b.clocks, 9).map((c) => {
      // Sem as seções: só diz que existe um relógio (sem o nome que o mestre deu e sem progresso).
      if (c.vague) return { vague: true };
      const sections = int(c.sections, 2, 30);
      return { name: str(c.name, 30), sections, filled: int(c.filled, 0, sections) };
    }),
    party: list(b.party, 40).map((m) => ({ id: str(m.id, 100), acted: !!m.acted, ...(m.out === true && { out: true }), g: m.g === "npc" ? "npc" : undefined })),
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
export const ACTION_KINDS = ["attack", "spell", "note", "turn", "claim", "study", "objective", "init", "join", "fabula", "move"];
const MAX_LOG = 60; // pedidos e golpes guardados por combate

/** Pedido do jogador: ataque, feitiço, teste, outra ação, pedir a vez ou fim de turno. */
export function cleanAction(b = {}, npcKeys = []) {
  return {
    ref: str(b.ref, 60),
    // Mover a própria ficha no mapa (a posição, em % do quadro).
    pos: b.kind === "move" && b.pos && typeof b.pos === "object" ? { x: pct(b.pos.x), y: pct(b.pos.y) } : undefined,
    kind: ACTION_KINDS.includes(b.kind) ? b.kind : "note",
    title: str(b.title, 120) || "Ação",
    text: str(b.text, 300) || undefined,
    total: opt(b.total, -99, 999),
    crit: b.crit === true || undefined,
    fumble: b.fumble === true || undefined,
    damage: opt(b.damage, 0, 9999),
    type: TYPES.includes(b.type) ? b.type : undefined,
    vs: b.vs === "mdef" ? "mdef" : "def",
    // O que entra em quem for atingido quando o mestre aceita: condições e PM perdidos.
    conds: Array.isArray(b.conds) && b.conds.some((c) => CONDITIONS.includes(c)) ? CONDITIONS.filter((c) => b.conds.includes(c)) : undefined,
    mploss: opt(b.mploss, 1, 9999),
    // Objetivo: em qual relógio, e se é para preencher ou apagar.
    clock: b.clock && typeof b.clock === "object" ? { i: int(b.clock.i, 0, 8), name: str(b.clock.name, 30) } : undefined,
    erase: b.erase === true || undefined,
    bond: opt(b.bond, 0, 6), // força do Laço com o líder, no teste de Iniciativa
    // Rolar no Discord: o pedido espera o resultado que o DRolling manda (POST /api/bot/roll).
    discord: b.discord === true && b.total == null ? true : undefined,
    // Ataque rolado no Discord: o dano sai da rolagem alta (RA) + esta base (arma e bônus).
    base: b.discord === true ? opt(b.base, 0, 999) : undefined,
    roll: b.discord === true ? str(b.roll, 40) || undefined : undefined, // o que digitar no Discord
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

export const MAX_OPEN = 6; // combates abertos ao mesmo tempo numa mesa

/**
 * Guarda na memória e no banco; o banco só é lido uma vez, quando a API sobe.
 * Vários combates por mesa: groupId -> Map(encounterId -> combate). No banco, `groups.battle`
 * guarda { [encounterId]: combate } (o formato antigo, um combate só, é lido também).
 */
export function createBattles(groups, now = Date.now) {
  const live = new Map(); // groupId -> Map(encounterId -> { encounterId, by, openedAt, roundAt, at, data, actions, hits })
  let loading = null;
  const fromRow = (v) => {
    if (!v || typeof v !== "object") return null;
    const m = new Map();
    if (v.encounterId) m.set(v.encounterId, v);
    else for (const [k, b] of Object.entries(v)) if (b && typeof b === "object") m.set(k, { ...b, encounterId: b.encounterId || k });
    return m.size ? m : null;
  };
  const load = () =>
    (loading ||= Promise.resolve(groups.loadBattles?.() ?? []).then(
      (rows) => rows.forEach((r) => !live.has(r.id) && fromRow(r.battle) && live.set(r.id, fromRow(r.battle))),
      (e) => {
        loading = null;
        throw e;
      }
    ));
  const save = (gid) => {
    const m = live.get(gid);
    if (m && !m.size) live.delete(gid);
    return groups.saveBattle(gid, m?.size ? Object.fromEntries(m) : null);
  };
  /** Os combates da mesa, sem os esquecidos abertos (que somem aqui). */
  async function all(gid) {
    await load();
    const m = live.get(gid);
    if (!m) return [];
    let gone = false;
    for (const [k, b] of m) if (!b.data?.scenario && now() - b.at > (b.data?.calm ? CALM_TTL : TTL)) (m.delete(k), (gone = true));
    if (gone) await save(gid);
    return [...m.values()];
  }
  return {
    /** Um combate da mesa: o do encontro pedido ou, sem ele, o mexido por último. */
    async get(gid, encounterId) {
      const list = await all(gid);
      if (encounterId) return list.find((b) => b.encounterId === encounterId) || null;
      return list.reduce((best, b) => (!best || b.at > best.at ? b : best), null);
    },
    list: all,
    async put(gid, encounterId, data, open, by) {
      const list = await all(gid);
      const cur = list.find((b) => b.encounterId === encounterId);
      // Encerrado em outro aparelho: só volta se o mestre abrir de novo.
      if (!open && !cur) return null;
      if (!cur && list.length >= MAX_OPEN) return false;
      // Quando a rodada atual começou (para "começou há 3 min"), sem ida ao banco além da de sempre.
      const roundAt = cur && cur.data?.round === data.round && cur.roundAt ? cur.roundAt : now();
      // Votos de quem age: valem só enquanto a vez, o lado e a rodada não mudam.
      const same = cur && JSON.stringify(cur.data?.turn || null) === JSON.stringify(data.turn || null) && cur.data?.side === data.side && cur.data?.round === data.round;
      const b = { encounterId, by: cur?.by || by, openedAt: cur && !(cur.data?.calm && !data.calm) ? cur.openedAt : now(), roundAt, at: now(), data, actions: cur?.actions || [], hits: cur?.hits || [], votes: same ? cur.votes || {} : {} };
      if (!live.has(gid)) live.set(gid, new Map());
      live.get(gid).set(encounterId, b);
      await save(gid);
      return b;
    },
    /** Muda pedidos ou golpes de um combate. `fn` recebe o combate e devolve o que responder. */
    async edit(gid, encounterId, fn) {
      const b = await this.get(gid, encounterId);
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
      await save(gid);
      return out;
    },
    /** Encerra um combate (ou todos da mesa, sem encounterId). */
    async close(gid, encounterId) {
      const list = await all(gid);
      const m = live.get(gid);
      if (!m) return false;
      if (!encounterId) {
        m.clear();
        await save(gid);
        return list.length > 0;
      }
      if (!m.delete(encounterId)) return false;
      await save(gid);
      return true;
    },
    forget: (gid) => live.delete(gid),
    /**
     * Rolagem que chegou do DRolling: entra no pedido mais novo desta pessoa que espera
     * uma rolagem no Discord, em qualquer combate aberto. Só memória (sem ida ao banco além de salvar).
     */
    async attachDiscordRoll(uid, roll) {
      await load();
      let best = null;
      for (const [gid, m] of live)
        for (const b of m.values())
          for (const a of b.actions || [])
            if (a.uid === uid && a.status === "pending" && a.discord && a.total == null && (!best || a.at > best.a.at)) best = { gid, eid: b.encounterId, a };
      if (!best) return null;
      return this.edit(best.gid, best.eid, (b) => {
        const a = b.actions.find((x) => x.id === best.a.id);
        if (!a || a.total != null) return null;
        // Crítico e falha seguem Fabula Ultima (dois dados iguais, 6 ou mais; dois 1), não o DRolling.
        const v = (roll.dice || []).map((d) => d.v);
        const two = v.length >= 2;
        const crit = two ? v.every((x) => x === v[0]) && v[0] >= 6 : roll.crit;
        const fumble = two ? v.every((x) => x === 1) : roll.fumble;
        Object.assign(a, { total: roll.total, crit: crit || undefined, fumble: fumble || undefined, dice: roll.dice, discord: "rolled", at: now() });
        if (a.base != null && v.length) a.damage = Math.max(...v) + a.base;
        return { groupId: best.gid, encounterId: best.eid, title: a.title };
      });
    },
    async any() {
      await load();
      return live.size > 0;
    },
  };
}
