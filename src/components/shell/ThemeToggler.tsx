import * as React from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useThemeContext, type ThemeMode } from "@/ThemeContext";

type Selection = "light" | "system" | "dark";
const NEXT: Record<Selection, Selection> = { light: "system", system: "dark", dark: "light" };
const ICONS = { light: Sun, dark: Moon, system: Monitor };
const LABEL = { light: "claro", dark: "escuro", system: "do sistema" };

/**
 * Alternador de tema (claro → sistema → escuro) com o efeito do Theme Toggler
 * do Animate UI: o tema novo se espalha num círculo a partir do botão
 * (View Transitions API). Sem suporte ou com animações reduzidas, troca direto.
 */
export default function ThemeToggler({ direction = "ltr" }: { direction?: "ltr" | "rtl" | "ttb" | "btt" }) {
  const { mode, setMode } = useThemeContext() as { mode: ThemeMode; setMode: (m: ThemeMode) => void };
  const ref = React.useRef<HTMLButtonElement | null>(null);
  const effective: Selection = mode === "black" ? "dark" : (mode as Selection);
  const Icon = ICONS[effective];

  const toggle = () => {
    const next = NEXT[effective];
    const doc = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!doc.startViewTransition || reduce || !ref.current) {
      setMode(next);
      return;
    }
    const r = ref.current.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const transition = doc.startViewTransition(() => {
      flushSync(() => setMode(next));
    });
    transition.ready
      .then(() => {
        const from =
          direction === "rtl"
            ? `circle(0px at ${innerWidth - x}px ${y}px)`
            : direction === "ttb"
            ? `circle(0px at ${x}px 0px)`
            : direction === "btt"
            ? `circle(0px at ${x}px ${innerHeight}px)`
            : `circle(0px at ${x}px ${y}px)`;
        document.documentElement.animate(
          { clipPath: [from, `circle(${radius * 1.05}px at ${x}px ${y}px)`] },
          { duration: 650, easing: "cubic-bezier(0.65, 0, 0.35, 1)", pseudoElement: "::view-transition-new(root)" }
        );
      })
      .catch(() => {});
  };

  return (
    <Button
      ref={ref}
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label={`Tema ${LABEL[effective]}. Mudar para ${LABEL[NEXT[effective]]}`}
      title={`Tema ${LABEL[effective]} (clique para ${LABEL[NEXT[effective]]})`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={effective}
          initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
          transition={{ duration: 0.2 }}
          className="grid place-items-center"
        >
          <Icon className="size-[18px]" />
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}
