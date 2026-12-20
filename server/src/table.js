// Mesa do grupo fora do combate: relógios e o que o mestre mostra aos jogadores
// (imagem, carta, mapa ou texto). O banco é lido uma vez, quando a API sobe, e
// depois só recebe gravações do mestre: acompanhar a mesa não o acorda. As
// imagens não ficam na memória; saem por /api/img/handout, com cache longo.

import { createHash, randomBytes } from "node:crypto";

export const TABLE_LIMITS = { clocks: 12, clockName: 40, handouts: 30, title: 80, text: 4000 };

export const TABLE_SCHEMA = `
ALTER TABLE groups ADD COLUMN IF NOT EXISTS table_clocks JSONB;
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

const picOf = (image) => (!image ? {} : image.startsWith("data:") ? { hash: createHash("md5").update(image).digest("hex").slice(0, 16) } : { url: image });

export function createTables(pool, now = Date.now) {
  const live = new Map(); // groupId -> { clocks, handouts, n }
  const boot = now().toString(36); // a contagem recomeça quando a API reinicia
  const q = (text, params) => pool.query(text, params);
  let loading = null;
  const of = (gid) => {
    if (!live.has(gid)) live.set(gid, { clocks: [], handouts: [], n: 0 });
    return live.get(gid);
  };
  const changed = (t) => void t.n++;
  const load = () =>
    (loading ||= (async () => {
      const [{ rows: clocks }, { rows: handouts }] = await Promise.all([
        q(`SELECT id, table_clocks FROM groups WHERE table_clocks IS NOT NULL`),
        q(`SELECT id, group_id, title, body, shown_at, created_at,
                  CASE WHEN image LIKE 'data:%' THEN left(md5(image), 16) END AS hash,
                  CASE WHEN image LIKE 'https://%' THEN image END AS url
           FROM group_handouts ORDER BY created_at`),
      ]);
      clocks.forEach((r) => Array.isArray(r.table_clocks) && (of(r.id).clocks = r.table_clocks));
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

  return {
    async ensureSchema() {
      await q(TABLE_SCHEMA);
    },
    load,
    /** Versões das mesas com algum conteúdo, para as consultas periódicas (chame load antes). */
    brief: (gids) => gids.flatMap((g) => (live.get(g)?.n || live.get(g)?.clocks.length || live.get(g)?.handouts.length ? [{ groupId: g, v: `${boot}.${live.get(g).n}` }] : [])),
    /** O mestre vê tudo; os jogadores, só o que ele liberou. */
    async get(gid, master) {
      await load();
      const t = live.get(gid) || { clocks: [], handouts: [], n: 0 };
      return {
        v: `${boot}.${t.n}`,
        clocks: master ? t.clocks : t.clocks.filter((c) => c.public).map(({ public: _p, ...c }) => c),
        handouts: master ? t.handouts : t.handouts.filter((h) => h.shownAt).map(({ createdAt: _c, ...h }) => h),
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
    forget: (gid) => live.delete(gid),
  };
}
