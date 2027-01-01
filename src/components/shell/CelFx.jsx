import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motionPref";
import { useA11y } from "@/lib/a11y";
import { FX_TONES, TILE, celFx } from "../../libs/celFx";

const CALM = { bolt: 2, physical: 2 }; // desenho que fica quando nada se mexe (o primeiro pode estar vazio)
const mix = (color, pct, base) => `color-mix(in oklab, ${color} ${pct}%, ${base})`;
/** Tons cheios a partir da cor do elemento no site. O fogo tem os próprios, que precisam de três. */
const tonesOf = (name, color) => {
  if (!color || name === "fire" || name === "portrait") return FX_TONES[name];
  if (name === "ice") return [mix(color, 62, "white"), mix(color, 80, "black")];
  if (name === "poison") return [color, mix(color, 35, "white")];
  if (FX_TONES[name].length === 1) return [color];
  return [mix(color, 58, "black"), color];
};

// Um efeito contínuo por vez: o último a aparecer se mexe e os outros esperam parados.
const queue = [];
const heard = new Set();
const tell = () => heard.forEach((fn) => fn());
function useTurn(active) {
  const [mine, setMine] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const me = {};
    const check = () => setMine(queue[queue.length - 1] === me);
    queue.push(me);
    heard.add(check);
    tell();
    return () => {
      queue.splice(queue.indexOf(me), 1);
      heard.delete(check);
      setMine(false);
      tell();
    };
  }, [active]);
  return mine;
}

/** Troca os desenhos no ritmo do efeito, direto no SVG (sem passar pelo React a cada quadro). */
function useFrames(ref, name, fx) {
  const calm = useReducedMotion();
  const still = useA11y("still");
  const noflash = useA11y("noflash");
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref]);
  const moves = !calm && !still && !(noflash && name in CALM);
  const turn = useTurn(moves && seen);
  useEffect(() => {
    if (!turn) return undefined;
    const layers = fx.layers.map((_, j) => ref.current.querySelectorAll(`[data-l="${j}"]`));
    let i = 0;
    let timer;
    const draw = () => {
      fx.layers.forEach((l, j) => layers[j].forEach((p) => p.setAttribute("d", l[i])));
      const last = i === fx.exp.length - 1;
      if (last && fx.hold) return;
      timer = setTimeout(draw, (fx.exp[i] * 1000) / 24);
      i = last ? 0 : i + 1;
    };
    draw();
    return () => clearTimeout(timer);
  }, [ref, fx, turn]);
  return fx.hold ? (moves ? 0 : fx.exp.length - 1) : CALM[name] ?? 2;
}

/** As duas pontas do pé, descendo até a borda. */
const cap = (h, w) => `M0.5 42V${42 - h}Q${-h} ${43 - h} ${-h * 2} 42ZM${w - 0.5} 42V${42 - h}Q${w + h} ${43 - h} ${w + h * 2} 42Z`;

/**
 * Efeito chapado que nasce de uma borda reta e sobe (`libs/celFx.js`). `kind` é o tipo de dano, "heal" ou "arcane";
 * `width`, a largura da borda em px. O pé fica na base do desenho, 2 px dentro de onde ele for posto.
 */
export function CelEdge({ kind, color, width, className }) {
  const ref = useRef(null);
  const name = kind === "wind" ? "air" : FX_TONES[kind] && kind !== "portrait" ? kind : "arcane";
  const fx = celFx(name);
  const first = useFrames(ref, name, fx);
  const tones = tonesOf(name, color);
  const n = Math.max(1, Math.round(width / TILE));
  return (
    <svg ref={ref} aria-hidden="true" data-fx={name} width={width} height={42} className={cn("pointer-events-none block overflow-visible", className)}>
      <g transform={`scale(${(width / (n * TILE)).toFixed(4)} 1)`}>
        {fx.layers.map((l, j) => (
          <g key={j} style={{ fill: tones[j] }}>
            {Array.from({ length: n }, (_, i) => <path key={i} data-l={j} d={l[first]} transform={i ? `translate(${i * TILE})` : undefined} />)}
            {fx.caps?.[j] && <path d={cap(fx.caps[j], n * TILE)} />}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Chamas em volta do retrato de 176 px da ficha (`w-44`). Vai antes dele, no mesmo bloco `relative`. */
export function CelPortrait({ className }) {
  const ref = useRef(null);
  const fx = celFx("portrait");
  const first = useFrames(ref, "portrait", fx);
  const [w, h] = fx.size;
  return (
    <svg ref={ref} aria-hidden="true" data-fx="portrait" width={w} height={h} className={cn("pointer-events-none absolute max-w-none overflow-visible", className)} style={{ left: -fx.pad, top: -fx.pad }}>
      {fx.layers.map((l, j) => <path key={j} data-l={j} d={l[first]} style={{ fill: FX_TONES.portrait[j] }} />)}
    </svg>
  );
}
