import { flushSync } from "react-dom";
import { motionLevel } from "./motionPref";

type VTDocument = Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> } };
const CLASS = "aq-theme-fade";

/**
 * Troca de cores aos poucos: a tela antiga se desfaz na nova (a duração está em
 * tailwind.css). Os cliques continuam chegando à página durante a troca.
 */
export function fadeTheme(change: () => void) {
  const doc = document as VTDocument;
  const root = document.documentElement;
  const busy = root.classList.contains("aq-hero") || root.classList.contains(CLASS);
  if (!doc.startViewTransition || busy || motionLevel() === "off" || document.visibilityState !== "visible") return change();
  root.classList.add(CLASS);
  const vt = doc.startViewTransition(() => flushSync(change));
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).finally(() => root.classList.remove(CLASS));
}
