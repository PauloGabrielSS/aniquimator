import React, { useId } from "react";

const GLASS = "M15 6v13L5.5 38c-2 4.5.5 8 5 8h19c4.5 0 7-3.5 5-8L25 19V6";
const TOP = 20; // altura do líquido com o frasco cheio
const FLOOR = 44;

/** Frasco com o nível do recurso: o líquido sobe e desce com `part` (0 a 1). Com `on` falso, vazio e tracejado. */
export default function Vial({ part = 1, color, on = true, className }) {
  const clip = useId();
  const level = Math.min(1, Math.max(0, part));
  const y = level ? FLOOR - 4 - level * (FLOOR - 4 - TOP) : 50;
  return (
    <svg viewBox="0 0 40 50" aria-hidden="true" className={className} fill="none" strokeLinecap="round" strokeLinejoin="round">
      <clipPath id={clip}><path d={`${GLASS}Z`} /></clipPath>
      <g clipPath={`url(#${clip})`}>
        <rect width="40" height="50" style={{ fill: on ? `color-mix(in oklab, ${color} 14%, transparent)` : "transparent" }} />
        <g className="aq-vial-liquid" style={{ transform: `translateY(${on ? y : 52}px)` }}>
          <path className="aq-vial-wave" d="M-40 0q10-3.5 20 0t20 0 20 0 20 0 20 0V3H-40z" style={{ fill: `color-mix(in oklab, ${color} 65%, white)` }} />
          <rect y="2.500" width="40" height="50" style={{ fill: color }} />
          <circle cx="16" cy="9" r="1.700" fill="#fff" opacity="0.55" />
          <circle cx="24" cy="13" r="1.200" fill="#fff" opacity="0.55" />
        </g>
      </g>
      <path d={`${GLASS}M12.500 5.500h15`} strokeWidth="2.200" strokeDasharray={on ? undefined : "3 4"} style={{ stroke: on ? `color-mix(in oklab, ${color} 62%, var(--foreground))` : "var(--muted-foreground)" }} />
    </svg>
  );
}
