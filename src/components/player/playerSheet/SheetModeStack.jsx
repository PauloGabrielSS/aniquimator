import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.032, delayChildren: 0.014 } },
  exit: { opacity: 0, y: -6, transition: { duration: 0.098, ease: "easeIn" } },
};

const item = {
  hidden: { opacity: 0, y: 14, scale: 0.985, filter: "blur(4px)" },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { type: "spring", stiffness: 760, damping: 46, mass: 0.7 },
  },
};

/** Abre fragmentos (<>...</>) para animar cada card separadamente. */
function flatten(children) {
  return React.Children.toArray(children).flatMap((c) =>
    React.isValidElement(c) && c.type === React.Fragment ? flatten(c.props.children) : [c]
  );
}

/**
 * Troca suave entre a ficha de informações e a de combate:
 * os cards antigos somem juntos e os novos entram um após o outro.
 * `onSwapped` avisa quando a ficha antiga já saiu da página.
 */
export default function SheetModeStack({ mode, children, onSwapped }) {
  const reduce = useReducedMotion();
  const cards = flatten(children);
  return (
    <AnimatePresence mode="wait" initial={false} onExitComplete={onSwapped}>
      <motion.div key={mode} variants={container} initial="hidden" animate="show" exit="exit" className="legacy-cards flex flex-col gap-3">
        {cards.map((child, i) => (
          <motion.div key={child.key ?? i} variants={reduce ? undefined : item} style={{ transformOrigin: "50% 0%" }} className="empty:hidden">
            {child}
          </motion.div>
        ))}
      </motion.div>
    </AnimatePresence>
  );
}
