// Abas de personagens abertos (como as abas de um navegador). Ficam salvas
// neste aparelho, então continuam lá ao recarregar a página.
import { useSyncExternalStore } from "react";

const KEY = "aniq.charTabs";
const MAX = 10;
const listeners = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((t) => t && typeof t.id === "string") : [];
  } catch {
    return [];
  }
}

let tabs = read();

function write(next) {
  tabs = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* navegação privada: só não lembra */
  }
  listeners.forEach((l) => l());
}

// Outra aba do navegador mexeu nas abas: acompanha.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      tabs = read();
      listeners.forEach((l) => l());
    }
  });
}

const subscribe = (l) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useCharTabs() {
  return useSyncExternalStore(subscribe, () => tabs, () => tabs);
}

/** Abre (ou atualiza nome/foto de) uma aba. Novas entram logo depois da aba de onde vieram. */
export function openCharTab({ id, name, img }, after) {
  if (!id) return;
  const i = tabs.findIndex((t) => t.id === id);
  if (i !== -1) {
    const cur = tabs[i];
    if (cur.name === name && cur.img === img) return;
    write(tabs.map((t, j) => (j === i ? { ...t, name, img } : t)));
    return;
  }
  const item = { id, name: name || "Personagem", img: img || "" };
  const pos = after ? tabs.findIndex((t) => t.id === after) : -1;
  let next = pos === -1 ? [...tabs, item] : [...tabs.slice(0, pos + 1), item, ...tabs.slice(pos + 1)];
  if (next.length > MAX) next = next.filter((t, k) => t.id === id || k >= next.length - MAX);
  write(next.slice(-MAX));
}

/** Fecha a aba e devolve o id da vizinha que deve ficar aberta (ou null). */
export function closeCharTab(id) {
  const i = tabs.findIndex((t) => t.id === id);
  if (i === -1) return null;
  const next = tabs.filter((t) => t.id !== id);
  write(next);
  return (next[i] || next[i - 1] || null)?.id ?? null;
}

export function moveCharTab(from, to) {
  if (from === to || from < 0 || to < 0 || from >= tabs.length || to >= tabs.length) return;
  const next = [...tabs];
  const [t] = next.splice(from, 1);
  next.splice(to, 0, t);
  write(next);
}

export function closeOtherCharTabs(id) {
  write(tabs.filter((t) => t.id === id));
}

/** Seção da ficha (Ficha, Informações, Atributos...) aberta por último em cada aba. */
export function getCharTabSection(id) {
  return tabs.find((t) => t.id === id)?.section ?? 0;
}

export function setCharTabSection(id, section) {
  const i = tabs.findIndex((t) => t.id === id);
  if (i === -1 || tabs[i].section === section) return;
  write(tabs.map((t, j) => (j === i ? { ...t, section } : t)));
}
