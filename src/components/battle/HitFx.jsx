import React, { useEffect, useRef, useState } from "react";
import SpringFill from "@/components/shell/SpringFill";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import { damageType } from "@/libs/damageTypes";
import { motionLevel, useMotionLevel } from "@/lib/motionPref";

/**
 * Retrato que reage ao PV: treme e solta o número quando `value` muda.
 * `worse` (opcional) é para quando só se sabe o estado: sobe quando piora.
 * `typeOf` devolve o tipo do último dano, para a cor do número.
 */
export function HitSpot({ value = null, worse = null, typeOf, className, children }) {
  const prev = useRef({ value, worse });
  const [hits, setHits] = useState([]);
  const [shake, setShake] = useState(0);
  useEffect(() => {
    const from = prev.current;
    prev.current = { value, worse };
    const diff = value != null && from.value != null ? value - from.value : 0;
    if (diff < 0 || (worse != null && from.worse != null && worse > from.worse)) setShake((n) => n + 1);
    if (!diff) return;
    const id = Math.random();
    setHits((h) => [...h.slice(-2), { id, diff, color: diff > 0 ? "#34d399" : damageType(typeOf?.())?.color || "#fb7185" }]);
    setTimeout(() => setHits((h) => h.filter((x) => x.id !== id)), 1100);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, worse]);
  return (
    <span className={cn("relative block shrink-0", className)}>
      <span key={shake} className={cn("block size-full", shake > 0 && "aq-shake")}>{children}</span>
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 grid place-items-center">
        <AnimatePresence>
          {hits.map((h) => (
            <motion.span
              key={h.id}
              initial={{ opacity: 0, y: 8, scale: 0.6 }}
              animate={{ opacity: 1, y: -14, scale: 1 }}
              exit={{ opacity: 0, y: -30 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className="aq-hit-number col-start-1 row-start-1 whitespace-nowrap text-xl font-black tabular-nums"
              style={{ color: h.color }}
            >
              {h.diff > 0 ? "+" : "−"}{Math.abs(h.diff)}
            </motion.span>
          ))}
        </AnimatePresence>
      </span>
    </span>
  );
}

/** Preenchimento da barra com um rastro do que acabou de sair. */
export function TrailFill({ pct, color, className }) {
  // A barra anda com mola (muda de rumo se chegar outro golpe no meio); o rastro
  // claro atrás dela demora um pouco mais, para mostrar quanto foi perdido.
  return (
    <span className="relative block h-full">
      <SpringFill className={cn("absolute inset-y-0 left-0 opacity-40", className)} pct={pct} color={color} transition={{ type: "spring", stiffness: 90, damping: 22, delay: 0.25 }} />
      <SpringFill className={cn("absolute inset-y-0 left-0", className)} pct={pct} color={color} />
    </span>
  );
}

/** Faixa rápida no meio da tela: rodada nova, Iniciativa e "Sua vez!". */
export function MomentBanner({ round, mine = false, init = false, calm = false }) {
  const level = useMotionLevel();
  const prev = useRef({ round, mine, init, calm });
  const [show, setShow] = useState(null);
  useEffect(() => {
    const was = prev.current;
    prev.current = { round, mine, init, calm };
    const next = calm ? null : was.calm ? { text: "Confronto!" } : mine && !was.mine ? { text: "Sua vez!", me: true } : init && !was.init ? { text: "Iniciativa!" } : round > was.round ? { text: `Rodada ${round}` } : null;
    if (!next || motionLevel() === "off") return;
    if (next.me) navigator.vibrate?.([60, 40, 60]);
    setShow({ ...next, id: Math.random() });
  }, [round, mine, init, calm]);
  useEffect(() => {
    if (!show) return;
    const id = setTimeout(() => setShow(null), 1300);
    return () => clearTimeout(id);
  }, [show]);
  if (level === "off") return null;
  return createPortal(
    <div aria-hidden="true" className="tw pointer-events-none fixed inset-x-0 top-[34vh] z-[1450] overflow-hidden">
      <AnimatePresence mode="wait">
        {show && (
          <motion.div
            key={show.id}
            initial={{ opacity: 0, x: "-12%" }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: "12%" }}
            transition={{ duration: 0.28, ease: "easeOut" }}
            className={cn("aq-moment flex items-center justify-center py-4 text-white", show.me ? "[--moment:#059669]" : "[--moment:#18181b]")}
          >
            <span className="text-4xl font-black tracking-tight drop-shadow sm:text-5xl">{show.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
