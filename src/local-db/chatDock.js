// Mini chats flutuantes (parte inferior do site): quais conversas estão
// abertas, minimizadas ou não. Fica salvo no aparelho e vale em todas as páginas.

import { useSyncExternalStore } from "react";

const KEY = "aniq.chatDock";
const MAX = 4;
const listeners = new Set();

function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((w) => w && w.groupId) : [];
  } catch {
    return [];
  }
}

let state = { windows: load(), focus: null };

function set(next) {
  state = { ...state, ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(state.windows));
  } catch {
    /* opcional */
  }
  listeners.forEach((fn) => fn());
}

export const chatKey = (groupId, peer) => `${groupId}:${peer || "mesa"}`;

/** Abre (ou traz de volta) o mini chat de uma conversa. */
export function openChatWindow(groupId, peer = null) {
  const key = chatKey(groupId, peer);
  const rest = state.windows.filter((w) => w.key !== key);
  const windows = [...rest, { key, groupId, peer: peer || null, min: false }].slice(-MAX);
  set({ windows });
}

export function toggleChatWindow(key) {
  set({ windows: state.windows.map((w) => (w.key === key ? { ...w, min: !w.min } : w)) });
}

export function closeChatWindow(key) {
  set({ windows: state.windows.filter((w) => w.key !== key) });
}

/** Conversa aberta em tela cheia (aba Chat do grupo): o mini chat dela some enquanto isso. */
export function setChatFocus(key) {
  if (state.focus !== key) set({ focus: key });
}

const subscribe = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function useChatDock() {
  return useSyncExternalStore(subscribe, () => state, () => state);
}
