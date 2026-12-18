import { flushSync } from "react-dom";
import { motionLevel } from "@/lib/motionPref";

/**
 * Troca o tema com o efeito do Theme Toggler do Animate UI: o tema novo se
 * espalha num círculo a partir do botão clicado (View Transitions API). Sem
 * suporte ou com animações suaves ou desligadas, troca direto.
 */
export function revealTheme(origin: HTMLElement, apply: () => void) {
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (!doc.startViewTransition || motionLevel() !== "full") {
    apply();
    return;
  }
  const r = origin.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  doc
    .startViewTransition(() => flushSync(apply))
    .ready.then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius * 1.05}px at ${x}px ${y}px)`] },
        { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
      );
    })
    .catch(() => {});
}
