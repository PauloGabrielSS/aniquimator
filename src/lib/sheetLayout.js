import { useSyncExternalStore } from "react";

/**
 * Ordem e cards escondidos da ficha (aba Ficha do personagem), nos dois modos: combate e informações.
 * Vale para todas as fichas deste aparelho e vai para a conta (prefsSync). Guardado em "aniq.sheetLayout".
 */
export const SHEET_CARDS = {
  battle: [
    ["controls", "Controles rápidos (PV, PM, PI)"],
    ["equipment", "Equipamento e ataques"],
    ["camp", "Acampamento"],
    ["cockpit", "Veículo"],
    ["skills", "Habilidades"],
    ["spells", "Feitiços"],
    ["rituals", "Rituais e relógios"],
    ["companion", "Companheiro"],
    ["classes", "Recursos das classes (Arcanos, Símbolos, Danças…)"],
  ],
  info: [
    ["profile", "Perfil"],
    ["classes", "Classes"],
    ["bonds", "Laços"],
    ["quirk", "Peculiaridade"],
    ["skills", "Habilidades"],
    ["rituals", "Rituais e relógios"],
    ["camp", "Acampamento"],
    ["companion", "Companheiro"],
    ["notes", "Notas"],
    ["timeline", "Linha do tempo"],
  ],
};
const KEY = "aniq.sheetLayout";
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
function save(next) {
  state = next;
  try {
    if (Object.keys(next).length) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* só nesta página */
  }
  listeners.forEach((fn) => fn());
}
const subscribe = (fn) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** { order: ids na ordem, hidden: Set } de um modo; cards novos entram no fim. */
export function layoutOf(mode, s = state) {
  const all = SHEET_CARDS[mode].map((c) => c[0]);
  const saved = Array.isArray(s[mode]?.order) ? s[mode].order.filter((id) => all.includes(id)) : [];
  return { order: [...saved, ...all.filter((id) => !saved.includes(id))], hidden: new Set((s[mode]?.hidden || []).filter((id) => all.includes(id))) };
}
export const useSheetLayout = (mode) => {
  const s = useSyncExternalStore(subscribe, () => state);
  return layoutOf(mode, s);
};
export function setSheetLayout(mode, { order, hidden }) {
  save({ ...state, [mode]: { order, hidden: [...hidden] } });
}
export function resetSheetLayout(mode) {
  const next = { ...state };
  delete next[mode];
  save(next);
}

/** Os cards do modo na ordem escolhida, sem os escondidos. `cards` = { id: nó }. */
export const arrange = (layout, cards) => layout.order.filter((id) => !layout.hidden.has(id) && cards[id] != null).map((id) => cards[id]);
