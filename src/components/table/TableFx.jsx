import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Flame, Hand, Heart, Laugh, Skull, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

export const REACT_ICON = { fire: Flame, clap: Hand, wow: Sparkles, laugh: Laugh, heart: Heart, skull: Skull };
const REACT_TONE = { fire: "text-orange-500", clap: "text-amber-500", wow: "text-sky-500", laugh: "text-yellow-500", heart: "text-rose-500", skull: "text-zinc-500" };

/** Um dado: gira ~600 ms trocando de face e assenta com uma mola leve. Sem movimento: o número direto. */
function Die({ value, delay, tone }) {
  const reduce = useReducedMotion();
  const [face, setFace] = useState(reduce ? value : 1 + Math.floor(Math.random() * 20));
  useEffect(() => {
    if (reduce) return setFace(value);
    let n = 0;
    const t = setInterval(() => {
      n += 1;
      setFace(n >= 10 ? value : 1 + Math.floor(Math.random() * 20));
      if (n >= 10) clearInterval(t);
    }, 60);
    return () => clearInterval(t);
  }, [value, reduce]);
  return (
    <motion.span
      initial={reduce ? { opacity: 0 } : { opacity: 0, rotate: -200, scale: 0.9 }}
      animate={reduce ? { opacity: 1 } : { opacity: 1, rotate: 0, scale: 1 }}
      transition={reduce ? { duration: 0.15 } : { type: "spring", duration: 0.6, bounce: 0.25, delay }}
      className={cn("grid size-12 place-items-center rounded-xl border-2 bg-background text-xl font-bold tabular-nums shadow-sm", tone)}
    >
      {face}
    </motion.span>
  );
}

/** Rolagens mostradas à mesa: cartão no alto da tela, some sozinho em 4 s (tocar fecha). */
export function RollFlashes({ list, onDone }) {
  useEffect(() => {
    if (!list.length) return undefined;
    const t = setTimeout(() => onDone(list[0].id), 4200);
    return () => clearTimeout(t);
  }, [list, onDone]);
  const f = list[0];
  const c = f?.card;
  const tone = c?.crit ? "border-emerald-500 text-emerald-700 dark:text-emerald-300" : c?.fumble ? "border-rose-500 text-rose-700 dark:text-rose-300" : "border-primary/50";
  return createPortal(
    <div className="tw aq-below-status pointer-events-none fixed inset-x-0 top-16 z-[70] flex justify-center px-3">
      <AnimatePresence mode="wait">
        {c && (
          <motion.div
            key={f.id}
            role="status"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.14 } }}
            className={cn("pointer-events-auto flex max-w-full items-center gap-3 rounded-2xl border bg-card/95 p-3 pr-2 shadow-lg backdrop-blur", c.crit && "ring-2 ring-emerald-500/40", c.fumble && "ring-2 ring-rose-500/40")}
          >
            <span className="flex gap-1.5">{c.d.map((v, i) => <Die key={i} value={v} delay={i * 0.06} tone={tone} />)}</span>
            <span className="min-w-0">
              <span className="block truncate text-xs text-muted-foreground">{c.by || "Alguém"} rolou{c.name ? ` · ${c.name}` : ""}</span>
              <span className="flex items-baseline gap-2">
                <b className="text-2xl tabular-nums">{c.total}</b>
                {c.mod !== 0 && <span className="text-xs tabular-nums text-muted-foreground">{c.mod > 0 ? `+${c.mod}` : c.mod}</span>}
                {c.crit && <b className="text-sm text-emerald-700 dark:text-emerald-300">Crítico!</b>}
                {c.fumble && <b className="text-sm text-rose-700 dark:text-rose-300">Falha crítica</b>}
              </span>
            </span>
            <button type="button" aria-label="Fechar a rolagem" onClick={() => onDone(f.id)} className="grid size-8 place-items-center self-start rounded-md text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}

/** Reação num cartão: o ícone sobe e some (~900 ms) em cima do cartão, se ele estiver na tela. */
export function ReactBursts({ list, onDone }) {
  const reduce = useReducedMotion();
  return createPortal(
    <div className="tw pointer-events-none fixed inset-0 z-[65]" aria-live="polite">
      <AnimatePresence>
        {list.map((f) => {
          const Icon = REACT_ICON[f.card.r] || Sparkles;
          return (
            <motion.span
              key={f.id}
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, y: 0 }}
              animate={reduce ? { opacity: [0, 1, 1, 0] } : { opacity: [0, 1, 1, 0], scale: 1, y: -42 }}
              transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1], times: [0, 0.15, 0.7, 1] }}
              onAnimationComplete={() => onDone(f.id)}
              style={{ left: f.x, top: f.y }}
              className="absolute flex -translate-x-1/2 items-center gap-1 rounded-full border bg-card/95 px-2 py-1 text-xs font-medium shadow-md"
            >
              <Icon className={cn("size-4", REACT_TONE[f.card.r])} /> <span className="max-w-[8rem] truncate">{f.card.by}</span>
            </motion.span>
          );
        })}
      </AnimatePresence>
    </div>,
    document.body
  );
}
