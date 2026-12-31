// NPCs que o mestre põe no grupo, com a situação de cada um na história. Começam
// ocultos: os jogadores só recebem os mostrados, com o nome escolhido para eles.
// Ficam em `groups.npcs`; nome e retrato vêm da ficha do NPC, quando há uma.

import { randomBytes } from "node:crypto";

export const NPC_STATUS = ["alive", "dead", "missing"];
export const NPC_LIMITS = { npcs: 80, name: 80, note: 400, cat: 40, cats: 40 };

const line = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);

/** Entrada nova: de uma ficha ({ id, name }) ou só com nome. */
export const newNpc = ({ id = null, name }) => ({ id: "n" + randomBytes(7).toString("base64url"), npcId: id, name: line(name, NPC_LIMITS.name) || "Sem nome", alias: "", note: "", status: "alive", shown: false, at: Date.now() });

/** Só o que o mestre pode mudar. Nome só em quem não tem ficha. */
export function patchNpc(npc, body) {
  const b = body && typeof body === "object" ? body : {};
  const out = { ...npc };
  if (b.alias !== undefined) out.alias = line(b.alias, NPC_LIMITS.name);
  if (b.note !== undefined) out.note = String(b.note ?? "").trim().slice(0, NPC_LIMITS.note);
  if (b.name !== undefined && !npc.npcId && line(b.name, NPC_LIMITS.name)) out.name = line(b.name, NPC_LIMITS.name);
  if (b.cat !== undefined) out.cat = line(b.cat, NPC_LIMITS.cat);
  if (NPC_STATUS.includes(b.status)) out.status = b.status;
  if (typeof b.shown === "boolean") out.shown = b.shown;
  return out;
}

/**
 * Categorias da mesa, na ordem do mestre: [{ name, hidden }]. Sem nome repetido, e com as que os
 * NPCs usam mas ainda não estavam guardadas (no fim, em ordem alfabética).
 */
export function cleanCats(saved, npcs) {
  const out = [];
  const add = (name, hidden) => name && !out.some((c) => c.name.toLowerCase() === name.toLowerCase()) && out.push({ name, hidden });
  for (const c of listOf(saved)) add(line(c?.name, NPC_LIMITS.cat), c?.hidden === true);
  for (const name of listOf(npcs).map((n) => n.cat).filter(Boolean).sort((x, y) => x.localeCompare(y, "pt-BR"))) add(name, false);
  return out;
}

/** Nome da categoria como ela já está escrita na mesa ("vilões" e "Vilões" são a mesma). */
export function catName(cats, v, except = "") {
  const name = line(v, NPC_LIMITS.cat);
  return listOf(cats).find((c) => c.name !== except && c.name.toLowerCase() === name.toLowerCase())?.name || name;
}

/**
 * Mexe nas categorias. `body`:
 *   { cat, ids?, hidden? }        cria (ou junta gente a uma que existe)
 *   { from, cat, ids?, hidden? }  renomeia; com `ids`, diz quem fica nela
 *   { from, hidden }              oculta dos jogadores ou mostra
 *   { from }                      exclui: os NPCs ficam sem categoria
 *   { order: [nomes] }            muda a ordem
 * Devolve { npcs, cats }, ou null se não há o que fazer.
 */
export function setCategory(npcs, saved, body) {
  const b = body && typeof body === "object" ? body : {};
  const cats = cleanCats(saved, npcs);
  if (Array.isArray(b.order)) {
    const at = (c) => (b.order.includes(c.name) ? b.order.indexOf(c.name) : cats.length + b.order.length);
    return { npcs, cats: [...cats].sort((x, y) => at(x) - at(y)) };
  }
  const from = line(b.from, NPC_LIMITS.cat);
  const old = cats.find((c) => c.name === from);
  if (from && !old) return null;
  const hidden = typeof b.hidden === "boolean" ? b.hidden : undefined;
  if (old && b.cat === undefined && hidden !== undefined) return { npcs, cats: cats.map((c) => (c === old ? { ...c, hidden } : c)) };
  const cat = catName(cats, b.cat, from);
  if (!cat) return old ? { npcs: npcs.map((n) => (n.cat === from ? { ...n, cat: "" } : n)), cats: cats.filter((c) => c !== old) } : null;
  const ids = Array.isArray(b.ids) ? new Set(b.ids.slice(0, NPC_LIMITS.npcs).map(String)) : null;
  const inside = (n) => (ids ? ids.has(n.id) : !!old && n.cat === from);
  const same = cats.find((c) => c !== old && c.name === cat); // juntou com outra: fica a que já existia
  let next = cats;
  if (same) next = cats.filter((c) => c !== old).map((c) => (c === same ? { ...c, hidden: hidden ?? (c.hidden || !!old?.hidden) } : c));
  else if (old) next = cats.map((c) => (c === old ? { name: cat, hidden: hidden ?? c.hidden } : c));
  else next = [...cats, { name: cat, hidden: hidden ?? false }];
  return { npcs: npcs.map((n) => (inside(n) ? { ...n, cat } : old && n.cat === from ? { ...n, cat: "" } : n)), cats: next };
}

export const listOf = (v) => (Array.isArray(v) ? v : []);
/** Emoção do NPC (balão na mesa), curta e limpa. */
export const cleanMood = (m) => (m && typeof m === "object" && (m.emoji || m.label) ? { emoji: String(m.emoji || "").slice(0, 16), label: String(m.label || "").slice(0, 30) } : undefined);
/** Nome que aparece na mesa. */
export const publicName = (n) => n.alias || n.name;

/** A lista como a pessoa pode ver. `docs`: { npcId: { name, img } } com o que está na ficha agora.
 * `cats`: as categorias da mesa; o jogador recebe o NPC de uma oculta como se não tivesse categoria. */
export function viewNpcs(saved, docs, master, cats = null) {
  const secret = new Set(cleanCats(cats, saved).filter((c) => c.hidden).map((c) => c.name));
  return listOf(saved)
    .map((n) => ({ ...n, name: docs[n.npcId]?.name || n.name, img: docs[n.npcId]?.img, mood: docs[n.npcId]?.mood, music: docs[n.npcId]?.music, gone: !!n.npcId && !docs[n.npcId] }))
    .filter((n) => master || n.shown)
    .map((n) => (master ? n : { id: n.id, name: publicName(n), note: n.note, status: n.status, shown: true, img: n.img, mood: n.mood, music: n.music, ...(n.cat && !secret.has(n.cat) && { cat: n.cat }) }));
}

/** As categorias como a pessoa pode ver: o jogador só recebe as visíveis com algum NPC mostrado. `npcs`: já filtrados por viewNpcs. */
export function viewCats(cats, saved, npcs, master) {
  const all = cleanCats(cats, saved);
  return master ? all : all.filter((c) => !c.hidden && npcs.some((n) => n.cat === c.name)).map(({ name }) => ({ name }));
}

/** Efeitos sobre NPCs: com o nome atual, e sem os de NPC que o jogador não vê. */
export function viewEffects(effects, saved, npcs, master) {
  const hidden = new Set(listOf(saved).filter((n) => !n.shown).map((n) => n.id));
  return effects.filter((e) => master || !hidden.has(e.targetId)).map((e) => {
    const n = e.npc && npcs.find((x) => x.id === e.targetId);
    return n ? { ...e, targetName: publicName(n) } : e;
  });
}
