import React, { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AnimatePresence, motion } from "motion/react";
import { useMotionLevel, useReducedMotion } from "@/lib/motionPref";
import { useA11y } from "@/lib/a11y";
import { FX_TONES, TILE, celFx } from "../../libs/celFx";

const FLASHY = ["bolt", "physical", "gun"]; // piscam: param em "Sem flashes"
/** O desenho que fica quando nada se mexe (o primeiro pode estar vazio). */
const restOf = (fx) => fx.rest ?? 2;
const nameOf = (kind) => (kind === "wind" ? "air" : FX_TONES[kind] && !["portrait", "pool"].includes(kind) ? kind : "arcane");
const mix = (color, pct, base) => `color-mix(in oklab, ${color} ${pct}%, ${base})`;
const AIR = "var(--aq-air, #f6f4ee)"; // risco de ar: claro no escuro, cinza no claro
/** Tons cheios a partir da cor do elemento no site. O fogo tem os próprios, que precisam de três. */
const tonesOf = (name, color) => {
  if (!color || name === "fire" || name === "portrait") return FX_TONES[name];
  if (name === "dark") return [color, color, "#060205"]; // fitas, anel e disco
  if (name === "light") return [mix(color, 50, "#8a4f00"), mix(color, 72, "#b87400"), mix(color, 40, "#ffe17a"), mix(color, 30, "white")]; // avesso e frente da fita
  if (name === "air") return [mix(color, 62, "#22300c"), color, mix(color, 40, "#fdffb4")]; // avesso, corpo e luz
  if (name === "heal") return [mix(color, 50, "#04251b"), color, mix(color, 32, "white"), mix(color, 66, "white")]; // caule, folha, pétala e a sombra dela
  if (name === "arcane") return [mix(color, 52, "#140f2a"), color, mix(color, 32, "white")]; // fundo, corpo e luz
  if (name === "physical") return [mix(color, 30, "#23282e"), color, "#f0a93c", "var(--aq-spark, #f6f4ee)"]; // sombra, aço, brasa e faísca
  const shade = mix(color, 30, "#23282e");
  if (name === "ranged") return [shade, color, shade, color, "#f0a93c", "#f6f4ee", color, AIR];
  if (name === "blunt" || name === "chain") return [mix(color, 62, "#7d6a55"), shade, color, "#f6f4ee"];
  if (name === "gun") return ["var(--aq-smoke, #6f7379)", color, shade, color, "#f28a2e", "#ffd98a"];
  if (name === "fist") return [shade, color, "#f6f4ee", AIR];
  if (name === "ice") return [mix(color, 24, "var(--card)"), mix(color, 42, "white"), "#f4fcff"]; // névoa, estilhaços, brilhos
  if (name === "earth") return [mix(color, 30, "var(--border)"), mix(color, 26, "color-mix(in oklab, var(--border) 45%, #cdbfae)")]; // poeira
  if (name === "bolt") return [color, mix(color, 38, "white")]; // ele é a luz: miolo claro
  if (name === "poison") return [color, mix(color, 35, "white")];
  if (FX_TONES[name].length === 1) return [color];
  return [mix(color, 58, "black"), color];
};

/**
 * Um desenho que recebe luz do alto à esquerda: fio de cor na borda, corpo escuro e a sombra do outro lado. É o mesmo
 * desenho três vezes, deslocado para longe da luz e recortado nele mesmo. `tone` ajusta cada cor (fundos fracos).
 */
function Lit({ d, color, transform, tone = (c) => c }) {
  const id = useId();
  const path = (extra) => <path data-l={0} d={d} {...extra} />;
  return (
    <g transform={transform}>
      <clipPath id={`${id}a`}>{path()}</clipPath>
      <clipPath id={`${id}b`}>{path({ transform: "translate(1.7 1.9)" })}</clipPath>
      {path({ style: { fill: tone(color) } })}
      <g clipPath={`url(#${id}a)`}>
        {path({ transform: "translate(1.7 1.9)", style: { fill: tone(body(color)) } })}
        <g clipPath={`url(#${id}b)`}>{path({ transform: "translate(6 6.5)", style: { fill: tone(mix(color, 18, "#0b0409")) } })}</g>
      </g>
    </g>
  );
}
const body = (color) => mix(color, 44, "#14060f");

// Um efeito contínuo por vez: o último a aparecer se mexe e os outros esperam parados (o fogo e a luz dele andam juntos).
const queue = [];
const heard = new Set();
const tell = () => heard.forEach((fn) => fn());
function useTurn(active, name) {
  const [mine, setMine] = useState(false);
  useEffect(() => {
    if (!active) return undefined;
    const me = { name };
    const check = () => setMine(queue[queue.length - 1]?.name === name);
    queue.push(me);
    heard.add(check);
    tell();
    return () => {
      queue.splice(queue.indexOf(me), 1);
      heard.delete(check);
      setMine(false);
      tell();
    };
  }, [active, name]);
  return mine;
}

/** Mostra o desenho `i` (com o adiantamento de cada ladrilho) e a posição das peças. */
function painter(svg, fx) {
  const layers = fx.layers.map((_, j) => svg.querySelectorAll(`[data-l="${j}"]`));
  const parts = [...svg.querySelectorAll("[data-p]")];
  return (i) => {
    fx.layers.forEach((l, j) => layers[j].forEach((p) => p.setAttribute("d", l[(i + Number(p.dataset.o || 0)) % l.length])));
    parts.forEach((p) => p.setAttribute("transform", fx.parts[p.dataset.p].at[i] || GONE));
  };
}
const GONE = "scale(0)";

const PART_COLOR = { earth: "#cc8d2e", ice: "#5bc0eb" };
/** Tons das peças. Pedra: corpo, luz, sombra e rachadura. Cristal: corpo, fundo visto através, face clara e aresta. */
const PART_TONES = {
  stone: (c) => [mix(c, 46, "#4a3527"), mix(c, 70, "#ffeecb"), mix(c, 20, "#1d1411"), "#120c0a"],
  ice: (c) => [mix(c, 78, "#22668f"), mix(c, 46, "#123f63"), mix(c, 42, "white"), "#f4fcff"],
  flash: () => ["#f4fcff"],
};
/** As peças inteiras (pedras, cristais), da que fica atrás para a da frente. */
function Parts({ fx, color, first, tone = (c) => c }) {
  return fx.parts.map(({ kind = "stone", shape, at, still }, n) => (
    <g key={n} data-p={at ? n : undefined} transform={still || at[first] || GONE}>
      {shape.map((d, j) => d && <path key={j} d={d} style={{ fill: tone(PART_TONES[kind](color)[j]) }} />)}
    </g>
  ));
}

/** Troca os desenhos no ritmo do efeito, direto no SVG (sem passar pelo React a cada quadro). */
function useFrames(ref, name, fx, from = 0) {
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
  const moves = !calm && !still && !(noflash && FLASHY.includes(name));
  const turn = useTurn(moves && seen, name === "pool" ? "fire" : name);
  useEffect(() => {
    if (!turn) return undefined;
    const paint = painter(ref.current, fx);
    let i = from;
    let timer;
    const draw = () => {
      paint(i);
      timer = setTimeout(draw, (fx.exp[i] * 1000) / 24);
      i = (i + 1) % fx.exp.length;
    };
    draw();
    return () => clearTimeout(timer);
  }, [ref, fx, turn, from]);
  return restOf(fx);
}

const R = 24; // canto da ilha (rounded-3xl)
const STEP = TILE - 0.6; // os ladrilhos se cobrem um pouco, para não abrir um fio na emenda
/** As duas pontas do pé na ilha: acompanham a curva do canto e afinam até sumir. */
function hug(h, w) {
  const cy = 40 + R, out = [], back = [];
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * 1.26, r = R + (h - 2) * (1 - i / 10) ** 1.15;
    out.push([-r * Math.sin(a), cy - r * Math.cos(a)]);
    back.unshift([(2 - R) * Math.sin(a), cy - (R - 2) * Math.cos(a)]);
  }
  const side = (flip) => `M${[[0.5, out[0][1]], ...out, ...back, [0.5, 42]].map(([x, y]) => `${(flip ? w - x : x).toFixed(1)} ${y.toFixed(1)}`).join("L")}Z`;
  return side(false) + side(true);
}
/** A ponta do pé numa borda reta: desce até ela. */
const slope = (h) => `M0.5 42V${42 - h}Q${-h} ${43 - h} ${-h * 2} 42Z`;

/**
 * Efeito chapado que nasce da borda de cima da ilha e sobe (`libs/celFx.js`). `kind` é o tipo de dano, "heal" ou "arcane";
 * `width`, a parte reta da borda em px; o pé desce pelos dois cantos.
 */
export function CelEdge({ kind, color, width, from, className }) {
  const id = useId();
  const ref = useRef(null);
  const name = nameOf(kind);
  const fx = celFx(name);
  const first = useFrames(ref, name, fx, from);
  const tones = tonesOf(name, color);
  const n = fx.wide ? 1 : Math.max(1, Math.round(width / TILE));
  const ahead = (i) => (i % 2) * (fx.half || 0);
  const layer = (l, j) => (
    <g key={j} style={{ fill: tones[j] }}>
      <g transform={`scale(${(width / (fx.wide || n * STEP)).toFixed(4)} 1)`}>
        {Array.from({ length: n }, (_, i) => <path key={i} data-l={j} data-o={ahead(i)} d={l[(first + ahead(i)) % l.length]} transform={i ? `translate(${i * STEP})` : undefined} />)}
      </g>
      {fx.caps?.[j] && <path d={hug(fx.caps[j], width)} />}
    </g>
  );
  return (
    <svg ref={ref} aria-hidden="true" data-fx={name} width={width} height={42} className={cn("pointer-events-none block overflow-visible", className)}>
      {fx.lit && <Lit d={fx.layers[0][first]} color={tones[0]} transform={`scale(${(width / fx.wide).toFixed(4)} 1)`} />}
      {fx.layers.slice(0, fx.under || 0).map(layer)}
      {fx.parts && (
        <g clipPath={`url(#${id})`}>
          <clipPath id={id}><rect x={-30} y={-90} width={width + 60} height={132} /></clipPath>
          <g transform={`scale(${(width / fx.wide).toFixed(4)} 1)`}><Parts fx={fx} color={color || PART_COLOR[name]} first={first} /></g>
        </g>
      )}
      {fx.layers.map((l, j) => j >= (fx.under || 0) && !(fx.lit && !j) && layer(l, j))}
    </svg>
  );
}

const lasts = (fx, seq) => seq.reduce((n, i) => n + fx.exp[i], 0) / 24;
/** Quanto tempo (ms) o efeito fica numa linha: voltas inteiras dos curtos; dos longos, só o gesto principal (`seq`) ou um trecho. */
function playTime(fx) {
  const turn = lasts(fx, fx.exp.map((_, i) => i));
  if (turn <= 3.2) return turn * Math.max(1, Math.round(2 / turn)) * 1000;
  return (fx.seq ? lasts(fx, fx.seq) : 2.6) * 1000;
}

/**
 * O elemento passa uma vez atrás de uma linha de lista e some. Mude a `key` para repetir.
 * A linha precisa de `relative isolate`; `width` é a largura dela em px.
 */
export function CelRow({ kind, color, width }) {
  const level = useMotionLevel();
  const [on, setOn] = useState(true);
  const fx = celFx(nameOf(kind));
  const time = playTime(fx);
  useEffect(() => {
    const id = setTimeout(() => setOn(false), time);
    return () => clearTimeout(id);
  }, [time]);
  if (level === "off") return null;
  return (
    <AnimatePresence>
      {on && (
        <motion.span aria-hidden="true" data-cel-row className="pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.35 } }} transition={{ duration: 0.12 }}>
          <CelEdge kind={kind} color={color} width={width} from={fx.seq?.[0]} className="absolute -bottom-0.5 left-0 max-w-none opacity-35 dark:opacity-50" />
        </motion.span>
      )}
    </AnimatePresence>
  );
}

/** A luz do fogo caindo dentro da ilha, colada na borda de cima. Vai atrás do conteúdo. */
export function CelPool({ width, className }) {
  const ref = useRef(null);
  const fx = celFx("pool");
  const first = useFrames(ref, "pool", fx);
  return (
    <svg ref={ref} aria-hidden="true" data-fx="pool" width={width} height={26} className={cn("pointer-events-none absolute", className)}>
      <path data-l={0} d={fx.layers[0][first]} transform={`scale(${(width / fx.wide).toFixed(4)} 1)`} style={{ fill: mix(FX_TONES.pool[0], 20, "var(--card)") }} />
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

/**
 * Fundo fraco de um card: o elemento no canto de baixo à direita, parado. Mexe uma vez quando `beat` muda (ao rolar).
 * O card precisa de `relative isolate`.
 */
export function CelCorner({ kind, color, beat, className }) {
  const ref = useRef(null);
  const calm = useReducedMotion();
  const still = useA11y("still");
  const noflash = useA11y("noflash");
  const name = nameOf(kind);
  const fx = celFx(name);
  const rest = restOf(fx);
  const plain = fx.wide; // os outros ficam melhores espelhados, com o maior perto do meio
  const tones = tonesOf(name, color);
  const layer = (l, j) => (
    <g key={j} style={{ fill: mix(tones[j], plain ? 24 : 20, "var(--card)") }}>
      <path data-l={j} d={l[rest]} />
      {fx.caps?.[j] && <path d={slope(fx.caps[j])} transform={fx.wide ? undefined : `translate(${TILE}) scale(-1 1)`} />}
    </g>
  );
  const blocked = calm || still || (noflash && FLASHY.includes(name));
  useEffect(() => {
    if (!beat || blocked) return undefined;
    const put = painter(ref.current, fx);
    // Começa e termina no desenho de descanso, para não saltar.
    const seq = fx.seq || fx.exp.map((_, i) => (rest + i) % fx.exp.length);
    let c = 0;
    let timer;
    const draw = () => {
      if (c >= seq.length) return put(rest);
      const i = seq[c++];
      put(i);
      timer = setTimeout(draw, (fx.exp[i] * 1000) / 24);
    };
    draw();
    return () => (clearTimeout(timer), put(rest));
  }, [beat, blocked, fx, rest]);
  return (
    <span aria-hidden="true" data-fx={name} className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden rounded-[inherit]", className)}>
      <svg ref={ref} width={TILE} height={42} className="absolute -bottom-1 max-w-none origin-bottom-left overflow-visible" style={{ left: `calc(max(50%, 100% - 185px) - ${fx.shift || 0}px)`, transform: `scale(${fx.corner || 1.55})` }}>
        <g transform={plain ? undefined : `translate(${TILE}) scale(-1 1)`}>
          {fx.layers.slice(0, fx.under || 0).map(layer)}
          {fx.parts && <Parts fx={fx} color={color || PART_COLOR[name]} first={rest} tone={(c) => mix(c, 22, "var(--card)")} />}
          {fx.lit && <Lit d={fx.layers[0][rest]} color={color || FX_TONES[name][0]} tone={(c) => mix(c, 24, "var(--card)")} />}
          {fx.layers.map((l, j) => j >= (fx.under || 0) && !(fx.lit && !j) && layer(l, j))}
        </g>
      </svg>
    </span>
  );
}
