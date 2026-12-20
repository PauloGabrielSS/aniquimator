// Roteiro da sessão: cenas em ordem, cada uma com o que o mestre vai precisar.
// Fica em "gm-tools" (kind "session"), que só o dono lê. NPCs, combate e itens
// para mostrar são ligações: o roteiro guarda o id, não uma cópia.

import { freshStats } from "./npcPhases";

export const MAX_SCENES = 30;
const id = () => Math.random().toString(36).slice(2, 10);

export const newScene = (title = "") => ({ id: id(), title, notes: "", npcs: [], encounterId: "", clocks: [], handouts: [], treasure: "", done: false });
export const newSession = (name, groupId = "") => {
  const scenes = [newScene("Abertura")];
  return { kind: "session", name, groupId, scenes, current: scenes[0].id };
};
export const scenesOf = (s) => (Array.isArray(s?.scenes) ? s.scenes : []);
/** Cena em jogo: a marcada ou, se ela sumiu, a primeira por fazer. */
export const currentScene = (s) => scenesOf(s).find((x) => x.id === s.current) || scenesOf(s).find((x) => !x.done) || scenesOf(s)[0] || null;

/** Conclui a cena e aponta para a próxima por fazer (primeiro as de baixo). */
export function finishScene(s, sceneId) {
  const i = scenesOf(s).findIndex((x) => x.id === sceneId);
  const scenes = scenesOf(s).map((x, j) => (j === i ? { ...x, done: true, doneAt: Date.now() } : x));
  const next = scenes.slice(i + 1).find((x) => !x.done) || scenes.find((x) => !x.done);
  return { scenes, current: next?.id || sceneId };
}

/** A mesma história para outra mesa, ou de novo: nada feito e relógios zerados. */
export function copySession({ id: _id, uid: _uid, createdAt: _at, ...s }) {
  const scenes = scenesOf(s).map((x) => ({ ...x, id: id(), done: false, doneAt: 0, clocks: (x.clocks || []).map((c) => ({ ...c, state: Array(c.sections).fill(false) })) }));
  return { ...s, name: `${s.name} (cópia)`.slice(0, 80), scenes, current: scenes[0]?.id || "" };
}

/** Encontro novo com os NPCs da cena e os personagens do grupo. */
export function sceneEncounter(scene, npcs, uid, group) {
  const now = new Date().toISOString();
  const selectedNPCs = (scene.npcs || []).flatMap((x, i) => {
    const npc = npcs.find((n) => n.id === x.id);
    return npc ? Array.from({ length: x.n || 1 }, (_, k) => ({ id: npc.id, combatId: `${npc.id}-${Date.now()}${i}${k}`, combatStats: freshStats(npc) })) : [];
  });
  const party = (group?.characters || []).filter((c) => !c.groupHidden).map((c) => ({ id: c.id, groupId: group.id, acted: false }));
  return { name: scene.title || "Combate", round: 1, createdAt: now, updatedAt: now, clocks: [], notes: [], uid, private: true, selectedNPCs: selectedNPCs.slice(0, 30), ...(party.length && { party }) };
}
