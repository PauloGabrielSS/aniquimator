import React from "react";
import { cn } from "@/lib/utils";

/* Mapa de cada constelação do Astrólogo: desenhos próprios, só para reconhecer a figura.
   [pontos (x, y), linhas por índice]; caixa de 100 × 70. */
const MAPS = {
  "Boitata Constellation": [[[7, 52], [19, 38], [32, 48], [45, 32], [58, 44], [71, 26], [84, 31], [92, 19], [97, 10]], [[0, 1, 2, 3, 4, 5, 6, 7, 8]]],
  "Boto Constellation": [[[94, 36], [80, 25], [63, 17], [55, 5], [48, 18], [30, 26], [14, 23], [6, 10], [4, 33], [50, 41], [72, 41], [57, 56]], [[0, 1, 2, 3, 4, 5, 6, 7], [6, 8], [5, 9, 10, 0], [9, 11]]],
  "Golden Dog Constellation": [[[25, 9], [31, 20], [14, 27], [30, 31], [37, 42], [33, 62], [62, 27], [80, 30], [93, 13], [72, 44], [77, 62]], [[0, 1, 2, 3, 4, 5], [1, 6, 7, 8], [4, 9, 7], [9, 10]]],
  "Saci Constellation": [[[68, 6], [50, 13], [42, 21], [57, 22], [50, 31], [50, 47], [50, 64], [60, 64], [32, 41], [23, 30], [67, 42]], [[0, 1, 2, 3, 0], [2, 4, 3], [4, 5, 6, 7], [4, 8, 9], [4, 10]]],
};
const DUST = [[12, 12], [27, 60], [40, 8], [53, 58], [66, 62], [78, 8], [88, 55], [95, 44], [5, 64], [37, 30], [70, 33], [84, 16]];

/** `lit`: a constelação acabou de ser usada; as linhas se desenham e as estrelas piscam. */
export default function StarMap({ skill, color, lit, className }) {
  const map = MAPS[skill];
  if (!map) return null;
  const [points, lines] = map;
  return (
    <svg viewBox="0 0 100 70" aria-hidden="true" className={cn("aq-stars", className)} data-lit={lit ? "" : undefined} style={{ "--star": color }}>
      {DUST.map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="0.5" className="aq-stars-dust" />)}
      {lines.map((l, i) => {
        const d = `M${l.map((p) => points[p].join(" ")).join("L")}`;
        return (
          <g key={i}>
            <path d={d} className="aq-stars-guide" />
            <path d={d} pathLength="1" className="aq-stars-line" style={{ transitionDelay: lit ? `${i * 0.35}s` : "0s" }} />
          </g>
        );
      })}
      {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 === 0 ? 2.1 : 1.5} className="aq-stars-star" style={{ "--i": i }} />)}
    </svg>
  );
}
