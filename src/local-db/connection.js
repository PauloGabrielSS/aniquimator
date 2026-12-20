// O site está conversando com o servidor? Alimentado por cada chamada à API.
// null = tudo certo; "net" = sem internet; "server" = há internet, mas o
// servidor não responde (no plano gratuito, pode estar acordando).

import { useSyncExternalStore } from "react";
import { API_URL, CLOUD } from "./config";

const PROBE_MS = 15000;
let down = typeof navigator !== "undefined" && navigator.onLine === false ? "net" : null;
let probe = null;
const listeners = new Set();
const backListeners = new Set();

function set(next) {
  if (next === down) return;
  const back = down && !next;
  down = next;
  clearInterval(probe);
  // Nem toda tela conversa com a API o tempo todo: sem isto, o aviso não sairia.
  if (down === "server") probe = setInterval(check, PROBE_MS);
  listeners.forEach((fn) => fn());
  if (back) backListeners.forEach((fn) => fn());
}

function check() {
  if (document.visibilityState === "hidden") return;
  fetch(`${API_URL}/health`).then((r) => r.ok && noteOk(), () => {});
}

export const noteOk = () => set(null);
export const noteFail = () => set(navigator.onLine === false ? "net" : "server");

if (typeof window !== "undefined") {
  window.addEventListener("offline", () => set("net"));
  window.addEventListener("online", () => {
    if (!CLOUD) return set(null);
    // A rede voltou, mas só o servidor confirma.
    if (down) set("server");
    check();
  });
}

/** Chamado quando a conexão volta. */
export function onBack(fn) {
  backListeners.add(fn);
  return () => backListeners.delete(fn);
}

const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
export const getDown = () => down;
export const useDown = () => useSyncExternalStore(subscribe, getDown);
