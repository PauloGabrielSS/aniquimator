import React from "react";
import { cn } from "@/lib/utils";

// Fundos lisos das classes com magia própria (viewBox 0 0 64 64), pintados na cor do poder.
// `at`: onde fica o centro do ícone, em % da caixa.
const RIBS = [-38, -19, 0, 19, 38].map((deg) => {
  const a = (deg * Math.PI) / 180;
  const r = deg ? 53 - Math.abs(deg) / 6 : 53;
  return `M32 58L${(32 + r * Math.sin(a)).toFixed(1)} ${(58 - r * Math.cos(a)).toFixed(1)}`;
}).join("");
const polar = (deg, r) => `${(32 + r * Math.sin((deg * Math.PI) / 180)).toFixed(1)} ${(32 - r * Math.cos((deg * Math.PI) / 180)).toFixed(1)}`;
const FLOW = [0, 90, 180, 270].map((a) => `M${polar(a + 11, 28)}A28 28 0 0 1 ${polar(a + 79, 28)}`).join("");
const TIPS = [0, 90, 180, 270].map((a) => `M${polar(a, 32)}L${polar(a + 7, 24.5)}L${polar(a - 7, 24.5)}Z`).join("");
const arcs = (r, half) => [90, 270].map((a) => `M${polar(a - half, r)}A${r} ${r} 0 0 1 ${polar(a + half, r)}`).join("");
const EDGE = [0, 60, 120, 180, 240, 300].map((a) => `M${polar(a - 10, 31)}A31 31 0 0 1 ${polar(a + 10, 31)}L${polar(a + 11, 23.5)}A23.5 23.5 0 0 0 ${polar(a - 11, 23.5)}Z`).join("");
const WAVES = [arcs(24.5, 46), arcs(30, 36)];
const SHAPES = {
  chip: {
    at: [50, 50],
    draw: (color) => (
      <>
        <circle cx="32" cy="32" r="31" style={{ fill: color }} />
        <path d={EDGE} fill="#fff" opacity="0.85" />
        <circle cx="32" cy="32" r="30.4" fill="none" strokeWidth="1.2" style={{ stroke: color }} />
        <circle cx="32" cy="32" r="19.5" fill="none" stroke="#fff" strokeWidth="1.2" strokeDasharray="2 2.4" opacity="0.7" />
      </>
    ),
  },
  waves: {
    at: [50, 50],
    draw: (color, color2) => (
      <>
        <g fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: color2 }}>
          <path d={WAVES[0]} />
          <path d={WAVES[1]} opacity="0.6" />
        </g>
        <circle cx="32" cy="32" r="19" style={{ fill: color }} />
      </>
    ),
  },
  spring: {
    at: [50, 50],
    draw: (color) => (
      <>
        <path d={FLOW} fill="none" strokeWidth="4" strokeLinecap="round" style={{ stroke: color }} />
        <path d={TIPS} style={{ fill: color }} />
        <circle cx="32" cy="32" r="20.5" style={{ fill: color }} />
      </>
    ),
  },
  pot: {
    at: [50, 72],
    draw: (color) => (
      <>
        <path d="M32 24C31 16 32 12 32 9M32 15C24 16 17 12 16 4 25 3 32 7 32 15ZM32 11C33 4 39 0 48 1 48 9 41 13 32 11Z" fill="#5c8f1a" stroke="#5c8f1a" strokeWidth="2" strokeLinejoin="round" />
        <path d="M7 24H57V34H53L48 58C47 61 45 63 42 63H22C19 63 17 61 16 58L11 34H7Z" style={{ fill: color }} />
        <path d="M11 34H53" stroke="#000" strokeWidth="2" opacity="0.25" />
      </>
    ),
  },
  crest: {
    at: [50, 47],
    draw: (color) => (
      <g style={{ fill: color }}>
        <path d="M32 3 49 10V32C49 44 42 52 32 59 22 52 15 44 15 32V10Z" />
        <path d="M12 14 0 12C1 20 5 25 12 27ZM12 30 3 29C5 35 8 38 13 39ZM52 14 64 12C63 20 59 25 52 27ZM52 30 61 29C59 35 56 38 51 39Z" />
      </g>
    ),
  },
  cauldron: {
    at: [50, 66],
    draw: (color, color2) => (
      <>
        <g style={{ fill: color2 }}>
          <circle cx="21" cy="13" r="5" />
          <circle cx="34" cy="8" r="6.5" />
          <circle cx="46" cy="15" r="4" />
        </g>
        <path d="M4 22H60V28H57C61 46 50 58 47 59L50 64H42L40 61H24L22 64H14L17 59C14 58 3 46 7 28H4Z" style={{ fill: color }} />
        <path d="M8 28H56" stroke="#fff" strokeWidth="1.5" opacity="0.4" />
      </>
    ),
  },
  fan: {
    at: [50, 46],
    draw: (color) => (
      <>
        <path d="M32 60L1 26C8 10 19 3 32 3s24 7 31 23Z" style={{ fill: color }} />
        <path d={RIBS} stroke="#000" strokeWidth="1.6" opacity="0.26" />
        <path d="M8 28C14 17 22 12 32 12s18 5 24 16" fill="none" stroke="#fff" strokeWidth="1.6" opacity="0.45" />
        <circle cx="32" cy="58" r="4.5" style={{ fill: color }} />
      </>
    ),
  },
  disc: {
    at: [50, 50],
    draw: (color) => (
      <>
        <circle cx="32" cy="32" r="31" style={{ fill: `color-mix(in oklab, ${color} 50%, black)` }} />
        <g fill="none" stroke="#fff" opacity="0.28">
          <circle cx="32" cy="32" r="27.5" />
          <circle cx="32" cy="32" r="24" />
        </g>
        <circle cx="32" cy="32" r="19" style={{ fill: color }} />
      </>
    ),
  },
};

/** Fecha uma cor clara (amarelo, verde-limão) para o ícone branco aparecer em cima dela. */
export const deepen = (color) => `color-mix(in oklab, ${color} 72%, black)`;

/** Ícone branco (ou uma lista de dois) sobre o formato da classe. `color` precisa ser fechada o bastante para o branco aparecer. */
export default function ClassTile({ shape, color = "var(--primary)", color2 = color, icon, className }) {
  const { at, draw } = SHAPES[shape];
  const pair = Array.isArray(icon) && icon.length > 1;
  return (
    <span data-shape={shape} aria-hidden="true" className={cn("relative block size-12 shrink-0", className)}>
      <svg viewBox="0 0 64 64" className="absolute left-0 top-0 size-full">{draw(color, color2)}</svg>
      <span className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 items-center justify-center", pair ? "h-[32%] w-[68%] gap-[6%] [&_svg]:h-full [&_svg]:w-[47%]" : "size-[42%] [&_svg]:size-full", color === "var(--primary)" ? "text-primary-foreground" : "text-white")} style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
        {icon}
      </span>
    </span>
  );
}
