import React from "react";
import { motion } from "motion/react";
import { cn } from "@/lib/utils";

// Preenchimento de barra (PV, PM, PI, progresso) que anda com mola. Se o valor
// muda de novo no meio do caminho (dois golpes seguidos), a barra muda de rumo a
// partir de onde está e com a velocidade que tinha, em vez de recomeçar a animação.
// Com "Animações desligadas" ou reduzir movimento, o MotionConfig do site corta o movimento.
export const BAR_SPRING = { type: "spring", stiffness: 260, damping: 30, mass: 0.9 };

export default function SpringFill({ pct, color, className, style, as = "span", transition = BAR_SPRING }) {
  const Tag = as === "div" ? motion.div : motion.span;
  const width = `${Math.max(0, Math.min(100, Number(pct) || 0))}%`;
  return <Tag className={cn("block h-full rounded-full", className)} style={{ background: color, ...style }} initial={false} animate={{ width }} transition={transition} />;
}
