import React, { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Ícones de PV, PM e PI que mostram quanto resta (desenhos do lucide: heart,
 * droplet e boxes):
 * - PV: coração cheio; em crise (metade ou menos) ele racha, e as metades se
 *   afastam mais com ¼ ou menos. Sem PV, fica partido e apagado.
 * - PM: a gota esvazia conforme o PM cai.
 * - PI: três caixas cheias (as arestas de dentro em claro, para separar as faces); com ⅔ ou menos some a de cima, com ⅓ ou menos sobra uma,
 *   e sem PI só fica o contorno tracejado.
 */
const HEART = "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5";
const DROP = "M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z";
// Rachadura do coração, de cima para baixo.
const CRACK = "12,5.6 10.6,9.4 13.3,12 10.9,15 12.6,17.8 12,22";
// Caixas na ordem em que somem: a de cima, a da direita, a da esquerda.
const BOXES = [
  ["M7.97 4.42A2 2 0 0 0 7 6.13v4.37l5 3 5-3V6.13a2 2 0 0 0-.97-1.71l-3-1.8a2 2 0 0 0-2.06 0l-3 1.8Z", "M12 8 7.26 5.15", "m12 8 4.74-2.85", "M12 13.5V8"],
  ["M12 13.5V19l3.97 2.38a2 2 0 0 0 2.06 0l3-1.8a2 2 0 0 0 .97-1.71v-3.24a2 2 0 0 0-.97-1.71L17 10.5l-5 3Z", "m17 16.5-5-3", "m17 16.5 4.74-2.85", "M17 16.5v5.17"],
  ["M2.97 12.92A2 2 0 0 0 2 14.63v3.24a2 2 0 0 0 .97 1.71l3 1.8a2 2 0 0 0 2.06 0L12 19v-5.5l-5-3-4.03 2.42Z", "m7 16.5-4.74-2.85", "m7 16.5 5-3", "M7 16.5v5.17"],
];
const ease = { transition: "transform .45s ease, opacity .45s ease" };

export const isVital = (kind) => kind === "hp" || kind === "mp" || kind === "ip";

export default function VitalIcon({ kind, value = 0, max = 0, color, className, style, title }) {
  const id = useId().replace(/:/g, "");
  const ratio = max > 0 ? Math.max(0, Math.min(1, value / max)) : 1;
  const empty = max > 0 && value <= 0;
  const svg = {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    className: cn("shrink-0 overflow-visible", className),
    style: { color, ...style },
    role: title ? "img" : undefined,
    "aria-label": title,
    "aria-hidden": title ? undefined : true,
  };

  if (kind === "hp") {
    const cracked = ratio <= 0.5;
    const gap = empty ? 2.2 : ratio <= 0.25 ? 1.3 : cracked ? 0.55 : 0;
    const tilt = empty ? 9 : ratio <= 0.25 ? 4 : 0;
    const half = (side) => (
      <g
        clipPath={`url(#${id}${side})`}
        style={{ ...ease, transformOrigin: "12px 21px", transform: `translateX(${side === "l" ? -gap : gap}px) rotate(${side === "l" ? -tilt : tilt}deg)` }}
      >
        <path d={HEART} style={{ fill: color }} fillOpacity={empty ? 0.25 : 1} />
      </g>
    );
    return (
      <svg {...svg} data-vital="hp" data-cracked={cracked || undefined}>
        <defs>
          <clipPath id={`${id}l`}><polygon points={`-2,-2 12,-2 ${CRACK} 12,26 -2,26`} /></clipPath>
          <clipPath id={`${id}r`}><polygon points={`26,-2 12,-2 ${CRACK} 12,26 26,26`} /></clipPath>
        </defs>
        {cracked ? <>{half("l")}{half("r")}</> : <path d={HEART} style={{ fill: color }} />}
      </svg>
    );
  }

  if (kind === "mp") {
    // A gota vai de y≈2.5 a y=22; o nível acompanha o PM.
    const top = 22 - ratio * 19.5;
    return (
      <svg {...svg} data-vital="mp">
        <defs>
          <clipPath id={`${id}d`}><path d={DROP} /></clipPath>
        </defs>
        <g clipPath={`url(#${id}d)`}>
          <rect x="0" y={top} width="24" height="24" stroke="none" style={{ fill: color, transition: "y .5s ease" }} />
        </g>
        <path d={DROP} strokeOpacity={empty ? 0.45 : 1} />
      </svg>
    );
  }

  // PI
  const shown = empty ? 0 : ratio > 2 / 3 ? 3 : ratio > 1 / 3 ? 2 : 1;
  return (
    <svg {...svg} data-vital="ip" data-boxes={shown}>
      {BOXES.map((paths, i) => {
        const on = i >= 3 - shown;
        return (
          <g
            key={i}
            strokeOpacity={on ? 1 : 0.3}
            strokeDasharray={on ? undefined : "1.5 2"}
            style={{ ...ease, transform: on ? "none" : "translateY(-1.5px)" }}
          >
            {paths.map((d, j) => (j === 0 ? <path key={j} d={d} style={{ fill: on ? color : "none" }} /> : on ? <path key={j} d={d} stroke="#fff" strokeOpacity={0.7} strokeWidth={1.4} /> : null))}
          </g>
        );
      })}
    </svg>
  );
}
