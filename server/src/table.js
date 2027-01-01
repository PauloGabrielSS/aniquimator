// Mesa do grupo fora do combate: relógios, o que o mestre mostra aos jogadores
// (imagem, carta, mapa ou texto), as lojas, a próxima sessão, os testes que ele pede,
// o baú do grupo, a wiki da campanha e os mapas com marcadores. O banco é lido uma vez, quando a API sobe, e
// depois só recebe gravações do mestre: acompanhar a mesa não o acorda. As
// imagens não ficam na memória; saem por /api/img/handout, com cache longo.

import { createHash, randomBytes } from "node:crypto";

export const TABLE_LIMITS = { clocks: 12, clockName: 40, handouts: 30, title: 80, text: 4000, shops: 12, goods: 40, goodBytes: 6000, sales: 40, note: 300, chestItems: 100, chestLog: 60, pages: 150, pageText: 8000, maps: 30, markers: 80, label: 60, placeDesc: 1000, markerNote: 300 };
export const PAGE_KINDS = ["place", "faction", "person", "item", "other"];
export const MARKER_KINDS = ["place", "danger", "treasure", "person", "other"];
const CALL_MS = 30 * 60 * 1000; // pedido de teste esquecido aberto some sozinho
const POLL_MS = 3 * 60 * 60 * 1000; // enquete esquecida some depois de 3 h
const XCARD_MS = 20 * 60 * 1000; // a carta X fica na mesa até o mestre tirar, no máximo 20 min
export const SAFETY_LIMITS = { items: 60, text: 120, question: 160, option: 60, options: 6, rolls: 40 };
export const ANSWERS = ["yes", "maybe", "no"];
const KINDS = ["weapon", "custom", "armor", "shield", "accessory", "item"];
const ATTRS = ["DES", "AST", "VIG", "VON"];

export const TABLE_SCHEMA = `
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_clocks JSONB;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_safety JSONB;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_extra JSONB;
CREATE TABLE IF NOT EXISTS group_handouts (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  image TEXT,
  shown_at BIGINT,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS group_handouts_group_idx ON group_handouts (group_id, created_at);
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_chest JSONB;
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_world JSONB;
CREATE TABLE IF NOT EXISTS group_pics (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  image TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
`;

const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
const newId = (p) => p + randomBytes(8).toString("base64url");

/** Relógio conferido; `was` é o atual, quando só parte dele muda. Lança Error com a mensagem para a tela. */
export function cleanClock(body, was = {}) {
  const b = body && typeof body === "object" ? body : {};
  const name = String(b.name ?? was.name ?? "").replace(/\s+/g, " ").trim();
  if (!name) throw new Error("Dê um nome ao relógio.");
  if (name.length > TABLE_LIMITS.clockName) throw new Error(`O nome pode ter até ${TABLE_LIMITS.clockName} caracteres.`);
  const sections = int(b.sections ?? was.sections ?? 6, 2, 30);
  return { name, sections, filled: int(b.filled ?? was.filled ?? 0, 0, sections), public: typeof b.public === "boolean" ? b.public : !!was.public };
}

/** Título e texto do que será mostrado. A imagem é conferida por quem chama. */
export function cleanHandout(body, was = {}, hasImage = false) {
  const b = body && typeof body === "object" ? body : {};
  const title = String(b.title ?? was.title ?? "").replace(/\s+/g, " ").trim();
  const text = String(b.text ?? was.text ?? "").trim();
  if (title.length > TABLE_LIMITS.title) throw new Error(`O título pode ter até ${TABLE_LIMITS.title} caracteres.`);
  if (text.length > TABLE_LIMITS.text) throw new Error(`O texto pode ter até ${TABLE_LIMITS.text} caracteres.`);
  if (!title && !text && !hasImage) throw new Error("Escolha uma imagem ou escreva um texto.");
  return { title, text };
}

const line = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Mercadoria conferida; `was` é a atual, quando só o preço ou o estoque muda. */
export function cleanGood(body, was = null) {
  const b = body && typeof body === "object" ? body : {};
  const item = was ? was.item : b.item;
  const kind = was ? was.kind : b.kind;
  if (!KINDS.includes(kind) || !item || typeof item !== "object" || Array.isArray(item)) throw new Error("Item inválido.");
  if (!was && JSON.stringify(item).length > TABLE_LIMITS.goodBytes) throw new Error("Este item é grande demais para a loja.");
  const name = line(b.name ?? was?.name ?? item.name, 80);
  if (!name) throw new Error("Dê um nome ao item.");
  const stock = b.stock === undefined ? was?.stock ?? null : b.stock === null ? null : int(b.stock, 0, 999);
  return { kind, name, item, price: int(b.price ?? was?.price, 0, 10_000_000), stock };
}

/** Próxima sessão. null = sem data marcada. */
export function cleanNext(body, now) {
  if (!body?.at) return null;
  const at = Math.trunc(Number(body.at));
  if (!Number.isFinite(at) || at < now - 12 * 3600 * 1000 || at > now + 2 * 365 * 24 * 3600 * 1000) throw new Error("Escolha uma data daqui para a frente.");
  return { at, note: line(body.note, TABLE_LIMITS.note), rsvp: {} };
}

/** Página da wiki. */
export function cleanPage(body, was = {}) {
  const b = body && typeof body === "object" ? body : {};
  const title = line(b.title ?? was.title, TABLE_LIMITS.title);
  if (!title) throw new Error("Dê um título à página.");
  const text = String(b.text ?? was.text ?? "").replace(/\r\n/g, "\n").trim();
  if (text.length > TABLE_LIMITS.pageText) throw new Error(`O texto pode ter até ${TABLE_LIMITS.pageText} caracteres.`);
  const kind = PAGE_KINDS.includes(b.kind) ? b.kind : PAGE_KINDS.includes(was.kind) ? was.kind : "other";
  return { title, kind, text, revealed: typeof b.revealed === "boolean" ? b.revealed : !!was.revealed };
}

const pos = (v) => Math.round(Math.max(0, Math.min(1, Number(v) || 0)) * 10000) / 10000;
/** Local: nome, descrição, se os jogadores veem, onde está o grupo e os marcadores (lista inteira). */
export function cleanMap(body, was = {}) {
  const b = body && typeof body === "object" ? body : {};
  const name = line(b.name ?? was.name, TABLE_LIMITS.title);
  if (!name) throw new Error("Dê um nome ao local.");
  const desc = String(b.desc ?? was.desc ?? "").replace(/\r\n/g, "\n").trim();
  if (desc.length > TABLE_LIMITS.placeDesc) throw new Error(`A descrição pode ter até ${TABLE_LIMITS.placeDesc} caracteres.`);
  const party = b.party === null ? null : b.party && typeof b.party === "object" ? { x: pos(b.party.x), y: pos(b.party.y) } : was.party || null;
  const raw = Array.isArray(b.markers) ? b.markers : was.markers || [];
  if (raw.length > TABLE_LIMITS.markers) throw new Error(`Cabem até ${TABLE_LIMITS.markers} marcadores num mapa.`);
  const markers = raw.map((m) => ({
    id: typeof m?.id === "string" && /^[A-Za-z0-9_-]{1,24}$/.test(m.id) ? m.id : newId("m"),
    x: pos(m?.x),
    y: pos(m?.y),
    label: line(m?.label, TABLE_LIMITS.label) || "Marcador",
    kind: MARKER_KINDS.includes(m?.kind) ? m.kind : "place",
    pageId: typeof m?.pageId === "string" && /^[A-Za-z0-9_-]{1,40}$/.test(m.pageId) ? m.pageId : null,
    note: String(m?.note ?? "").trim().slice(0, TABLE_LIMITS.markerNote),
    revealed: m?.revealed === true,
  }));
  return { name, desc, revealed: typeof b.revealed === "boolean" ? b.revealed : !!was.revealed, party, markers };
}

/** Item que vai para o baú: do inventário de uma ficha ou criado pelo mestre. */
export function cleanChestItem(body) {
  const b = body && typeof body === "object" ? body : {};
  if (!KINDS.includes(b.kind) || !b.item || typeof b.item !== "object" || Array.isArray(b.item)) throw new Error("Item inválido.");
  if (JSON.stringify(b.item).length > TABLE_LIMITS.goodBytes) throw new Error("Este item é grande demais para o baú.");
  const name = line(b.item.name, 80);
  if (!name) throw new Error("Dê um nome ao item.");
  return { kind: b.kind, name, item: b.item, qty: int(b.qty ?? 1, 1, 999) };
}

const picOf = (image) => (!image ? {} : image.startsWith("data:") ? { hash: createHash("md5").update(image).digest("hex").slice(0, 16) } : { url: image });

export function createTables(pool, now = Date.now) {
  const live = new Map(); // groupId -> { clocks, handouts, n }
  const boot = now().toString(36); // a contagem recomeça quando a API reinicia
  const q = (text, params) => pool.query(text, params);
  let loading = null;
  const of = (gid) => {
    if (!live.has(gid)) live.set(gid, { clocks: [], handouts: [], shops: [], next: null, call: null, chest: { zenit: 0, items: [], log: [] }, wiki: [], maps: [], poll: null, xcard: null, safety: { reveal: false, items: [] }, rolls: [], n: 0 });
    return live.get(gid);
  };
  const changed = (t) => void t.n++;
  const load = () =>
    (loading ||= (async () => {
      const [{ rows: clocks }, { rows: handouts }] = await Promise.all([
        q(`SELECT id, table_clocks, table_extra, table_chest, table_world, table_safety FROM groups WHERE table_clocks IS NOT NULL OR table_extra IS NOT NULL OR table_chest IS NOT NULL OR table_world IS NOT NULL OR table_safety IS NOT NULL`),
        q(`SELECT id, group_id, title, body, shown_at, created_at,
                  CASE WHEN image LIKE 'data:%' THEN left(md5(image), 16) END AS hash,
                  CASE WHEN image LIKE 'https://%' THEN image END AS url
           FROM group_handouts ORDER BY created_at`),
      ]);
      clocks.forEach((r) => {
        if (Array.isArray(r.table_clocks)) of(r.id).clocks = r.table_clocks;
        // Antes havia uma loja só, em `shop`: vira a primeira da lista.
        const old = r.table_extra?.shop;
        of(r.id).shops = r.table_extra?.shops || (old?.items?.length ? [{ id: `s-${r.id}`, sales: [], ...old, name: old.name || "Loja" }] : []);
        of(r.id).next = r.table_extra?.next || null;
        if (r.table_chest) of(r.id).chest = { zenit: 0, items: [], log: [], ...r.table_chest };
        if (r.table_safety) of(r.id).safety = { reveal: r.table_safety.reveal === true, items: Array.isArray(r.table_safety.items) ? r.table_safety.items : [] };
        if (r.table_world) Object.assign(of(r.id), { wiki: r.table_world.wiki || [], maps: r.table_world.maps || [] });
      });
      handouts.forEach((r) =>
        of(r.group_id).handouts.push({ id: r.id, title: r.title, text: r.body, hash: r.hash || undefined, url: r.url || undefined, shownAt: r.shown_at ? Number(r.shown_at) : null, createdAt: Number(r.created_at) })
      );
    })().catch((e) => {
      loading = null;
      live.clear();
      throw e;
    }));
  // Uma alteração por vez em cada grupo: dois toques seguidos não se atropelam.
  const queue = new Map();
  const inOrder = (gid, fn) => {
    const run = (queue.get(gid) || Promise.resolve()).then(fn, fn);
    const tail = run.catch(() => {});
    queue.set(gid, tail);
    tail.then(() => queue.get(gid) === tail && queue.delete(gid));
    return run;
  };
  const saveClocks = async (gid, clocks) => {
    await q(`UPDATE groups SET table_clocks = $2::jsonb WHERE id = $1`, [gid, clocks.length ? JSON.stringify(clocks) : null]);
    const t = of(gid);
    t.clocks = clocks;
    changed(t);
  };

  /** Lojas e próxima sessão dividem uma coluna. */
  const saveExtra = async (gid, patch) => {
    const t = of(gid);
    const { shops, next } = { shops: t.shops, next: t.next, ...patch };
    await q(`UPDATE groups SET table_extra = $2::jsonb WHERE id = $1`, [gid, shops.length || next ? JSON.stringify({ shops, next }) : null]);
    Object.assign(t, { shops, next });
    changed(t);
  };
  const saveChest = async (gid, chest) => {
    await q(`UPDATE groups SET table_chest = $2::jsonb WHERE id = $1`, [gid, JSON.stringify(chest)]);
    const t = of(gid);
    t.chest = chest;
    changed(t);
  };
  /** Wiki e mapas dividem uma coluna. */
  const saveWorld = async (gid, patch) => {
    const t = of(gid);
    const { wiki, maps } = { wiki: t.wiki, maps: t.maps, ...patch };
    await q(`UPDATE groups SET table_world = $2::jsonb WHERE id = $1`, [gid, wiki.length || maps.length ? JSON.stringify({ wiki, maps }) : null]);
    Object.assign(t, { wiki, maps });
    changed(t);
  };
  const saveSafety = async (gid, safety) => {
    await q(`UPDATE groups SET table_safety = $2::jsonb WHERE id = $1`, [gid, safety.items.length || safety.reveal ? JSON.stringify(safety) : null]);
    const t = of(gid);
    t.safety = safety;
    changed(t);
  };
  /** Imagem de página ou mapa: fica no banco e sai por /api/img/tablepic (hash do conteúdo). */
  const savePic = async (gid, image) => {
    const id = newId("p");
    await q(`INSERT INTO group_pics (id, group_id, image, created_at) VALUES ($1, $2, $3, $4)`, [id, gid, image, now()]);
    return { id, hash: createHash("md5").update(image).digest("hex").slice(0, 16) };
  };
  const dropPic = (gid, pic) => pic?.id && q(`DELETE FROM group_pics WHERE group_id = $1 AND id = $2`, [gid, pic.id]);
  const logChest = (chest, who, text) => [...(chest.log || []), { at: now(), who: line(who, 80) || "Alguém", text: line(text, 160) }].slice(-TABLE_LIMITS.chestLog);
  const putShop = (gid, shop) => saveExtra(gid, { shops: of(gid).shops.map((s) => (s.id === shop.id ? shop : s)) });
  const shopWith = (gid, goodId) => of(gid).shops.find((s) => s.items.some((x) => x.id === goodId));
  /** Pedido de teste em andamento; o esquecido sai da mesa. */
  const callOf = (t) => {
    if (t?.call && now() - t.call.at > CALL_MS) {
      t.call = null;
      changed(t);
    }
    return t?.call || null;
  };
  const callFor = (call, master, uid) => {
    const targets = call.targets.filter((c) => master || !c.hidden || c.uid === uid).map(({ hidden: _h, ...c }) => c);
    return { ...call, dl: master || call.showDl ? call.dl : null, targets, rolls: Object.fromEntries(targets.filter((c) => call.rolls[c.id]).map((c) => [c.id, call.rolls[c.id]])) };
  };
  /** Enquete e carta X esquecidas saem da mesa. */
  const expire = (t) => {
    if (!t) return;
    if (t.poll && now() - t.poll.at > POLL_MS) {
      t.poll = null;
      changed(t);
    }
    if (t.xcard && now() - t.xcard.at > XCARD_MS) {
      t.xcard = null;
      changed(t);
    }
  };
  /** Quem votou em quê só sai se a enquete não for anônima; o próprio voto sempre. */
  const pollFor = (p, uid) => ({
    id: p.id,
    at: p.at,
    by: p.by,
    question: p.question,
    options: p.options,
    anonymous: p.anonymous,
    closed: p.closed,
    counts: p.options.map((_, i) => Object.values(p.votes).filter((v) => v === i).length),
    total: Object.keys(p.votes).length,
    mine: uid && uid in p.votes ? p.votes[uid] : null,
    voters: p.anonymous ? null : p.options.map((_, i) => Object.keys(p.votes).filter((u) => p.votes[u] === i)),
  });
  const full = (t) => t && (t.n || t.clocks.length || t.handouts.length || t.shops.length || t.next || t.call || t.chest.items.length || t.chest.zenit || t.wiki.length || t.maps.length || t.poll || t.xcard || t.safety?.items.length || t.rolls?.length);

  return {
    async ensureSchema() {
      await q(TABLE_SCHEMA);
    },
    load,
    /** Versões das mesas com algum conteúdo, para as consultas periódicas (chame load antes). */
    brief: (gids) => gids.flatMap((g) => (callOf(live.get(g)), expire(live.get(g)), full(live.get(g)) ? [{ groupId: g, v: `${boot}.${live.get(g).n}` }] : [])),
    /** O mestre vê tudo; os jogadores, só o que ele liberou. O baú só sai com a função ligada (`chest`). */
    async get(gid, master, uid = null, { chest = false, rolls: rollsOn = false } = {}) {
      await load();
      const t = live.get(gid) || { clocks: [], handouts: [], shops: [], chest: { zenit: 0, items: [], log: [] }, wiki: [], maps: [], poll: null, xcard: null, safety: null, rolls: [], n: 0 };
      const call = callOf(t);
      expire(t);
      const safety = t.safety || { reveal: false, items: [] };
      const shownPages = new Set(t.wiki.filter((p) => p.revealed).map((p) => p.id));
      return {
        v: `${boot}.${t.n}`,
        clocks: master ? t.clocks : t.clocks.filter((c) => c.public).map(({ public: _p, ...c }) => c),
        handouts: master ? t.handouts : t.handouts.filter((h) => h.shownAt).map(({ createdAt: _c, ...h }) => h),
        // Jogador: só as abertas, sem o registro de vendas.
        shops: master ? t.shops : t.shops.filter((s) => s.open).map(({ sales: _s, ...s }) => s),
        next: t.next || null,
        // A dificuldade só sai se o mestre quis; personagem oculto, só para o dono.
        call: call && callFor(call, master, uid),
        chest: chest ? t.chest : null,
        // Jogador: páginas e mapas revelados; nos mapas, só os marcadores revelados, e o
        // link para a wiki só se a página também estiver revelada.
        wiki: master ? t.wiki : t.wiki.filter((p) => p.revealed),
        poll: t.poll ? pollFor(t.poll, uid) : null,
        // Carta X: todos sabem que foi tocada; quem tocou, só o mestre e só se ele escolheu saber.
        xcard: t.xcard ? { at: t.xcard.at, mine: !!uid && t.xcard.by === uid, by: master && safety.reveal ? t.xcard.by : null } : null,
        // Linhas e véus não dizem quem sugeriu: só `mine`, para apagar o próprio.
        safety: { reveal: safety.reveal, items: safety.items.map(({ by, ...i }) => ({ ...i, mine: !!uid && by === uid })) },
        // Rolagens (com a função ligada): personagem oculto só para o dono e o mestre.
        rolls: rollsOn ? (t.rolls || []).filter((r) => master || r.uid === uid || !r.hidden).map(({ hidden: _h, ...r }) => r) : [],
        maps: master
          ? t.maps
          : t.maps.filter((m) => m.revealed).map((m) => ({ ...m, markers: m.markers.filter((k) => k.revealed).map((k) => ({ ...k, pageId: shownPages.has(k.pageId) ? k.pageId : null })) })),
      };
    },
    /** Cada função devolve false quando não cabe mais ou quando o item não existe. */
    addClock: (gid, body) =>
      inOrder(gid, async () => {
        await load();
        const { clocks } = of(gid);
        if (clocks.length >= TABLE_LIMITS.clocks) return false;
        await saveClocks(gid, [...clocks, { id: newId("k"), ...cleanClock(body) }]);
        return true;
      }),
    setClock: (gid, id, body) =>
      inOrder(gid, async () => {
        await load();
        const { clocks } = of(gid);
        const was = clocks.find((c) => c.id === id);
        if (!was) return false;
        const next = { id, ...cleanClock(body, was) };
        await saveClocks(gid, clocks.map((c) => (c === was ? next : c)));
        return true;
      }),
    removeClock: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const { clocks } = of(gid);
        if (!clocks.some((c) => c.id === id)) return false;
        await saveClocks(gid, clocks.filter((c) => c.id !== id));
        return true;
      }),
    addHandout: (gid, body, image) =>
      inOrder(gid, async () => {
        await load();
        const t = of(gid);
        if (t.handouts.length >= TABLE_LIMITS.handouts) return false;
        const { title, text } = cleanHandout(body, {}, !!image);
        const h = { id: newId("h"), title, text, ...picOf(image), shownAt: body.show === true ? now() : null, createdAt: now() };
        await q(`INSERT INTO group_handouts (id, group_id, title, body, image, shown_at, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7)`, [h.id, gid, title, text, image, h.shownAt, h.createdAt]);
        t.handouts = [...t.handouts, h];
        changed(t);
        return true;
      }),
    /** `show`: true mostra (de novo, se já estava na mesa); false recolhe. */
    setHandout: (gid, id, body) =>
      inOrder(gid, async () => {
        await load();
        const t = of(gid);
        const was = t.handouts.find((h) => h.id === id);
        if (!was) return false;
        const { title, text } = cleanHandout(body, was, !!(was.hash || was.url));
        const shownAt = body.show === true ? now() : body.show === false ? null : was.shownAt;
        await q(`UPDATE group_handouts SET title = $3, body = $4, shown_at = $5 WHERE group_id = $1 AND id = $2`, [gid, id, title, text, shownAt]);
        t.handouts = t.handouts.map((h) => (h === was ? { ...was, title, text, shownAt } : h));
        changed(t);
        return true;
      }),
    removeHandout: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const t = of(gid);
        if (!t.handouts.some((h) => h.id === id)) return false;
        await q(`DELETE FROM group_handouts WHERE group_id = $1 AND id = $2`, [gid, id]);
        t.handouts = t.handouts.filter((h) => h.id !== id);
        changed(t);
        return true;
      }),
    /* ---------- Lojas ---------- */
    addShop: (gid, body) =>
      inOrder(gid, async () => {
        await load();
        const { shops } = of(gid);
        const name = line(body.name, 60);
        if (!name) throw new Error("Dê um nome à loja.");
        if (shops.length >= TABLE_LIMITS.shops) throw new Error(`Cabem até ${TABLE_LIMITS.shops} lojas. Exclua alguma.`);
        await saveExtra(gid, { shops: [...shops, { id: newId("s"), name, open: false, items: [], sales: [] }] });
        return true;
      }),
    setShop: (gid, id, body) =>
      inOrder(gid, async () => {
        await load();
        const shop = of(gid).shops.find((s) => s.id === id);
        if (!shop) return false;
        await putShop(gid, { ...shop, ...(line(body.name, 60) && { name: line(body.name, 60) }), ...(typeof body.open === "boolean" && { open: body.open }) });
        return true;
      }),
    removeShop: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const { shops } = of(gid);
        if (!shops.some((s) => s.id === id)) return false;
        await saveExtra(gid, { shops: shops.filter((s) => s.id !== id) });
        return true;
      }),
    addGood: (gid, body) =>
      inOrder(gid, async () => {
        await load();
        const shop = of(gid).shops.find((s) => s.id === body.shopId);
        if (!shop) return false;
        if (shop.items.length >= TABLE_LIMITS.goods) throw new Error(`Cada loja aceita até ${TABLE_LIMITS.goods} itens. Tire algum.`);
        await putShop(gid, { ...shop, items: [...shop.items, { id: newId("g"), ...cleanGood(body) }] });
        return true;
      }),
    setGood: (gid, id, body) =>
      inOrder(gid, async () => {
        await load();
        const shop = shopWith(gid, id);
        if (!shop) return false;
        await putShop(gid, { ...shop, items: shop.items.map((x) => (x.id === id ? { id, ...cleanGood(body, x) } : x)) });
        return true;
      }),
    removeGood: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const shop = shopWith(gid, id);
        if (!shop) return false;
        await putShop(gid, { ...shop, items: shop.items.filter((x) => x.id !== id) });
        return true;
      }),
    /** Compra: baixa o estoque e anota a venda. Quem compra põe na própria ficha. Lança Error se não der. */
    buy: (gid, { id, qty, price, name }) =>
      inOrder(gid, async () => {
        await load();
        const shop = shopWith(gid, id);
        const x = shop?.open && shop.items.find((i) => i.id === id);
        if (!x) throw new Error("Este item não está mais à venda.");
        const n = int(qty, 1, 99);
        if (Number(price) !== x.price) throw new Error(`O preço mudou para ${x.price} z.`);
        if (x.stock !== null && x.stock < n) throw new Error(x.stock ? `Só ${x.stock === 1 ? "resta 1" : `restam ${x.stock}`}.` : "Acabou.");
        const items = shop.items.map((i) => (i === x && i.stock !== null ? { ...i, stock: i.stock - n } : i));
        const sales = [...(shop.sales || []), { at: now(), char: line(name, 80), item: x.name, qty: n, total: n * x.price }].slice(-TABLE_LIMITS.sales);
        await putShop(gid, { ...shop, items, sales });
        return { kind: x.kind, item: x.item, qty: n, total: n * x.price };
      }),
    /* ---------- Próxima sessão ---------- */
    setNext: (gid, body) =>
      inOrder(gid, async () => {
        await load();
        const was = of(gid).next;
        const next = cleanNext(body, now());
        // Mudou só o recado: quem já respondeu continua respondido.
        if (next && was?.at === next.at) next.rsvp = was.rsvp;
        await saveExtra(gid, { next });
        return true;
      }),
    answer: (gid, uid, answer) =>
      inOrder(gid, async () => {
        await load();
        const { next } = of(gid);
        if (!next || !ANSWERS.includes(answer)) return false;
        if (next.rsvp[uid] !== answer) await saveExtra(gid, { next: { ...next, rsvp: { ...next.rsvp, [uid]: answer } } });
        return true;
      }),
    /* ---------- Pedir teste (só memória) ---------- */
    /** targets: [{ id, uid, name, hidden }] já conferidos. */
    async startCall(gid, body, targets) {
      await load();
      const attrs = (Array.isArray(body.attrs) ? body.attrs : []).filter((a) => ATTRS.includes(a)).slice(0, 2);
      if (attrs.length !== 2) throw new Error("Escolha dois atributos.");
      if (!targets.length) throw new Error("Escolha quem vai rolar.");
      const t = of(gid);
      const dl = body.dl == null || body.dl === "" ? null : int(body.dl, 1, 60);
      t.call = { id: newId("c"), at: now(), attrs, dl, showDl: dl !== null && body.showDl === true, text: line(body.text, 160), targets, rolls: {} };
      changed(t);
      return true;
    },
    async rollCall(gid, uid, body) {
      await load();
      const t = of(gid);
      const call = callOf(t);
      const who = call?.id === body.id && call.targets.find((c) => c.id === body.charId && c.uid === uid);
      if (!who || call.rolls[who.id]) return false;
      call.rolls[who.id] = { total: int(body.total, -50, 200), crit: body.crit === true, fumble: body.fumble === true };
      changed(t);
      return true;
    },
    async closeCall(gid) {
      await load();
      const t = of(gid);
      if (!t.call) return false;
      t.call = null;
      changed(t);
      return true;
    },
    /* ---------- Enquete (só memória) ---------- */
    /** Uma por mesa. Quem criou ou o mestre (`boss`) troca a que está aberta. */
    async startPoll(gid, uid, body, boss) {
      await load();
      const t = of(gid);
      expire(t);
      if (t.poll && !t.poll.closed && t.poll.by !== uid && !boss) throw new Error("Já tem uma enquete aberta. Espere ela acabar.");
      const question = line(body.question, SAFETY_LIMITS.question);
      const options = [...new Set((Array.isArray(body.options) ? body.options : []).map((o) => line(o, SAFETY_LIMITS.option)).filter(Boolean))].slice(0, SAFETY_LIMITS.options);
      if (!question) throw new Error("Escreva a pergunta.");
      if (options.length < 2) throw new Error("Dê pelo menos duas opções diferentes.");
      t.poll = { id: newId("v"), at: now(), by: uid, question, options, anonymous: body.anonymous !== false, closed: false, votes: {} };
      changed(t);
      return true;
    },
    async vote(gid, uid, { id, option }) {
      await load();
      const t = of(gid);
      expire(t);
      const p = t.poll;
      const i = Number(option);
      if (!p || p.id !== id || p.closed || !Number.isInteger(i) || i < 0 || i >= p.options.length) return false;
      if (p.votes[uid] !== i) {
        p.votes[uid] = i; // dá para mudar o voto enquanto está aberta
        changed(t);
      }
      return true;
    },
    /** Encerra (os resultados ficam) ou, com `remove`, tira da mesa. */
    async endPoll(gid, uid, boss, remove = false) {
      await load();
      const t = of(gid);
      if (!t.poll) return false;
      if (t.poll.by !== uid && !boss) throw new Error("Só quem criou a enquete ou o mestre pode encerrar.");
      if (remove) t.poll = null;
      else t.poll.closed = true;
      changed(t);
      return true;
    },
    /* ---------- Ferramentas de segurança ---------- */
    /** Carta X: só memória. Tocar de novo não muda nada. */
    async tapX(gid, uid) {
      await load();
      const t = of(gid);
      expire(t);
      if (!t.xcard) {
        t.xcard = { at: now(), by: uid };
        changed(t);
      }
      return true;
    },
    async clearX(gid, uid, boss) {
      await load();
      const t = of(gid);
      if (!t.xcard) return true;
      if (!boss && t.xcard.by !== uid) throw new Error("Só o mestre tira a carta X da mesa.");
      t.xcard = null;
      changed(t);
      return true;
    },
    /** Linha (não acontece no jogo) ou véu (acontece fora de cena). Qualquer um da mesa sugere. */
    addSafety: (gid, uid, body) =>
      inOrder(gid, async () => {
        await load();
        const { safety } = of(gid);
        const kind = body.kind === "veil" ? "veil" : "line";
        const text = line(body.text, SAFETY_LIMITS.text);
        if (!text) throw new Error("Escreva o tema.");
        if (safety.items.length >= SAFETY_LIMITS.items) throw new Error(`A lista guarda até ${SAFETY_LIMITS.items} temas.`);
        if (safety.items.some((i) => i.kind === kind && i.text.toLowerCase() === text.toLowerCase())) return true;
        await saveSafety(gid, { ...safety, items: [...safety.items, { id: newId("l"), kind, text, by: uid }] });
        return true;
      }),
    removeSafety: (gid, uid, id, boss) =>
      inOrder(gid, async () => {
        await load();
        const { safety } = of(gid);
        const x = safety.items.find((i) => i.id === id);
        if (!x) return false;
        if (!boss && x.by !== uid) throw new Error("Só quem sugeriu ou o mestre pode tirar este tema.");
        await saveSafety(gid, { ...safety, items: safety.items.filter((i) => i !== x) });
        return true;
      }),
    setSafety: (gid, body) =>
      inOrder(gid, async () => {
        await load();
        const { safety } = of(gid);
        await saveSafety(gid, { ...safety, reveal: body.reveal === true });
        return true;
      }),
    /* ---------- Rolagens da mesa (só memória) ---------- */
    /** `char`: { id, name, uid, hidden } já conferido. */
    async addRoll(gid, char, body) {
      await load();
      const t = of(gid);
      const r = {
        id: newId("r"),
        at: now(),
        uid: char.uid,
        charId: char.id,
        who: line(char.name, 40) || "Personagem",
        title: line(body.title, 80) || "Rolagem",
        total: int(body.total, -99, 999),
        dice: line(body.dice, 80),
        crit: body.crit === true,
        fumble: body.fumble === true,
        hidden: char.hidden === true,
      };
      t.rolls = [r, ...(t.rolls || [])].slice(0, SAFETY_LIMITS.rolls);
      changed(t);
      return true;
    },
    /* ---------- Baú do grupo ---------- */
    /** Guarda um item. `who`: nome do personagem (ou "Mestre"). */
    deposit: (gid, who, body) =>
      inOrder(gid, async () => {
        await load();
        const { chest } = of(gid);
        const x = cleanChestItem(body);
        // Itens comuns iguais se juntam numa pilha.
        const same = x.kind === "item" && chest.items.find((i) => i.kind === "item" && i.name === x.name && JSON.stringify(i.item) === JSON.stringify(x.item));
        if (!same && chest.items.length >= TABLE_LIMITS.chestItems) throw new Error(`O baú guarda até ${TABLE_LIMITS.chestItems} itens diferentes.`);
        const items = same ? chest.items.map((i) => (i === same ? { ...i, qty: Math.min(999, i.qty + x.qty) } : i)) : [...chest.items, { id: newId("b"), ...x }];
        await saveChest(gid, { ...chest, items, log: logChest(chest, who, `guardou ${x.qty > 1 ? `${x.qty}× ` : ""}${x.name}`) });
        return true;
      }),
    /** Tira do baú e devolve { kind, item, qty } para pôr na ficha. Lança Error se não der. */
    take: (gid, who, { id, qty }) =>
      inOrder(gid, async () => {
        await load();
        const { chest } = of(gid);
        const x = chest.items.find((i) => i.id === id);
        if (!x) throw new Error("Este item não está mais no baú.");
        const n = int(qty, 1, 999);
        if (n > x.qty) throw new Error(x.qty === 1 ? "Só resta 1." : `Só restam ${x.qty}.`);
        const items = n === x.qty ? chest.items.filter((i) => i !== x) : chest.items.map((i) => (i === x ? { ...i, qty: i.qty - n } : i));
        await saveChest(gid, { ...chest, items, log: logChest(chest, who, `pegou ${n > 1 ? `${n}× ` : ""}${x.name}`) });
        return { kind: x.kind, item: x.item, qty: n };
      }),
    /** Zênites: positivo guarda, negativo tira. Devolve o saldo. */
    zenit: (gid, who, delta) =>
      inOrder(gid, async () => {
        await load();
        const { chest } = of(gid);
        const d = int(delta, -10_000_000, 10_000_000);
        if (!d) throw new Error("Diga quantos zênites.");
        if (chest.zenit + d < 0) throw new Error(`O baú só tem ${chest.zenit} z.`);
        await saveChest(gid, { ...chest, zenit: chest.zenit + d, log: logChest(chest, who, d > 0 ? `guardou ${d} z` : `pegou ${-d} z`) });
        return chest.zenit + d;
      }),
    /** Mestre: tira um item sem dar a ninguém. */
    discard: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const { chest } = of(gid);
        const x = chest.items.find((i) => i.id === id);
        if (!x) return false;
        await saveChest(gid, { ...chest, items: chest.items.filter((i) => i !== x), log: logChest(chest, "Mestre", `tirou ${x.name} do baú`) });
        return true;
      }),
    /* ---------- Wiki da campanha ---------- */
    /** image: data URL nova, null tira a imagem, undefined não mexe. */
    addPage: (gid, body, image) =>
      inOrder(gid, async () => {
        await load();
        const { wiki } = of(gid);
        if (wiki.length >= TABLE_LIMITS.pages) throw new Error(`A wiki guarda até ${TABLE_LIMITS.pages} páginas.`);
        const p = { id: newId("w"), ...cleanPage(body), pic: image ? await savePic(gid, image) : null, at: now() };
        await saveWorld(gid, { wiki: [...wiki, p] });
        return p.id;
      }),
    setPage: (gid, id, body, image) =>
      inOrder(gid, async () => {
        await load();
        const { wiki } = of(gid);
        const was = wiki.find((p) => p.id === id);
        if (!was) return false;
        let pic = was.pic || null;
        if (image !== undefined) {
          await dropPic(gid, pic);
          pic = image ? await savePic(gid, image) : null;
        }
        await saveWorld(gid, { wiki: wiki.map((p) => (p === was ? { ...was, ...cleanPage(body, was), pic, at: now() } : p)) });
        return true;
      }),
    removePage: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const t = of(gid);
        const was = t.wiki.find((p) => p.id === id);
        if (!was) return false;
        await dropPic(gid, was.pic);
        // Marcadores que levavam a ela ficam sem link.
        const maps = t.maps.map((m) => ({ ...m, markers: m.markers.map((k) => (k.pageId === id ? { ...k, pageId: null } : k)) }));
        await saveWorld(gid, { wiki: t.wiki.filter((p) => p !== was), maps });
        return true;
      }),
    /* ---------- Mapas ---------- */
    addMap: (gid, body, image) =>
      inOrder(gid, async () => {
        await load();
        const { maps } = of(gid);
        if (maps.length >= TABLE_LIMITS.maps) throw new Error(`Cabem até ${TABLE_LIMITS.maps} locais. Exclua algum.`);
        const m = { id: newId("a"), ...cleanMap(body), pic: image ? await savePic(gid, image) : null, at: now() };
        await saveWorld(gid, { maps: [...maps, m] });
        return m.id;
      }),
    setMap: (gid, id, body, image) =>
      inOrder(gid, async () => {
        await load();
        const { maps } = of(gid);
        const was = maps.find((m) => m.id === id);
        if (!was) return false;
        const clean = cleanMap(body, was); // confere antes de mexer na imagem
        let pic = was.pic || null;
        if (image !== undefined) {
          await dropPic(gid, pic);
          pic = image ? await savePic(gid, image) : null;
        }
        await saveWorld(gid, { maps: maps.map((m) => (m === was ? { ...was, ...clean, pic } : m)) });
        return true;
      }),
    removeMap: (gid, id) =>
      inOrder(gid, async () => {
        await load();
        const { maps } = of(gid);
        const was = maps.find((m) => m.id === id);
        if (!was) return false;
        await dropPic(gid, was.pic);
        await saveWorld(gid, { maps: maps.filter((m) => m !== was) });
        return true;
      }),
    forget: (gid) => live.delete(gid),
  };
}
