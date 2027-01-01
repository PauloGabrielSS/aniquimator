import React from "react";
import { SYMBOL_GLYPHS } from "../../../libs/symbolGlyphs";
import { cn } from "@/lib/utils";

const C = 32; // centro do desenho (viewBox 0 0 64 64)
const OUT = 30.5; // aro de fora
const ORBIT = 26; // aro onde ficam os pontos
const TAU = Math.PI * 2;

// Ponto no círculo, a partir do topo em sentido horário (`turn` de 0 a 1).
const at = (r, turn) => [C + r * Math.sin(turn * TAU), C - r * Math.cos(turn * TAU)].map((n) => +n.toFixed(2));
const square = (turn) => `M${[0, 1, 2, 3].map((i) => at(ORBIT, turn + i / 4).join(" ")).join("L")}Z`;
const STAR = square(0) + square(1 / 8);
const TICKS = Array.from({ length: 24 }, (_, i) => `M${at(27.2, i / 24).join(" ")}L${at(29.3, i / 24).join(" ")}`).join("");

/**
 * Símbolo num círculo ritual: o desenho dele no centro, com aros, marcas e pontos em volta.
 * `choice` é o índice da opção escolhida: nos símbolos com opções há um ponto para cada
 * uma (a partir do topo, em sentido horário) e o da escolhida fica aceso. `onPick` torna os
 * pontos clicáveis. Abaixo de 40 px ficam só o aro e o desenho. `draw`: o círculo se
 * desenha e o símbolo acende; `spin`: as marcas giram devagar.
 */
export default function SymbolSigil({ meta, choice = null, onPick, size = 180, className, title, draw = false, spin = false }) {
  const { color } = meta;
  const dark = (pct) => `color-mix(in oklab, ${color} ${pct}%, #0b0f10)`;
  const small = size < 40;
  const options = meta.options || [];
  const dots = small ? [] : options.length ? options : Array(8).fill(null);
  const glyph = small ? 42 : 29.5; // lado do desenho, em unidades do viewBox
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn("overflow-visible", className)} role={onPick ? "group" : "img"} aria-label={title || meta.title}>
      <circle cx={C} cy={C} r={OUT} style={{ fill: dark(small ? 26 : 32) }} />
      {!small && (
        <>
          <g className={cn(spin && "aq-rite-turn", draw && "aq-rite-marks")} fill="none">
            <path d={STAR} style={{ stroke: dark(58) }} strokeWidth={0.7} />
            <path d={TICKS} style={{ stroke: dark(78) }} strokeWidth={0.7} />
          </g>
          <circle cx={C} cy={C} r={ORBIT} fill="none" style={{ stroke: dark(72) }} strokeWidth={0.7} pathLength={1} className={draw ? "aq-rite-ring" : undefined} />
          <circle cx={C} cy={C} r={19.5} style={{ fill: dark(17) }} />
        </>
      )}
      <circle cx={C} cy={C} r={OUT} fill="none" style={{ stroke: color }} strokeWidth={small ? 2.4 : 1.3} pathLength={1} transform={`rotate(-90 ${C} ${C})`} className={draw ? "aq-rite-ring" : undefined} />
      <g className={draw ? "aq-rite-glyph" : undefined}>
        <path data-glyph d={SYMBOL_GLYPHS[meta.glyph]} transform={`translate(${C - glyph / 2} ${C - glyph / 2}) scale(${glyph / 512})`} style={{ fill: `color-mix(in oklab, ${color} 82%, white)` }} />
      </g>
      {dots.map((label, i) => {
        const [x, y] = at(ORBIT, i / dots.length);
        if (!label) return <circle key={i} cx={x} cy={y} r={1.5} style={{ fill: color }} />;
        const on = choice === i;
        return (
          <g key={label} onClick={onPick ? () => onPick(i) : undefined} style={onPick ? { cursor: "pointer" } : undefined}>
            <title>{label}</title>
            {onPick && <circle cx={x} cy={y} r={6} fill="transparent" />}
            <circle cx={x} cy={y} r={on ? 3.2 : 2} style={{ fill: on ? `color-mix(in oklab, ${color} 70%, white)` : dark(30), stroke: color }} strokeWidth={1} />
          </g>
        );
      })}
    </svg>
  );
}
