import React, { useEffect, useRef } from "react";
import { useMotionLevel } from "@/lib/motionPref";
import { cn } from "@/lib/utils";
import { drawFlames } from "./villainFlames";

const MAX_PIXELS = 2200000; // fichas muito altas desenham em resolução menor
const FRAME_MS = 1000 / 30;
const GROW_S = 0.45;

const radiusOf = (el) => (el ? parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0 : 0);

/**
 * Labaredas vermelhas, em estilo de desenho, em volta do elemento pai (que precisa de
 * `relative`), só do vilão Supremo. `top`, `side` e `base`: quanto o fogo passa da borda, em
 * px. `ignite`: nasce crescendo. Os cantos seguem os do pai ou, se ele não tiver, os do
 * elemento anterior. Só anima à vista e com as animações completas; senão, fica parado.
 */
export default function VillainFire({ top = 56, side = 14, base = 10, ignite = false, className }) {
  const ref = useRef(null);
  const full = useMotionLevel() === "full";
  useEffect(() => {
    const el = ref.current;
    const ctx = el.getContext("2d");
    if (!ctx) return undefined;
    let frame = 0;
    let last = 0;
    let seen = false;
    let radius = 0;
    let border = 0;
    let age = ignite && full ? 0 : GROW_S;
    let time = 4 + Math.random() * 40; // dois vilões não queimam iguais
    const measure = () => {
      const own = radiusOf(el.parentElement);
      radius = own || radiusOf(el.previousElementSibling);
      border = own ? el.parentElement.clientLeft : 0; // o canvas começa por dentro da borda do pai
    };
    const draw = (moving) => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)));
      const pw = Math.max(1, Math.round(w * scale));
      const ph = Math.max(1, Math.round(h * scale));
      if (el.width !== pw || el.height !== ph) Object.assign(el, { width: pw, height: ph });
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const box = { x: side - border, y: top - border, w: w - side * 2 + border * 2, h: h - top - base + border * 2, r: radius };
      const from = moving ? -el.getBoundingClientRect().top : 0;
      const view = moving ? { from, to: from + window.innerHeight } : undefined;
      drawFlames(ctx, box, { top, side, base, grow: 1 - (1 - age / GROW_S) ** 3, view }, time);
    };
    const tick = (now) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 2) return;
      const step = Math.min(0.06, (now - last) / 1000);
      time += step;
      age = Math.min(GROW_S, age + step);
      last = now;
      draw(true);
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (seen && full) frame = requestAnimationFrame(tick);
    };
    const sight = new IntersectionObserver(([e]) => ((seen = e.isIntersecting), run()));
    const size = new ResizeObserver(() => (measure(), draw(false)));
    sight.observe(el);
    size.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      sight.disconnect();
      size.disconnect();
    };
  }, [full, ignite, top, side, base]);
  return <canvas ref={ref} aria-hidden="true" className={cn("pointer-events-none absolute max-w-none", className)} style={{ top: -top, left: -side, width: `calc(100% + ${side * 2}px)`, height: `calc(100% + ${top + base}px)` }} />;
}
