import React, { useId } from "react";
import { cn } from "@/lib/utils";

const C = 32; // centro do desenho (viewBox 0 0 64 64)
const EDGE = 28.6; // raio dos pontos de escolha, sobre o círculo de tinta

// Círculo feito numa pincelada só: começa fino no alto, engrossa e volta.
const BRUSH = "M45 9C33 1 14 6 7 21c-7 16 3 34 19 38 17 4 33-8 34-25 0-8-3-15-8-20 3 6 5 12 4 19-2 14-15 23-28 20C15 50 7 37 12 24 17 11 31 5 45 9Z";

/**
 * Símbolo pintado a pincel: o traço dele dentro de um círculo de tinta. `choice` é o
 * índice da opção escolhida (o ponto correspondente na borda fica cheio, a partir do
 * topo em sentido horário); os pontos só aparecem nos tamanhos grandes, porque nos
 * pequenos o nome da escolha já vem escrito ao lado. `onPick` torna os pontos
 * clicáveis. `draw`: a pincelada se desenha ao aparecer.
 */
export default function SymbolSigil({ meta, choice = null, onPick, size = 180, className, title, draw = false }) {
  const mask = useId();
  const color = meta.color;
  const ink = `color-mix(in oklab, ${color} 62%, black)`;
  const R = size < 40 ? 17.5 : 15.5; // raio do traço: maior nos tamanhos pequenos
  const lines = (meta.glyph || []).map((line) => line.map(([x, y]) => `${C + x * R},${C + y * R}`).join(" "));
  // Símbolos de muitos traços usam um pincel mais fino, para não virar um borrão.
  const thin = lines.length > 9;
  const options = onPick || size >= 90 ? meta.options || [] : [];
  const stroke = (paint, width) => (
    <g fill="none" style={{ stroke: paint }} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {lines.map((points, i) => <polyline key={i} points={points} pathLength={1} style={draw ? { "--i": i } : undefined} className={draw ? "aq-ink-line" : undefined} />)}
    </g>
  );
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={cn("overflow-visible", className)} role={onPick ? "group" : "img"} aria-label={title || meta.title}>
      {draw && (
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="64" height="64">
          <circle cx={C} cy={C} r="26" fill="none" stroke="#fff" strokeWidth="16" pathLength={1} transform="rotate(-62 32 32) matrix(1 0 0 -1 0 64)" className="aq-ink-ring" />
        </mask>
      )}
      <path d={BRUSH} style={{ fill: ink }} mask={draw ? `url(#${mask})` : undefined} />
      {stroke(ink, thin ? 4.6 : 6)}
      {stroke(color, thin ? 1.9 : 2.4)}
      {options.map((label, i) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / options.length;
        const x = C + EDGE * Math.cos(a);
        const y = C + EDGE * Math.sin(a);
        const on = choice === i;
        return (
          <g key={label} onClick={onPick ? () => onPick(i) : undefined} style={onPick ? { cursor: "pointer" } : undefined}>
            <title>{label}</title>
            {onPick && <circle cx={x} cy={y} r={6} fill="transparent" />}
            <circle cx={x} cy={y} r={on ? 3.2 : 2.3} style={{ fill: on ? color : "var(--card)", stroke: ink }} strokeWidth={1.1} />
          </g>
        );
      })}
    </svg>
  );
}
