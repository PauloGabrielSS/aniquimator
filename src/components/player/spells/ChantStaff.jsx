import React from "react";
import { cn } from "@/lib/utils";
import { toneLook } from "../../../libs/magichant";

const TOP = 14; // linha de cima da pauta
const GAP = 8; // entre linhas
const WAVE = { low: 1.2, medium: 2.6, high: 4.4 };

/**
 * Pauta animada do verso: a melodia e o ritmo vêm do tom, a cor vem da escala e o
 * tamanho da onda vem do volume. `playing` acende uma nota por vez.
 * Movimento em styles/tailwind.css (.aq-staff).
 */
export default function ChantStaff({ tone, color, volume = "low", playing, className }) {
  const { notes, beat } = toneLook(tone);
  const amp = WAVE[volume] || WAVE.low;
  // Passa dos dois lados do desenho: numa tela larga a pauta continua até a borda.
  const line = (y) => `M-480 ${y}${Array.from({ length: 50 }, (_, i) => `q15 ${i % 2 ? -amp * 2 : amp * 2} 30 0`).join("")}`;
  const total = beat * notes.length;
  return (
    <svg aria-hidden viewBox="0 0 240 60" preserveAspectRatio="xMidYMid meet" data-playing={playing || undefined} className={cn("aq-staff h-16 w-full rounded-xl border", className)} style={{ "--chant": color, "--total": `${total}s`, "--pace": `${Math.max(1.6, total)}s` }}>
      <g className="aq-staff-lines">{[0, 1, 2, 3, 4].map((i) => <path key={i} d={line(TOP + i * GAP)} />)}</g>
      <path className="aq-staff-clef" d="M17 51c-4 0-5-5-1-5 3 0 3 4 1 4M18 50 13 14C12 7 19 3 20 9 21 17 8 22 8 33c0 8 13 10 15 2 1-7-9-9-11-2" />
      {notes.map((n, i) => {
        const x = 52 + i * 32;
        const y = TOP + 4 * GAP - (n * GAP) / 2;
        const up = n < 4;
        return (
          <g key={`${i}-${n}`} className="aq-staff-note" style={{ "--d": `${(i * beat).toFixed(2)}s`, transformOrigin: `${x}px ${y}px` }}>
            <ellipse cx={x} cy={y} rx="5.4" ry="3.9" transform={`rotate(-20 ${x} ${y})`} />
            <path d={up ? `M${x + 4.8} ${y - 1}v-19${beat < 0.4 ? "q1 6 7 8" : ""}` : `M${x - 4.8} ${y + 1}v19${beat < 0.4 ? "q1-6 7-8" : ""}`} />
          </g>
        );
      })}
    </svg>
  );
}
