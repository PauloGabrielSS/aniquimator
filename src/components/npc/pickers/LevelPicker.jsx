import React, { useEffect, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useMotionLevel } from "@/lib/motionPref";
import { cn } from "@/lib/utils";
import { levelColor } from "../../../libs/npcLook";

const MIN = 5;
const MAX = 60;
const STOPS = Array.from({ length: 12 }, (_, i) => MIN + i * 5);
const N = STOPS.length - 1;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stopOf = (level) => clamp((level - MIN) / 5, 0, N);

/**
 * Ímã: perto de um nível o botão quase não sai dele; entre dois, corre. Quanto maior o
 * expoente, mais forte. Contínuo, então não dá salto quando muda de nível.
 */
export function magnet(pos, force = 2.4) {
  const near = Math.round(pos);
  const d = (pos - near) * 2; // -1 a 1
  return near + (Math.sign(d) * Math.abs(d) ** force) / 2;
}

/** Marca de um nível: cresce quando o botão chega perto. */
function Tick({ i, at }) {
  const scale = useTransform(at, (x) => 1 + 0.9 * Math.max(0, 1 - Math.abs(x - i)));
  const past = useTransform(at, (x) => (x >= i - 0.05 ? 0 : 1));
  return (
    <motion.span aria-hidden="true" className="absolute top-1/2 -ml-[1.5px] -mt-[1.5px] size-[3px] rounded-full bg-white/80" style={{ left: `${(i / N) * 100}%`, scale }}>
      <motion.span className="absolute inset-0 rounded-full bg-muted-foreground" style={{ opacity: past }} />
    </motion.span>
  );
}

const stepBtn = "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-accent hover:text-foreground active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-30";

/**
 * Nível de 5 em 5 (até 60). O botão segue o dedo por uma mola curta e gruda no nível mais
 * próximo; o número muda durante o arraste, e a ficha só quando solta.
 */
export default function LevelPicker({ value = 5, onChange }) {
  const v = Number(value) || 5;
  const full = useMotionLevel() === "full";
  const [live, setLive] = useState(v); // o nível sob o botão
  const [held, setHeld] = useState(false);
  const track = useRef(null);
  const drag = useRef(false);
  const before = useRef(v);
  const goal = useMotionValue(stopOf(v));
  const at = useSpring(goal, { stiffness: 620, damping: 38, mass: 0.7 });
  const go = (pos) => (full ? goal.set(pos) : (goal.jump(pos), at.jump(pos)));
  useEffect(() => {
    if (drag.current) return;
    setLive(v);
    go(stopOf(v));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [v]);
  const commit = (level) => {
    const next = clamp(level, MIN, MAX);
    setLive(next);
    go(stopOf(next));
    if (next !== v) onChange(next);
  };
  const follow = (clientX) => {
    const r = track.current.getBoundingClientRect();
    const pos = clamp(((clientX - r.left) / (r.width || 1)) * N, 0, N);
    go(full ? magnet(pos) : Math.round(pos));
    const level = STOPS[Math.round(pos)];
    if (level !== before.current) {
      before.current = level;
      setLive(level);
      if (full) navigator.vibrate?.(6);
    }
    return level;
  };
  const release = (e, keep) => {
    if (!drag.current) return;
    drag.current = false;
    setHeld(false);
    commit(keep ? follow(e.clientX) : v);
  };
  const onKey = (e) => {
    const to = { ArrowRight: v + 5, ArrowUp: v + 5, ArrowLeft: v - 5, ArrowDown: v - 5, PageUp: v + 10, PageDown: v - 10, Home: MIN, End: MAX }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    commit(Math.round(to / 5) * 5);
  };
  const color = levelColor(live);
  const thumb = useTransform(at, (x) => `${(x / N) * 100}%`);
  const fill = useTransform(at, (x) => x / N);
  const tone = { backgroundColor: color, transition: "background-color 0.25s ease" };
  return (
    <div className="flex h-10 items-center gap-1 rounded-md border bg-background px-1">
      <button type="button" aria-label="Diminuir o nível" disabled={v <= MIN} onClick={() => commit(Math.ceil(v / 5) * 5 - 5)} className={stepBtn}><Minus className="size-3.5" /></button>
      <div
        role="slider"
        tabIndex={0}
        aria-label="Nível"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={live}
        onKeyDown={onKey}
        onPointerDown={(e) => {
          if (e.button) return;
          drag.current = true;
          before.current = live;
          setHeld(true);
          e.currentTarget.setPointerCapture?.(e.pointerId);
          follow(e.clientX);
        }}
        onPointerMove={(e) => drag.current && follow(e.clientX)}
        onPointerUp={(e) => release(e, true)}
        onPointerCancel={(e) => release(e, false)}
        className="group relative h-9 min-w-0 flex-1 cursor-grab touch-pan-y select-none px-2.5 outline-none active:cursor-grabbing"
      >
        <div ref={track} className="relative h-full">
          <span className={cn("absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/15 transition-[height] duration-150", held ? "h-2.5" : "h-1.5")}>
            <motion.span className="absolute inset-0 origin-left" style={{ scaleX: fill, ...tone }} />
          </span>
          {STOPS.map((s, i) => <Tick key={s} i={i} at={at} />)}
          {/* Largura do trilho: x em % anda exatamente de um nível a outro. */}
          <motion.span className="pointer-events-none absolute inset-0" style={{ x: thumb }}>
            <span
              className={cn("absolute left-0 top-1/2 -ml-2.5 -mt-2.5 size-5 rounded-full border-4 bg-white shadow-[0_1px_4px_rgb(0_0_0/0.35)] transition-transform duration-150 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ring", held && "scale-[1.18]")}
              style={{ borderColor: color, transitionProperty: "transform, border-color" }}
            />
          </motion.span>
        </div>
      </div>
      <b className="relative grid h-7 w-8 shrink-0 place-items-center overflow-hidden text-base font-bold tabular-nums">
        <AnimatePresence initial={false} mode="popLayout">
          <motion.span key={live} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ type: "spring", bounce: 0, duration: 0.22 }}>{live}</motion.span>
        </AnimatePresence>
      </b>
      <button type="button" aria-label="Aumentar o nível" disabled={v >= MAX} onClick={() => commit(Math.floor(v / 5) * 5 + 5)} className={stepBtn}><Plus className="size-3.5" /></button>
    </div>
  );
}
