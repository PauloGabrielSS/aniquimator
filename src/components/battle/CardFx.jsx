import React from "react";
import { cn } from "@/lib/utils";

/* Efeitos sobre os cards do combate (mestre e jogadores). O card precisa de
   `relative` e cantos arredondados. Movimento em styles/tailwind.css. */

/** Luz que percorre a borda de quem está com a vez. */
export function TurnGlow() {
  return <span aria-hidden="true" className="aq-turn-glow" />;
}

/**
 * Destaque de quem está com a vez, conforme Configurações do painel → Extras → Efeito de turno atual.
 * glow: luz percorrendo a borda · pulse: borda pulsando · bar: faixa na lateral · tint: fundo colorido ·
 * border: só a borda (ela vem do próprio cartão) · none: nada.
 */
export function TurnFx({ mode = "glow" }) {
  if (mode === "glow") return <TurnGlow />;
  if (mode === "pulse") return <span aria-hidden="true" className="pointer-events-none absolute -inset-px rounded-[inherit] ring-2 ring-emerald-500/70 motion-safe:animate-pulse" />;
  if (mode === "bar") return <span aria-hidden="true" className="pointer-events-none absolute inset-y-2 left-0 w-1 rounded-r-full bg-emerald-500" />;
  if (mode === "tint") return <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-emerald-500/12" />;
  return null;
}

const CRACKS = [
  "M70 74 112 62 138 78 190 58 222 72 286 48 330 60 398 34 452 46 520 14 620 22",
  "M70 74 96 100 88 128 112 170",
  "M70 74 52 44 64 22 46-10",
  "M70 74 34 88 18 82-10 100",
  "M190 58 206 30 198 10 214-10",
  "M286 48 304 86 292 112 318 170",
  "M222 72 236 108 226 132 240 170",
  "M398 34 414 70 448 88 462 126 500 170",
  "M452 46 486 66 540 70 620 98",
];
// posição (%) e tamanho (px) dos cacos, atraso (s)
const SHARDS = [[9, 40, 12, 0], [18, 62, 9, 0.08], [31, 30, 11, 0.14], [46, 52, 8, 0.05], [60, 28, 12, 0.2], [74, 48, 9, 0.12], [88, 24, 10, 0.24]];

/** Rachaduras do adversário derrotado; com `live`, abrem na hora e soltam cacos. */
export function DefeatCracks({ live }) {
  return (
    <span aria-hidden="true" className={cn("aq-cracked", live && "aq-cracked-live")}>
      <svg viewBox="0 0 600 160" preserveAspectRatio="xMinYMid slice">
        {CRACKS.map((d, i) => (
          <g key={d} style={{ "--i": i }}>
            <path d={d} pathLength="1" className="aq-crack-light" />
            <path d={d} pathLength="1" className="aq-crack-dark" />
          </g>
        ))}
      </svg>
      {live && SHARDS.map(([x, y, s, d], i) => <i key={x} className="aq-shard" style={{ left: `${x}%`, top: `${y}%`, width: s, height: s, animationDelay: `${0.25 + d}s`, "--spin": `${i % 2 ? -150 : 130}deg`, "--dx": `${(i - 3) * 5}px` }} />)}
    </span>
  );
}
