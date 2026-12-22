import { useSyncExternalStore } from "react";

/**
 * Layout da tela de combate do mestre (combatSimulator.jsx): ordem dos blocos de cima (iniciativa,
 * superioridade, pedidos dos jogadores) e das colunas (lista de NPCs, ordem do combate, ficha do NPC).
 * O mestre arrasta em "Organizar". Fica em "aniq.combatLayout" e vai para a conta (prefsSync).
 */
export const COMBAT_BLOCKS = {
  top: [
    ["initiative", "Iniciativa e turnos"],
    ["superiority", "Superioridade"],
    ["inbox", "Pedidos dos jogadores"],
    ["zones", "Zonas do combate"],
  ],
  main: [
    ["selector", "Seus NPCs"],
    ["order", "Ordem do combate"],
    ["detail", "Ficha do NPC"],
  ],
};
const KEY = "aniq.combatLayout";
const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "null");
    return v && typeof v === "object" ? v : {};
  } catch {
    return {};
  }
};
let state = read();
const listeners = new Set();
const subscribe = (fn) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
function orderOf(group, s) {
  const all = COMBAT_BLOCKS[group].map((b) => b[0]);
  const saved = Array.isArray(s[group]) ? s[group].filter((id) => all.includes(id)) : [];
  return [...saved, ...all.filter((id) => !saved.includes(id))];
}
export function useCombatLayout() {
  const s = useSyncExternalStore(subscribe, () => state);
  return { top: orderOf("top", s), main: orderOf("main", s), custom: Object.keys(s).length > 0 };
}
export function setCombatOrder(group, order) {
  state = { ...state, [group]: order };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* só nesta página */
  }
  listeners.forEach((fn) => fn());
}
export function resetCombatLayout() {
  state = {};
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* só nesta página */
  }
  listeners.forEach((fn) => fn());
}
