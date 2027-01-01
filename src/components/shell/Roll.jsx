import React, { useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SPRING } from "@/lib/motion";

const variants = {
  enter: (d) => ({ y: `${d * 90}%`, opacity: 0 }),
  on: { y: "0%", opacity: 1 },
  exit: (d) => ({ y: `${d * -90}%`, opacity: 0 }),
};

/** Valor que gira ao mudar: subiu, o novo vem de baixo; desceu, vem de cima. Parado na primeira vez. */
export default function Roll({ value, children }) {
  const last = useRef({ value, dir: 1 });
  if (last.current.value !== value) last.current = { value, dir: value > last.current.value ? 1 : -1 };
  const { dir } = last.current;
  return (
    <span className="relative inline-grid overflow-hidden">
      <AnimatePresence initial={false} custom={dir}>
        <motion.span key={value} custom={dir} variants={variants} initial="enter" animate="on" exit="exit" transition={SPRING} className="[grid-area:1/1]">
          {children ?? value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
