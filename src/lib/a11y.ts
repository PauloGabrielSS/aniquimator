import { useSyncExternalStore } from "react";

/**
 * Opções de acessibilidade deste aparelho (Configurações > Idioma e acessibilidade).
 * Cada uma vira um atributo no <html> para o CSS (styles/tailwind.css, "Acessibilidade"):
 * - still: para os efeitos que ficam se mexendo (brilhos, balões, coração rachando, abertura).
 * - noflash: troca clarões, tremidas e piscadas por um destaque parado.
 * - focus: contorno forte em volta do que está com o foco do teclado.
 * stickyAlerts, confirm e shortcuts são lidas pelo código (avisos, confirmações e atalhos).
 */
export type A11yKey = "still" | "noflash" | "focus" | "stickyAlerts" | "confirm" | "shortcuts";
const DEFAULTS: Record<A11yKey, boolean> = { still: false, noflash: false, focus: false, stickyAlerts: false, confirm: false, shortcuts: true };
const ATTR: Partial<Record<A11yKey, string>> = { still: "still", noflash: "noflash", focus: "focusRing", stickyAlerts: "stickyAlerts" };
const storeKey = (k: A11yKey) => `aniq:a11y:${k}`;
const listeners = new Set<() => void>();

function read(k: A11yKey) {
  try {
    const v = localStorage.getItem(storeKey(k));
    return v == null ? DEFAULTS[k] : v === "1";
  } catch {
    return DEFAULTS[k];
  }
}
const state = Object.fromEntries((Object.keys(DEFAULTS) as A11yKey[]).map((k) => [k, read(k)])) as Record<A11yKey, boolean>;

function apply() {
  if (typeof document === "undefined") return;
  const ds = document.documentElement.dataset;
  (Object.keys(ATTR) as A11yKey[]).forEach((k) => {
    if (state[k]) ds[ATTR[k]!] = "";
    else delete ds[ATTR[k]!];
  });
}

export const a11y = (k: A11yKey) => state[k];
export function setA11y(k: A11yKey, on: boolean) {
  state[k] = on;
  try {
    localStorage.setItem(storeKey(k), on ? "1" : "0");
  } catch {
    /* vale só até fechar a página */
  }
  apply();
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useA11y = (k: A11yKey) => useSyncExternalStore(subscribe, () => state[k]);

apply();
