// Batalha em fases (Livro Básico, p. 301): ao chegar a 0 PV, o inimigo vira uma
// criatura nova, com PV e PM cheios, e só é derrotado na última fase.
//
// A fase 1 é o próprio NPC. As outras ficam em `npc.forms`, cada uma com a ficha
// inteira. `phaseNpc` devolve o NPC como ele é numa fase, no formato de sempre, e
// por isso as contas, a ficha e os formulários do editor não precisam saber disso.

import { calcHP, calcMP } from "./npcs";
import { turnCount, villainUltima } from "./combat";

export const MAX_PHASES = 5;

/** O que cada fase tem de seu. O resto (vilão, etiquetas, publicação…) é do NPC. */
const FIELDS = [
  "name", "traits", "species", "rank", "lvl", "description", "imgurl",
  "attributes", "affinities", "immunities", "extra", "armor", "shield", "accessory", "routine",
  "attacks", "weaponattacks", "spells", "actions", "special", "raregear", "notes",
  "youtube", "spotify", // música tema (npcTheme.js)
];
const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const pick = (npc) => Object.fromEntries(FIELDS.filter((k) => npc[k] !== undefined).map((k) => [k, npc[k]]));

export const formsOf = (npc) => (Array.isArray(npc?.forms) ? npc.forms.filter((f) => f && typeof f === "object") : []);
/** Fases montadas. O número solto em `phases` (fichas antigas) é só uma etiqueta. */
export const phaseCount = (npc) => formsOf(npc).length + 1;
export const clampPhase = (npc, i) => Math.max(0, Math.min(phaseCount(npc) - 1, Math.trunc(Number(i)) || 0));

/** O NPC na fase `i` (0 = a primeira). */
export function phaseNpc(npc, i) {
  const at = clampPhase(npc, i);
  if (!at) return npc;
  const form = formsOf(npc)[at - 1];
  // Campo que falta na fase fica vazio: não vem da primeira.
  return { ...npc, ...Object.fromEntries(FIELDS.map((k) => [k, form[k]])), phaseAt: at };
}

/** Grava a fase editada (`next` no formato de phaseNpc) de volta no NPC. */
export function writePhase(npc, i, next) {
  const at = clampPhase(npc, i);
  if (!at) return next;
  const { phaseAt: _at, ...rest } = next;
  const out = { ...rest };
  for (const k of FIELDS) {
    if (npc[k] === undefined) delete out[k];
    else out[k] = npc[k];
  }
  out.forms = formsOf(npc).map((f, j) => (j === at - 1 ? { id: f.id, ...pick(next) } : f));
  return out;
}

const withForms = (npc, forms) => ({ ...npc, forms, phases: forms.length ? forms.length + 1 : 0 });
/** Fase nova no fim, começando como cópia da última. */
export function addPhase(npc) {
  const forms = formsOf(npc);
  if (forms.length + 1 >= MAX_PHASES) return npc;
  const last = phaseNpc(npc, forms.length);
  return withForms(npc, [...forms, { id: `f${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, ...clone(pick(last)) }]);
}
export const removePhase = (npc, i) => withForms(npc, formsOf(npc).filter((_, j) => j !== i - 1));

/* ---------- No combate (combatStats.phase) ---------- */

/** Estado de um NPC que acaba de entrar no encontro. */
export function freshStats(npc) {
  const ultima = villainUltima(npc.villain);
  return { notes: "", currentHp: calcHP(npc), currentMp: calcMP(npc), turns: Array(turnCount(npc.rank)).fill(false), statusEffects: [], ...(ultima !== null && { ultima }) };
}

/** Ainda há fase depois desta? `npc` já unido ao estado do combate. */
export const hasNextPhase = (npc) => !!npc?.id && (npc.phaseAt || 0) + 1 < phaseCount(npc);

/**
 * Mudança de fase: criatura nova, com PV e PM cheios, sem condições e que pode ser
 * estudada de novo. Os turnos já feitos na rodada continuam feitos; os Pontos
 * Ultima são do vilão e não mudam. `base` é o NPC da galeria, sem fase aplicada.
 */
export function phaseStats(base, i, turns = []) {
  const next = phaseNpc(base, i);
  const taken = turns.filter(Boolean).length;
  return {
    phase: clampPhase(base, i),
    currentHp: calcHP(next),
    currentMp: calcMP(next),
    turns: Array.from({ length: turnCount(next.rank) }, (_, k) => k < taken),
    statusEffects: [],
    known: 0,
  };
}
