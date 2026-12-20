// Mesa do grupo fora do combate: relógios, o que o mestre mostra aos jogadores
// (imagem, carta, mapa ou texto), as lojas, a próxima sessão e os testes que ele pede. O banco é lido uma vez, quando a API sobe, e
// depois só recebe gravações do mestre: acompanhar a mesa não o acorda. As
// imagens não ficam na memória; saem por /api/img/handout, com cache longo.

import { createHash, randomBytes } from "node:crypto";

export const TABLE_LIMITS = { clocks: 12, clockName: 40, handouts: 30, title: 80, text: 4000, shops: 12, goods: 40, goodBytes: 6000, sales: 40, note: 300 };
const CALL_MS = 30 * 60 * 1000; // pedido de teste esquecido aberto some sozinho
export const ANSWERS = ["yes", "maybe", "no"];
const KINDS = ["weapon", "custom", "armor", "shield", "accessory", "item"];
const ATTRS = ["DES", "AST", "VIG", "VON"];

export const TABLE_SCHEMA = `
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_clocks JSONB;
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

const picOf = (image) => (!image ? {} : image.startsWith("data:") ? { hash: createHash("md5").update(image).digest("hex").slice(0, 16) } : { url: image });

export function createTables(pool, now = Date.now) {
  const live = new Map(); // groupId -> { clocks, handouts, n }
  const boot = now().toString(36); // a contagem recomeça quando a API reinicia
  const q = (text, params) => pool.query(text, params);
  let loading = null;
  const of = (gid) => {
    if (!live.has(gid)) live.set(gid, { clocks: [], handouts: [], shops: [], next: null, call: null, n: 0 });
    return live.get(gid);
  };
  const changed = (t) => void t.n++;
  const load = () =>
    (loading ||= (async () => {
      const [{ rows: clocks }, { rows: handouts }] = await Promise.all([
        q(`SELECT id, table_clocks, table_extra FROM groups WHERE table_clocks IS NOT NULL OR table_extra IS NOT NULL`),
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
  const full = (t) => t && (t.n || t.clocks.length || t.handouts.length || t.shops.length || t.next || t.call);

  return {
    async ensureSchema() {
      await q(TABLE_SCHEMA);
    },
    load,
    /** Versões das mesas com algum conteúdo, para as consultas periódicas (chame load antes). */
    brief: (gids) => gids.flatMap((g) => (callOf(live.get(g)), full(live.get(g)) ? [{ groupId: g, v: `${boot}.${live.get(g).n}` }] : [])),
    /** O mestre vê tudo; os jogadores, só o que ele liberou. */
    async get(gid, master, uid = null) {
      await load();
      const t = live.get(gid) || { clocks: [], handouts: [], shops: [], n: 0 };
      const call = callOf(t);
      return {
        v: `${boot}.${t.n}`,
        clocks: master ? t.clocks : t.clocks.filter((c) => c.public).map(({ public: _p, ...c }) => c),
        handouts: master ? t.handouts : t.handouts.filter((h) => h.shownAt).map(({ createdAt: _c, ...h }) => h),
        // Jogador: só as abertas, sem o registro de vendas.
        shops: master ? t.shops : t.shops.filter((s) => s.open).map(({ sales: _s, ...s }) => s),
        next: t.next || null,
        // A dificuldade só sai se o mestre quis; personagem oculto, só para o dono.
        call: call && callFor(call, master, uid),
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
    forget: (gid) => live.delete(gid),
  };
}
