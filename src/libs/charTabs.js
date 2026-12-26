// Abas abertas (como as abas de um navegador): personagens, NPCs, combates e grupos.
// Ficam salvas neste aparelho, então continuam lá ao recarregar a página.
import { useSyncExternalStore } from "react";

const KEY = "aniq.charTabs";
const MAX = 12;
const listeners = new Set();

/** Tipos de aba e o endereço de cada um. */
export const TAB_TYPES = {
  pc: { label: "Personagem", path: (id) => `/pc-gallery/${id}` },
  npc: { label: "NPC", path: (id) => `/npc-gallery/${id}` },
  combat: { label: "Combate", path: (id) => `/combat-sim/${id}` },
  // Combate da mesa visto pelo jogador: id "<mesa>~<encontro>".
  battle: { label: "Combate", path: (id) => { const [g, e] = String(id).split("~"); return `/battle/${encodeURIComponent(g)}${e ? `/${encodeURIComponent(e)}` : ""}`; } },
  // O grupo volta na aba em que estava (a seção é o ?aba= da página).
  group: { label: "Mesa", path: (id, section) => `/groups/${id}${section ? `?aba=${section}` : ""}` },
};

export const tabKey = (type, id) => `${type}:${id}`;
export const tabPath = (t) => (TAB_TYPES[t.type] || TAB_TYPES.pc).path(t.id, t.section);

/** Qual aba corresponde ao endereço atual (ou null). */
export function tabFromPath(pathname) {
  const b = String(pathname || "").match(/^\/battle\/([^/?#]+)(?:\/([^/?#]+))?/);
  if (b) {
    const id = decodeURIComponent(b[1]) + (b[2] ? `~${decodeURIComponent(b[2])}` : "");
    return { type: "battle", id, key: tabKey("battle", id) };
  }
  const m = String(pathname || "").match(/^\/(pc-gallery|npc-gallery|combat-sim|groups)\/([^/?#]+)/);
  if (!m) return null;
  const type = { "pc-gallery": "pc", "npc-gallery": "npc", "combat-sim": "combat", groups: "group" }[m[1]];
  return { type, id: decodeURIComponent(m[2]), key: tabKey(type, decodeURIComponent(m[2])) };
}

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v)
      ? v
          .filter((t) => t && typeof t.id === "string")
          // Abas antigas eram só de personagem.
          .map((t) => (TAB_TYPES[t.type] ? t : { ...t, type: "pc" }))
          .map((t) => ({ ...t, key: tabKey(t.type, t.id) }))
      : [];
  } catch {
    return [];
  }
}

let tabs = read();

// As fixadas ficam sempre no começo (na ordem em que estão), como num navegador.
const pinnedFirst = (list) => [...list.filter((t) => t.pinned), ...list.filter((t) => !t.pinned)];

function write(next) {
  next = pinnedFirst(next);
  tabs = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next.map(({ key, ...t }) => t)));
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

/**
 * Abre (ou atualiza nome/foto de) uma aba. type: "pc" | "npc" | "combat" | "group".
 * Novas entram logo depois da aba `afterKey`, se houver.
 */
export function openCharTab({ type = "pc", id, name, img, sub }, afterKey) {
  if (!id || !TAB_TYPES[type]) return;
  const key = tabKey(type, id);
  const i = tabs.findIndex((t) => t.key === key);
  if (i !== -1) {
    const cur = tabs[i];
    if (cur.name === name && cur.img === (img || "") && cur.sub === sub) return;
    write(tabs.map((t, j) => (j === i ? { ...t, name: name || t.name, img: img || "", sub } : t)));
    return;
  }
  const item = { type, id, key, name: name || TAB_TYPES[type].label, img: img || "", sub };
  const pos = afterKey ? tabs.findIndex((t) => t.key === afterKey) : -1;
  const next = pos === -1 ? [...tabs, item] : [...tabs.slice(0, pos + 1), item, ...tabs.slice(pos + 1)];
  // Passou do limite: tira as mais antigas, nunca a que acabou de abrir nem as fixadas.
  while (next.length > MAX) {
    const old = next.findIndex((t) => !t.pinned && t.key !== key);
    if (old === -1) break;
    next.splice(old, 1);
  }
  write(next);
}

/** Fecha a aba e devolve a vizinha que deve ficar aberta (ou null). */
export function closeCharTab(key) {
  const i = tabs.findIndex((t) => t.key === key);
  if (i === -1) return null;
  const next = tabs.filter((t) => t.key !== key);
  write(next);
  return next[i] || next[i - 1] || null;
}

/** Nova ordem das abas visíveis; as que estão no botão "+N" continuam depois. */
export function orderCharTabs(keys) {
  const first = keys.map((k) => tabs.find((t) => t.key === k)).filter(Boolean);
  const next = [...first, ...tabs.filter((t) => !keys.includes(t.key))];
  if (next.some((t, i) => t !== tabs[i])) write(next);
}

/** "Fechar as outras" mantém as fixadas. */
export function closeOtherCharTabs(key) {
  write(tabs.filter((t) => t.key === key || t.pinned));
}

/** Fixa (ou solta) uma aba: fica pequena, no começo, e não sai com "Fechar as outras" nem com o limite. */
export function pinCharTab(key, pinned) {
  const i = tabs.findIndex((t) => t.key === key);
  if (i === -1 || !!tabs[i].pinned === !!pinned) return;
  const item = { ...tabs[i], pinned: !!pinned };
  const rest = tabs.filter((t) => t.key !== key);
  // Fixada vai para o fim das fixadas; solta vai para logo depois delas.
  const at = rest.filter((t) => t.pinned).length;
  write([...rest.slice(0, at), item, ...rest.slice(at)]);
}

/** Seção da tela (ex.: Ficha, Informações) aberta por último em cada aba. */
export function getCharTabSection(key) {
  return tabs.find((t) => t.key === key)?.section ?? 0;
}

export function setCharTabSection(key, section) {
  const i = tabs.findIndex((t) => t.key === key);
  if (i === -1 || tabs[i].section === section) return;
  write(tabs.map((t, j) => (j === i ? { ...t, section } : t)));
}
