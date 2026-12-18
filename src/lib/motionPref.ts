import { useSyncExternalStore } from "react";
import { MotionGlobalConfig } from "motion/react";

/** Quanta animação o site usa: completa, suave (só cores e opacidade) ou nenhuma. */
export type MotionLevel = "full" | "soft" | "off";
const KEY = "aniq:motion";
const system = typeof window !== "undefined" ? window.matchMedia?.("(prefers-reduced-motion: reduce)") : undefined;
const listeners = new Set<() => void>();

function read(): MotionLevel {
  try {
    const v = localStorage.getItem(KEY);
    return v === "soft" || v === "off" ? v : "full";
  } catch {
    return "full";
  }
}
let pref = read();

export const motionPref = () => pref;
/** O aparelho pede menos movimento: vale mais que a escolha do site. */
export const systemReduces = () => !!system?.matches;
export const motionLevel = (): MotionLevel => (systemReduces() ? "off" : pref);

function apply() {
  const level = motionLevel();
  document.documentElement.dataset.motion = level;
  MotionGlobalConfig.skipAnimations = level === "off";
  listeners.forEach((fn) => fn());
}

export function setMotionPref(next: MotionLevel) {
  pref = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* sem armazenamento: vale só até fechar a página */
  }
  apply();
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useMotionLevel = () => useSyncExternalStore(subscribe, motionLevel);
export const useMotionPref = () => useSyncExternalStore(subscribe, motionPref);
/** true quando a tela deve evitar movimento (animações suaves ou desligadas). */
export const useReducedMotion = () => useMotionLevel() !== "full";

if (typeof document !== "undefined") {
  system?.addEventListener?.("change", apply);
  apply();
}
