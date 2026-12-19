import React from "react";
import { cn } from "@/lib/utils";
import { plantLook } from "../../../libs/plantLook";

/* Planta do jardim do Floralista, desenhada conforme a germinação:
   0 broto, 1 folhas, 2 botão, 3 flor aberta; `leaving` solta as pétalas (4ª seção).
   As peças estão sempre na página e mudam por transição, então avançar ou voltar
   uma seção anima nos dois sentidos. Movimento em styles/tailwind.css (.aq-plant). */

const PETAL = {
  round: "M0 0C-9-6-10-18 0-24 10-18 9-6 0 0Z",
  point: "M0 0C-7-7-6-17 0-27 6-17 7-7 0 0Z",
  thin: "M0 0C-3-8-3-20 0-26 3-20 3-8 0 0Z",
  fan: "M0 0C-4-8-12-14-12-21-6-26-3-21 0-24 3-21 6-26 12-21 12-14 4-8 0 0Z",
};
const LEAF = "M0 0C5-9 17-12 27-8 21 2 9 5 0 0Z";
const TOP = [86, 66, 46, 36]; // altura da ponta do caule por seção
// [altura no caule (0 = chão, 1 = ponta), lado, tamanho, a partir da seção]
const LEAVES = [[1, 1, 0.5, 0], [1, -1, 0.5, 0], [0.34, 1, 0.85, 1], [0.5, -1, 0.85, 1], [0.66, 1, 0.75, 2], [0.8, -1, 0.65, 2]];
const BASE = 112;

export default function GardenPlant({ seed, stage = 0, leaving, className }) {
  const s = Math.max(0, Math.min(3, stage));
  const look = plantLook(seed?.name);
  const tip = seed ? TOP[s] : BASE;
  const open = !seed || s < 2 ? 0 : s === 2 ? 0.45 : 1;
  const spread = s === 3 ? 1 : 0.16; // no botão as pétalas ficam fechadas
  const at = (x, y, extra = "") => ({ transform: `translate(${x}px, ${y}px) ${extra}` });
  const label = seed ? ["broto", "folhas", "botão", "flor aberta"][s] : "jardim vazio";
  return (
    <svg viewBox="0 0 120 130" role="img" aria-label={`Planta: ${label}`} data-stage={seed ? s : "empty"} className={cn("aq-plant", leaving && "aq-plant-leaving", className)} style={{ "--petal": look.color, "--core": look.core }}>
      {seed && s === 3 && <circle key="glow" cx="60" cy="36" r="34" className="aq-plant-glow" />}
      <g className="aq-plant-sway">
        <path d={`M60 ${BASE}C56 ${BASE - 22} 64 ${BASE - 48} 60 36`} pathLength="1" className="aq-plant-stem" style={{ strokeDashoffset: seed ? [0.66, 0.4, 0.13, 0][s] : 1 }} />
        {LEAVES.map(([h, side, size, from], i) => {
          const on = seed && s >= from && !(from === 0 && s > 0);
          return (
            <g key={i} className="aq-plant-part" style={at(60, BASE - (BASE - tip) * h, `scale(${on ? size * side : 0}, ${on ? size : 0})`)}>
              <path d={LEAF} className="aq-plant-leaf" />
              <path d="M2-1C9-5 17-7 23-7" className="aq-plant-vein" />
            </g>
          );
        })}
        <g className="aq-plant-part" style={at(60, tip, `scale(${open})`)}>
          {Array.from({ length: look.petals }, (_, i) => {
            const angle = (360 / look.petals) * i;
            const half = angle > 180 ? angle - 360 : angle;
            return (
              <g key={i} className="aq-plant-petal" style={{ transform: `rotate(${half * spread}deg)`, "--fly": `${half}deg`, "--i": i }}>
                <path d={PETAL[look.shape]} />
              </g>
            );
          })}
          <circle r={s === 3 ? 6 : 0} className="aq-plant-core" />
          <path d="M-7-2C-5 6 5 6 7-2 4-8-4-8-7-2Z" className="aq-plant-cup" style={{ opacity: s === 2 ? 1 : 0 }} />
        </g>
      </g>
      <path d="M18 116C26 106 44 108 60 107 78 106 94 107 102 116 92 124 28 124 18 116Z" className="aq-plant-soil" />
      <path d="M34 114h5M52 117h7M74 113h6M86 117h4" className="aq-plant-pebble" />
      {seed && s === 3 && [[38, 0], [52, 1.1], [70, 0.5], [82, 1.7]].map(([x, d]) => <circle key={x} cx={x} cy="60" r="1.8" className="aq-plant-pollen" style={{ animationDelay: `-${d}s` }} />)}
    </svg>
  );
}
