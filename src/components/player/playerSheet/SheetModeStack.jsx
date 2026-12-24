import React from "react";
import { motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";

// Entrada curta, só opacidade e um deslize pequeno (sem desfoque, que pesa em card grande).
const ENTER = { type: "spring", stiffness: 700, damping: 53, mass: 0.7 };
const STAGGER = 0.03;
const MAX_STAGGER = 5; // do sexto card em diante entram juntos: nada espera mais que ~0,15 s

/** Abre fragmentos (<>...</>) para animar cada card separadamente. */
function flatten(children) {
  return React.Children.toArray(children).flatMap((c) =>
    React.isValidElement(c) && c.type === React.Fragment ? flatten(c.props.children) : [c]
  );
}

/**
 * Troca entre a ficha de informações e a de combate.
 * A ficha antiga sai na hora (sem esperar a saída terminar) e os cards novos entram
 * em cascata curta. Com `instant` (troca pelo teclado) ou movimento reduzido, troca sem animar.
 * `onSwapped` avisa, antes de pintar, que a ficha nova já está na página.
 */
export default function SheetModeStack({ mode, children, onSwapped, instant = false }) {
  const reduce = useReducedMotion();
  const cards = flatten(children);
  const first = React.useRef(true);
  React.useLayoutEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    onSwapped?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);
  const still = reduce || instant;
  return (
    <div key={mode} className="legacy-cards flex flex-col gap-3">
      {cards.map((child, i) => (
        <motion.div
          key={child.key ?? i}
          initial={still || first.current ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...ENTER, delay: Math.min(i, MAX_STAGGER) * STAGGER }}
          className="empty:hidden"
        >
          {child}
        </motion.div>
      ))}
    </div>
  );
}
