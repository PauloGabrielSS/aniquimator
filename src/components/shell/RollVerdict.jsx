import React, { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Sparkles, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { motionLevel, useMotionLevel } from "@/lib/motionPref";
import { playSfx } from "@/lib/sfx";

const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + 0.2;
  return { x: Math.cos(a) * (90 + (i % 3) * 22), y: Math.sin(a) * (30 + (i % 4) * 7), s: 4 + (i % 3) * 2 };
});

/**
 * "Sucesso crítico!" com brilho dourado, "Falha crítica!" com tremor.
 * `live` = acabou de sair (anima); `feel` = vibra o celular de quem rolou.
 */
export default function RollVerdict({ crit, fumble, live = true, feel = true, className, children }) {
  const ref = useRef(null);
  const full = useMotionLevel() === "full";
  useEffect(() => {
    if (live && feel && (crit || fumble)) playSfx(crit ? "crit" : "fumble");
    if (!live || motionLevel() === "off") return;
    // Vibra no mesmo instante do som e só no que importa: crítico ou falha crítica.
    if (feel && (crit || fumble)) navigator.vibrate?.(crit ? [40, 50, 90] : 260);
    if (fumble && motionLevel() === "full") {
      ref.current
        ?.closest('[data-slot="dialog-content"]')
        ?.animate([0, -7, 6, -4, 3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 380, easing: "ease-out" });
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!crit && !fumble) return null;
  return (
    <div
      ref={ref}
      className={cn(
        "relative flex flex-col gap-2 rounded-xl border px-3 py-2.5 text-center",
        crit ? "aq-crit border-amber-500/60 text-amber-800 dark:text-amber-200" : "border-rose-500/50 bg-rose-500/12 text-rose-700 dark:text-rose-300",
        live && (crit ? "aq-crit-live" : "aq-shake"),
        className
      )}
    >
      {crit && live && full && (
        <span aria-hidden="true" className="pointer-events-none absolute left-1/2 top-5">
          {SPARKS.map((p, i) => (
            <motion.span
              key={i}
              className="absolute rounded-full bg-amber-400"
              style={{ width: p.s, height: p.s }}
              initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
              animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.4 }}
              transition={{ duration: 0.75, ease: "easeOut", delay: 0.05 }}
            />
          ))}
        </span>
      )}
      <motion.p
        initial={live ? { scale: crit ? 0.6 : 1.25, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 420, damping: crit ? 14 : 24 }}
        className="m-0 flex items-center justify-center gap-1.5 text-base font-black"
      >
        {crit ? <Sparkles className="size-4" /> : <TriangleAlert className="size-4" />}
        {crit ? "Sucesso crítico!" : "Falha crítica!"}
      </motion.p>
      {children}
    </div>
  );
}
