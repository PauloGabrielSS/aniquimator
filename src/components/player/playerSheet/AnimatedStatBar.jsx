import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Barra de PV/PM/PI animada.
 * - Ao perder: a barra cai na hora e um "rastro" claro mostra quanto saiu,
 *   encolhendo logo depois.
 * - Ao ganhar: o rastro mostra o novo valor e a barra cresce até ele, com brilho.
 * - O número conta até o valor novo e a diferença (−12 / +5) sobe e some.
 * Só anima transform/opacity/width de elementos pequenos; respeita
 * "reduzir movimento" do sistema.
 */
export default function AnimatedStatBar({ label, value, max, color, trail, icon: Icon, className }) {
  const reduce = useReducedMotion();
  const pct = (v) => (max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0);

  const prev = useRef(value);
  const [deltas, setDeltas] = useState([]);
  const [pulse, setPulse] = useState(null); // "up" | "down"
  const shown = useMotionValue(value);
  const rounded = useTransform(shown, (v) => Math.round(v));
  const [display, setDisplay] = useState(value);
  useEffect(() => rounded.on("change", setDisplay), [rounded]);

  const fill = useMotionValue(pct(value));
  const ghost = useMotionValue(pct(value));
  const fillW = useTransform(fill, (v) => `${v}%`);
  const ghostW = useTransform(ghost, (v) => `${v}%`);

  useEffect(() => {
    const from = prev.current;
    prev.current = value;
    if (from === value) {
      fill.set(pct(value));
      ghost.set(pct(value));
      return;
    }
    const diff = value - from;
    const id = Date.now() + Math.random();
    setDeltas((d) => [...d.slice(-2), { id, diff }]);
    window.setTimeout(() => setDeltas((d) => d.filter((x) => x.id !== id)), 1100);
    setPulse(diff < 0 ? "down" : "up");
    window.setTimeout(() => setPulse(null), 600);

    if (reduce) {
      fill.set(pct(value));
      ghost.set(pct(value));
      shown.set(value);
      return;
    }
    const spring = { type: "spring", stiffness: 170, damping: 24 };
    animate(shown, value, { duration: 0.5, ease: "easeOut" });
    if (diff < 0) {
      fill.set(pct(value)); // cai na hora
      animate(ghost, pct(value), { ...spring, delay: 0.35 }); // rastro alcança depois
    } else {
      ghost.set(pct(value)); // mostra até onde vai
      animate(fill, pct(value), spring);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, max]);

  return (
    <div className={cn("relative", className)} data-slot="stat-bar">
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
          {Icon && <Icon className="size-3.5" style={{ color }} />}
          {label}
        </span>
        <span className="relative text-sm font-semibold tabular-nums text-foreground">
          {display}
          <span className="font-normal text-muted-foreground">/{max}</span>
          <AnimatePresence>
            {deltas.slice(-1).map((d) => (
              <motion.span
                key={d.id}
                initial={{ opacity: 0, x: 6, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: -4 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className={cn(
                  "pointer-events-none absolute right-full top-1/2 mr-1.5 -translate-y-1/2 whitespace-nowrap rounded-md px-1 text-[11px] font-bold leading-4",
                  d.diff < 0 ? "bg-rose-500/12 text-rose-600 dark:text-rose-400" : "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                )}
              >
                {d.diff > 0 ? `+${d.diff}` : d.diff}
              </motion.span>
            ))}
          </AnimatePresence>
        </span>
      </div>
      <motion.div
        className="relative h-2.5 overflow-hidden rounded-full bg-muted"
        animate={
          pulse && !reduce
            ? { scale: pulse === "down" ? [1, 1.02, 1] : [1, 1.015, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.35 }}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
      >
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: ghostW, background: trail }}
        />
        <motion.div
          className="absolute inset-y-0 left-0 rounded-full"
          style={{ width: fillW, background: color }}
        />
        <AnimatePresence>
          {pulse === "up" && !reduce && (
            <motion.div
              key="glow"
              className="absolute inset-0 rounded-full"
              initial={{ opacity: 0.55 }}
              animate={{ opacity: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.6 }}
              style={{ boxShadow: `inset 0 0 0 2px ${color}`, background: `${color}33` }}
            />
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
