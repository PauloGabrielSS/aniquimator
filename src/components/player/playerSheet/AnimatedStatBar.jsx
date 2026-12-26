import VitalIcon, { isVital } from "@/components/shell/VitalIcon";
import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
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
// Aviso de recurso baixo (≤ 25%) ou esgotado, com um efeito próprio para cada um.
const LOW = {
  hp: { low: "Crítico", empty: "Sem PV", bar: "aq-low-hp", icon: "aq-low-hp-icon", chip: "bg-rose-500/15 text-rose-700 dark:text-rose-400" },
  mp: { low: "Mana baixa", empty: "Sem PM", bar: "aq-low-mp", icon: "aq-low-mp-icon", chip: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  ip: { low: "Poucos PI", empty: "Sem PI", bar: "aq-low-ip", icon: "aq-low-ip-icon", chip: "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" },
};

/**
 * `compact`: uma linha só (ícone, barra, número), para a barra rápida do topo
 * da ficha. Tem os mesmos efeitos da versão grande; o aviso de recurso baixo
 * fica no ícone e na barra, e o texto dele vai para a dica.
 */
/**
 * `particle`: ícone que cai da barra quando o valor desce (e sobe, pequeno, quando cresce) — usado nos
 * pontos especiais de classe, um por ponto (até 6).
 */
/** `barOnly`: só a barra (com rastro, brilho, aviso de recurso baixo e o +/− da mudança), para o card Controles. */
export default function AnimatedStatBar({ label, value, max, color, trail, icon: Icon, className, kind, compact = false, barOnly = false, flySlot, onScrub, particle: Particle }) {
  const reduce = useReducedMotion();
  const ratio = max > 0 ? value / max : 1;
  const lowState = kind && LOW[kind] && max > 0 ? (value <= 0 ? "empty" : ratio <= 0.25 ? "low" : null) : null;
  const low = lowState ? LOW[kind] : null;
  const pct = (v) => (max > 0 ? Math.max(0, Math.min(100, (v / max) * 100)) : 0);

  const prev = useRef(value);
  // Arrastar na barra (só com `onScrub`, no card Controles): o valor segue o dedo 1:1.
  const valueRef = useRef(value);
  valueRef.current = value;
  const drag = useRef(null); // { id, x0, start, active, rect }
  const [scrubbing, setScrubbing] = useState(false);
  const [deltas, setDeltas] = useState([]);
  const [bits, setBits] = useState([]);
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
    // Durante o arraste a barra acompanha direto, sem rastro nem −1 a cada passo.
    if (drag.current?.active) {
      fill.set(pct(value));
      ghost.set(pct(value));
      shown.set(value);
      return;
    }
    const diff = value - from;
    const id = Date.now() + Math.random();
    setDeltas((d) => [...d.slice(-2), { id, diff }]);
    if (Particle && !reduce) {
      const n = Math.min(6, Math.abs(diff));
      const at = pct(diff < 0 ? from : value);
      const add = Array.from({ length: n }, (_, k) => ({ id: `${id}-${k}`, down: diff < 0, at, dx: (k - (n - 1) / 2) * 9 + (Math.random() * 6 - 3), delay: k * 0.06 }));
      setBits((b) => [...b.slice(-12), ...add]);
      window.setTimeout(() => setBits((b) => b.filter((x) => !add.includes(x))), 1300);
    }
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

  const deltaChip = (cls) => (
    <AnimatePresence>
      {deltas.slice(-1).map((d) => (
        <motion.span
          key={d.id}
          initial={{ opacity: 0, x: 6, scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -4 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className={cn(
            "pointer-events-none absolute right-full top-1/2 -translate-y-1/2 whitespace-nowrap rounded-md px-1 font-bold",
            cls,
            d.diff < 0 ? "bg-rose-500/12 text-rose-700 dark:text-rose-400" : "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400"
          )}
        >
          {d.diff > 0 ? `+${d.diff}` : d.diff}
        </motion.span>
      ))}
    </AnimatePresence>
  );
  const particles = Particle ? (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-visible">
      <AnimatePresence>
        {bits.map((b) => (
          <motion.span
            key={b.id}
            className="absolute top-1/2 z-10"
            style={{ left: `${b.at}%`, color }}
            initial={{ x: "-50%", y: "-50%", opacity: 0, scale: 0.6, rotate: 0 }}
            animate={
              b.down
                ? { x: `calc(-50% + ${b.dx}px)`, y: ["-50%", "-120%", "260%"], opacity: [0, 1, 0], scale: [0.6, 1, 0.8], rotate: b.dx > 0 ? 70 : -70 }
                : { x: `calc(-50% + ${b.dx}px)`, y: ["60%", "-260%"], opacity: [0, 1, 0], scale: [0.4, 0.9, 0.6] }
            }
            exit={{ opacity: 0 }}
            transition={{ duration: b.down ? 1.05 : 0.9, delay: b.delay, ease: b.down ? [0.3, 0, 0.7, 1] : "easeOut" }}
          >
            <Particle className="size-3.5 drop-shadow-sm" />
          </motion.span>
        ))}
      </AnimatePresence>
    </span>
  ) : null;
  // `flySlot`: marca a barra para a troca de modo (lib/barFlight.js) levar PV/PM/PI de um lugar a outro.
  const bar = (h) => (
    <div className="relative" data-fly-slot={flySlot} data-fly={flySlot ? kind : undefined}>
    <motion.div
      data-track
      data-stat={kind || undefined}
      className={cn("relative overflow-hidden rounded-full bg-muted", h, low && low.bar)}
      style={{ "--bar-color": color }}
      animate={pulse && !reduce ? { scale: pulse === "down" ? [1, 1.02, 1] : [1, 1.015, 1] } : { scale: 1 }}
      transition={{ duration: 0.35 }}
      role={onScrub ? undefined : "progressbar"}
      aria-label={onScrub ? undefined : low ? `${label} (${lowState === "empty" ? low.empty : low.low})` : label}
      aria-valuemin={onScrub ? undefined : 0}
      aria-valuemax={onScrub ? undefined : max}
      aria-valuenow={onScrub ? undefined : value}
    >
      <motion.div className="absolute inset-y-0 left-0 rounded-full" style={{ width: ghostW, background: trail }} />
      <motion.div data-fill className="absolute inset-y-0 left-0 rounded-full" style={{ width: fillW, background: color }} />
      <AnimatePresence>
        {pulse === "up" && !reduce && (
          <motion.div
            key="glow"
            className="absolute inset-0 rounded-full"
            initial={{ opacity: 0.55 }}
            animate={{ opacity: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
            style={{ boxShadow: `inset 0 0 0 2px ${color}`, background: `color-mix(in oklab, ${color} 20%, transparent)` }}
          />
        )}
      </AnimatePresence>
    </motion.div>
    {/* Ponto de crise: metade dos PV. Fica vermelho quando já se está nele ou abaixo. */}
    {kind === "hp" && max > 1 && (
      <span aria-hidden="true" title={`Crise: ${Math.floor(max / 2)} PV ou menos`} className={cn("pointer-events-none absolute -inset-y-0.5 left-1/2 w-0.5 -translate-x-1/2 rounded-full", value <= max / 2 ? "bg-rose-500" : "bg-foreground/35")} />
    )}
    {onScrub && (
      <motion.span
        aria-hidden="true"
        className={cn("pointer-events-none absolute top-1/2 z-10 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-background shadow-sm transition-opacity", scrubbing ? "opacity-100" : "opacity-0 group-hover/scrub:opacity-100 group-focus-visible/scrub:opacity-100")}
        style={{ left: fillW, borderColor: color }}
      >
        {scrubbing && <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 rounded-md bg-foreground px-1.5 text-[0.6875rem] font-semibold leading-5 tabular-nums text-background">{value}</span>}
      </motion.span>
    )}
    {particles}
    </div>
  );

  const showDelta = (diff) => {
    if (!diff) return;
    const id = Date.now() + Math.random();
    setDeltas((d) => [...d.slice(-2), { id, diff }]);
    window.setTimeout(() => setDeltas((d) => d.filter((x) => x.id !== id)), 1100);
    setPulse(diff < 0 ? "down" : "up");
    window.setTimeout(() => setPulse(null), 600);
  };
  const valueAt = (clientX, rect) => Math.round(Math.max(0, Math.min(1, (clientX - rect.left) / rect.width)) * max);
  // Só começa a arrastar depois de 6 px na horizontal: um toque sem querer não muda nada,
  // e o gesto vertical continua rolando a página (touch-action: pan-y).
  const scrub = onScrub && max > 0 ? {
    role: "slider",
    tabIndex: 0,
    "aria-label": `${label}: arraste a barra ou use as setas`,
    "aria-valuemin": 0,
    "aria-valuemax": max,
    "aria-valuenow": value,
    style: { touchAction: "pan-y" },
    onPointerDown: (e) => {
      if (e.button) return;
      const track = e.currentTarget.querySelector("[data-track]");
      if (!track) return;
      drag.current = { id: e.pointerId, x0: e.clientX, start: valueRef.current, active: false, rect: track.getBoundingClientRect() };
    },
    onPointerMove: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      if (!d.active) {
        if (Math.abs(e.clientX - d.x0) < 6) return;
        d.active = true;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        setScrubbing(true);
      }
      const v = valueAt(e.clientX, d.rect);
      if (v !== valueRef.current) onScrub(v);
    },
    onPointerUp: (e) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId) return;
      drag.current = null;
      if (!d.active) return;
      setScrubbing(false);
      showDelta(valueRef.current - d.start);
    },
    onPointerCancel: () => {
      if (drag.current?.active) setScrubbing(false);
      drag.current = null;
    },
    onKeyDown: (e) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 5, PageDown: -5 }[e.key];
      const to = e.key === "Home" ? 0 : e.key === "End" ? max : step != null ? Math.max(0, Math.min(max, value + step)) : null;
      if (to == null) return;
      e.preventDefault();
      if (to !== value) onScrub(to);
    },
  } : {};

  if (barOnly) {
    return (
      <div className={cn("relative", onScrub && "group/scrub -my-2.5 cursor-ew-resize rounded-full py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-ring", className)} data-slot="stat-bar" data-low={lowState || undefined} title={low ? (lowState === "empty" ? low.empty : low.low) : undefined} {...scrub}>
        {bar("h-2")}
        <span className="pointer-events-none absolute -top-0.5 right-0 h-0 text-[0.6875rem]">{deltaChip("mr-1 -translate-y-full leading-4")}</span>
      </div>
    );
  }

  if (compact) {
    return (
      <div className={cn("flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1 sm:flex-nowrap", className)} data-slot="stat-bar" data-low={lowState || undefined} title={low ? (lowState === "empty" ? low.empty : low.low) : undefined}>
        {isVital(kind) ? <VitalIcon kind={kind} value={value} max={max} color={color} className={cn("size-3", low && low.icon)} /> : Icon && <Icon className={cn("size-3 shrink-0", low && low.icon)} style={{ color }} />}
        <div className="order-last w-full sm:order-none sm:w-auto sm:min-w-8 sm:flex-1">{bar("h-1 sm:h-1.5")}</div>
        <span className="relative shrink-0 text-[0.6875rem] font-semibold tabular-nums text-foreground/80">
          {display}
          <span className="font-normal text-muted-foreground">/{max}</span>
          {deltaChip("mr-1 text-[0.625rem] leading-4")}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("relative", className)} data-slot="stat-bar" data-low={lowState || undefined}>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground">
          {isVital(kind) ? <VitalIcon kind={kind} value={value} max={max} color={color} className={cn("size-3.5", low && low.icon)} /> : Icon && <Icon className={cn("size-3.5", low && low.icon)} style={{ color }} />}
          {label}
          <AnimatePresence>
            {low && (
              <motion.span
                key={lowState}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className={cn("rounded-full px-1.5 text-[0.5625rem] font-bold uppercase leading-4 tracking-wide", low.chip)}
              >
                {lowState === "empty" ? low.empty : low.low}
              </motion.span>
            )}
          </AnimatePresence>
        </span>
        <span className="relative text-sm font-semibold tabular-nums text-foreground">
          {display}
          <span className="font-normal text-muted-foreground">/{max}</span>
          {deltaChip("mr-1.5 text-[0.6875rem] leading-4")}
        </span>
      </div>
      {bar("h-2.5")}
    </div>
  );
}
