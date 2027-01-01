// Efeitos que a mesa aplicou em cada personagem, à mão para as contas da ficha
// (`passives` e `derivePlayer` só recebem o personagem). Quem preenche é
// `local-db/groups.js`, a cada lista de grupos; aqui só fica o que aumenta algo.
import { useSyncExternalStore } from "react";
import { effectBoosts } from "./effectBoosts";
import { isChoiceEffect } from "./resistSources";

const NONE = [];
let byChar = new Map();
let sig = "";
const listeners = new Set();

export function setTableEffects(groups) {
  const next = new Map();
  (groups || []).forEach((g) => (g.effects || []).forEach((e) => (effectBoosts(e) || isChoiceEffect(e)) && next.set(e.targetId, [...(next.get(e.targetId) || []), e])));
  const now = JSON.stringify([...next].map(([id, list]) => [id, list.map((e) => [e.id, e.title, e.text])]));
  if (now === sig) return;
  sig = now;
  byChar = next;
  listeners.forEach((fn) => fn());
}

export const tableEffectsOn = (charId) => byChar.get(charId) || NONE;
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
/** Muda quando algum efeito da mesa que aumenta atributo ou defesa entra ou sai. */
export const useTableEffects = () => useSyncExternalStore(subscribe, () => sig, () => sig);
