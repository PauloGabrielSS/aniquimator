// O combate do mestre no formato que a HUD lê (o mesmo da tela dos jogadores), sem esconder nada:
// NPCs ocultos entram marcados, com o nome verdadeiro, PV e PM.
import { battleSnapshot } from "./liveBattle";

export function masterBattle(enc, npcs, states = {}, side) {
  const open = npcs.map((n) => (n.id ? { ...n, combatStats: { ...n.combatStats, hidden: false, anon: "" } } : n));
  const hidden = new Set(npcs.filter((n) => n.combatStats?.hidden).map((n) => n.combatId));
  const imgs = new Map(npcs.map((n) => [n.combatId, n.imgurl]));
  // Personagens de qualquer mesa: o retrato filtra por uma só.
  const party = (enc.party || []).map((m) => ({ ...m, groupId: "mestre" }));
  const snap = battleSnapshot({ ...enc, party }, open, { groupId: "mestre", showHp: true, showConds: true }, side);
  return {
    ...snap,
    party: snap.party.map((m) => ({ ...m, state: states[m.id] })),
    npcs: snap.npcs.map((n) => ({ ...n, img: imgs.get(n.key), hidden: hidden.has(n.key) })),
  };
}

/** Quem ainda não foi posto no mapa aparece numa posição automática. */
export const withAuto = (saved = [], auto) => [...saved, ...auto.filter((a) => !saved.some((p) => p.k === a.k))];
/** O que guardar depois de arrastar: os que já estavam no mapa e quem saiu da posição automática. */
export const keepPins = (next, saved = [], auto) => next.filter((p) => saved.some((s) => s.k === p.k) || !auto.some((a) => a.k === p.k && a.x === p.x && a.y === p.y));
