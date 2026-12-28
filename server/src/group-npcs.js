// NPCs que o mestre põe no grupo, com a situação de cada um na história. Começam
// ocultos: os jogadores só recebem os mostrados, com o nome escolhido para eles.
// Ficam em `groups.npcs`; nome e retrato vêm da ficha do NPC, quando há uma.

import { randomBytes } from "node:crypto";

export const NPC_STATUS = ["alive", "dead", "missing"];
export const NPC_LIMITS = { npcs: 80, name: 80, note: 400, cat: 40 };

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

/** Nome da categoria como ela já está escrita na mesa ("vilões" e "Vilões" são a mesma). */
export function catName(list, v, except = "") {
  const name = line(v, NPC_LIMITS.cat);
  const same = listOf(list).find((n) => n.cat && n.cat !== except && n.cat.toLowerCase() === name.toLowerCase());
  return same ? same.cat : name;
}

/**
 * Cria, renomeia ou desfaz uma categoria. Ela existe enquanto algum NPC a tiver.
 * `from`: nome atual (vazio na criação); `cat`: nome novo (vazio desfaz); `ids`: quem fica nela
 * (sem `ids`, quem já está). Devolve null se não há o que fazer.
 */
export function setCategory(list, body) {
  const b = body && typeof body === "object" ? body : {};
  const from = line(b.from, NPC_LIMITS.cat);
  const cat = catName(list, b.cat, from);
  const ids = Array.isArray(b.ids) ? new Set(b.ids.slice(0, NPC_LIMITS.npcs).map(String)) : null;
  const inside = (n) => (ids ? ids.has(n.id) : !!from && n.cat === from);
  if ((!cat && !from) || (cat && !list.some(inside))) return null;
  return list.map((n) => (cat && inside(n) ? { ...n, cat } : from && n.cat === from ? { ...n, cat: "" } : n));
}

export const listOf = (v) => (Array.isArray(v) ? v : []);
/** Emoção do NPC (balão na mesa), curta e limpa. */
export const cleanMood = (m) => (m && typeof m === "object" && (m.emoji || m.label) ? { emoji: String(m.emoji || "").slice(0, 16), label: String(m.label || "").slice(0, 30) } : undefined);
/** Nome que aparece na mesa. */
export const publicName = (n) => n.alias || n.name;

/** A lista como a pessoa pode ver. `docs`: { npcId: { name, img } } com o que está na ficha agora. `cats`: o mestre
 * deixou os jogadores verem as categorias. */
export function viewNpcs(saved, docs, master, cats = false) {
  return listOf(saved)
    .map((n) => ({ ...n, name: docs[n.npcId]?.name || n.name, img: docs[n.npcId]?.img, mood: docs[n.npcId]?.mood, gone: !!n.npcId && !docs[n.npcId] }))
    .filter((n) => master || n.shown)
    .map((n) => (master ? n : { id: n.id, name: publicName(n), note: n.note, status: n.status, shown: true, img: n.img, mood: n.mood, ...(cats && n.cat && { cat: n.cat }) }));
}

/** Efeitos sobre NPCs: com o nome atual, e sem os de NPC que o jogador não vê. */
export function viewEffects(effects, saved, npcs, master) {
  const hidden = new Set(listOf(saved).filter((n) => !n.shown).map((n) => n.id));
  return effects.filter((e) => master || !hidden.has(e.targetId)).map((e) => {
    const n = e.npc && npcs.find((x) => x.id === e.targetId);
    return n ? { ...e, targetName: publicName(n) } : e;
  });
}
