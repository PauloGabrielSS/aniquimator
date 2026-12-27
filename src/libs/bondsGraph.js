// Céu de Laços: transforma os Laços das fichas em estrelas e fios.
// Cada Laço guarda só o nome digitado; ligamos sozinhos quando ele bate com
// um personagem ou NPC da mesa. O que não bater vira uma estrela solta.

/** Os três pares de sentimentos (chaves internas herdadas da ficha, "loyality" inclusive). */
export const FEELINGS = [
  { key: "admiration", label: "Admiração", axis: 0, dark: false },
  { key: "inferiority", label: "Inferioridade", axis: 0, dark: true },
  { key: "loyality", label: "Lealdade", axis: 1, dark: false },
  { key: "mistrust", label: "Desconfiança", axis: 1, dark: true },
  { key: "affection", label: "Afeição", axis: 2, dark: false },
  { key: "hatred", label: "Ódio", axis: 2, dark: true },
];

/** Cor de cada par: amarelo (Admiração e Inferioridade), azul (Lealdade e Desconfiança), rosa (Afeição e Ódio). */
export const AXIS_COLORS = ["#f0c25e", "#58a6f2", "#f07ca0"];

export const normName = (s) =>
  String(s || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();

/** Laços de um personagem: o resumo da mesa (`bonds`) ou a ficha inteira (`info.bonds`). */
export const bondsOf = (c) => (Array.isArray(c?.bonds) ? c.bonds : Array.isArray(c?.info?.bonds) ? c.info.bonds : []);

const feelingsOf = (b) => FEELINGS.filter((f) => b?.[f.key] === true);

/**
 * Monta o céu. `characters`: personagens da mesa (com `bonds` quando a pessoa pode ver);
 * `npcs`: NPCs que a pessoa conhece. Devolve `nodes` (estrelas) e `links` (um por Laço).
 */
export function buildSky(characters = [], npcs = []) {
  const nodes = [];
  const byName = new Map();
  const add = (n) => {
    nodes.push(n);
    const k = normName(n.name);
    if (k && !byName.has(k)) byName.set(k, n);
    return n;
  };
  const seen = new Set();
  for (const c of characters) {
    if (!c?.id || seen.has(c.id)) continue;
    seen.add(c.id);
    add({ id: "pc:" + c.id, kind: "pc", name: c.name || "Sem nome", img: c.info?.imgurl, uid: c.uid, hasBonds: bondsOf(c).length > 0 });
  }
  for (const n of npcs) if (n?.name) add({ id: "npc:" + (n.id || n.npcId || n.name), kind: "npc", name: n.name, img: n.img });
  const links = [];
  for (const c of characters) {
    const from = nodes.find((n) => n.id === "pc:" + c.id);
    if (!from) continue;
    for (const b of bondsOf(c)) {
      const fs = feelingsOf(b);
      const name = String(b?.name || "").trim();
      if (!name) continue;
      let to = byName.get(normName(name));
      if (!to) to = add({ id: "loose:" + normName(name), kind: "loose", name });
      if (to.id === from.id) continue;
      links.push({ id: `${from.id}>${to.id}`, from: from.id, to: to.id, feelings: fs });
    }
  }
  return { nodes: dedupe(nodes), links };
}

const dedupe = (nodes) => [...new Map(nodes.map((n) => [n.id, n])).values()];

/** Posição das estrelas num quadro `w` x `h`: personagens no anel de dentro, NPCs e soltos no de fora. */
export function layoutSky(nodes, w = 800, h = 520) {
  const inner = nodes.filter((n) => n.kind === "pc");
  const outer = nodes.filter((n) => n.kind !== "pc");
  const pos = {};
  const ring = (list, rx, ry, start) =>
    list.forEach((n, i) => {
      const a = start + (i / Math.max(1, list.length)) * Math.PI * 2;
      pos[n.id] = { x: Math.round(w / 2 + Math.cos(a) * rx), y: Math.round(h / 2 + Math.sin(a) * ry) };
    });
  if (!outer.length) ring(inner, w * 0.32, h * 0.32, -Math.PI / 2);
  else {
    ring(inner, w * 0.22, h * 0.22, -Math.PI / 2);
    ring(outer, w * 0.4, h * 0.4, -Math.PI / 2 + Math.PI / Math.max(2, outer.length));
  }
  if (inner.length === 1 && !outer.length) pos[inner[0].id] = { x: w / 2, y: h / 2 };
  return pos;
}

/** Curva de um fio; `i` separa os sentimentos do mesmo Laço e `rev` desvia para o outro lado. */
export function threadPath(a, b, i = 0, rev = false) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const len = Math.hypot(dx, dy) || 1;
  const off = (34 + i * 9) * (rev ? -1 : 1);
  const cx = (a.x + b.x) / 2 + (-dy / len) * off;
  const cy = (a.y + b.y) / 2 + (dx / len) * off;
  return { d: `M${a.x} ${a.y} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${b.x} ${b.y}`, cx, cy };
}

/** Ponto de uma curva quadrática, para as contas brilhantes no fio. */
export const pointOn = (a, c, b, t) => {
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
};
