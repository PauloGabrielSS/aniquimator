import React from "react";
import { cn } from "@/lib/utils";

// Fundos lisos das classes com magia própria (viewBox 0 0 64 64), pintados na cor do poder.
// `at`: onde fica o centro do ícone, em % da caixa.
const SHAPES = {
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

/** Ícone branco sobre o formato da classe. `color` precisa ser fechada o bastante para o branco aparecer. */
export default function ClassTile({ shape, color = "var(--primary)", icon, className }) {
  const { at, draw } = SHAPES[shape];
  return (
    <span data-shape={shape} aria-hidden="true" className={cn("relative block size-12 shrink-0", className)}>
      <svg viewBox="0 0 64 64" className="absolute left-0 top-0 size-full">{draw(color)}</svg>
      <span className={cn("absolute grid size-[42%] -translate-x-1/2 -translate-y-1/2 place-items-center [&_svg]:size-full", color === "var(--primary)" ? "text-primary-foreground" : "text-white")} style={{ left: `${at[0]}%`, top: `${at[1]}%` }}>
        {icon}
      </span>
    </span>
  );
}
