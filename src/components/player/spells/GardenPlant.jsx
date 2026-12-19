import React, { useRef } from "react";
import { cn } from "@/lib/utils";
import { plantLook } from "../../../libs/plantLook";

/* Planta do jardim do Floralista, desenhada conforme a germinação:
   0 broto, 1 folhas, 2 botão, 3 flor aberta; `leaving` solta as pétalas (4ª seção).
   Cada espécie tem folhas, caule, flor, chão e ar próprios (libs/plantLook.js).
   As peças estão sempre na página e mudam por transição, então avançar ou voltar
   uma seção anima nos dois sentidos. Movimento em styles/tailwind.css (.aq-plant). */

// Pétalas: nascem em 0,0 e apontam para cima (uns 26 de comprimento).
const PETAL = {
  round: "M0 0C-9-6-10-18 0-24 10-18 9-6 0 0Z",
  point: "M0 0C-7-7-6-17 0-27 6-17 7-7 0 0Z",
  thin: "M0 0C-3-8-3-20 0-26 3-20 3-8 0 0Z",
  spoon: "M0 0C-3-6-7-14-5-20-3-25 3-25 5-20 7-14 3-6 0 0Z",
  cup: "M0 0C-11-5-11-18 0-28 11-18 11-5 0 0Z",
  wide: "M0 0C-13-3-17-14-11-22-5-27 5-27 11-22 17-14 13-3 0 0Z",
  fall: "M0 0C-3-7-11-12-11-20-10-28 10-28 11-20 11-12 3-7 0 0Z",
  lily: "M0 0C-5-6-7-15-3-23-2-26 2-29 5-29 3-26 5-20 5-14 5-8 3-4 0 0Z",
  ginkgo: "M0 0C-1-7-6-12-13-17-11-24-5-27-1-25L0-19 1-25C5-27 11-24 13-17 6-12 1-7 0 0Z",
  frill: "M0 0C-8-5-13-14-10-20-8-24-5-21-4-24-2-27 2-27 4-24 5-21 8-24 10-20 13-14 8-5 0 0Z",
  fringe: "M0 0C-4-7-10-13-12-20L-9-21-8-25-5-22-3-27 0-23 3-27 5-22 8-25 9-21 12-20C10-13 4-7 0 0Z",
  jag: "M0 0C-8-4-12-9-12-14L-10-15-11-19-7-19-7-23-3-22 0-26 3-22 7-23 7-19 11-19 10-15 12-14C12-9 8-4 0 0Z",
  seed: "M0 0V-21M0-21L-5-26M0-21L-2.5-28M0-21V-28M0-21L2.5-28M0-21L5-26",
};
// Folhas: nascem em 0,0 e apontam para a direita.
const LEAF = {
  oval: "M0 0C5-9 17-12 27-8 21 2 9 5 0 0Z",
  blade: "M0 0C3-16 10-30 22-42 19-26 13-10 5 1Z",
  needle: "M0 0C8-6 19-11 32-12 22-5 10 1 0 0Z",
  fleshy: "M0 0C4-11 15-17 27-15 29-6 14 5 0 0Z",
  paddle: "M0 0C5-6 9-10 12-14 12-27 22-38 34-42 36-28 27-14 14-11 10-7 5-2 0 0Z",
  fan: "M0 0C6-2 9-6 11-13 17-18 25-14 27-9L21-5 29-3C29 3 24 8 18 8 14 4 8 1 0 0Z",
  lobed: "M0 0C3-5 5-9 10-8 11-14 17-14 18-9 23-12 28-8 25-4 24 1 18 0 16 1 13 5 5 4 0 0Z",
  serrate: "M0 0L4-7 7-7 9-11 13-10 16-13 19-10 24-10 29-6 23-4 21 0 16 0 13 3 8 1 5 2Z",
  tooth: "M0 0L5-7 7-4 12-12 13-7 20-16 21-9 32-15 27-3 21-3 19 2 14-1 10 4 7 0Z",
  hook: "M0 0C4-12 17-18 27-11 33-6 30 4 22 3 26-1 24-6 18-4 13 1 6 3 0 0Z",
  pad: "M0 0C2-5 10-8 20-7 31-6 33 1 24 4 14 7 3 5 0 0L12 0Z",
};
const VEIN = { oval: "M2-1C9-5 17-7 23-7", blade: "M4-2C8-16 13-28 19-37", needle: "M3-1C12-5 20-8 27-10", fleshy: "M3-1C10-6 17-10 23-12", paddle: "M3-3C14-12 24-26 32-38", fan: "M2 0C10-1 15-3 20-5", lobed: "M2-1C9-4 16-5 22-6", serrate: "M2-1C10-4 18-6 25-6", tooth: "M2-1C10-5 18-7 26-9", hook: "M3-2C10-9 18-11 25-8", pad: "M5 0L27-1" };

// Chão: [terra, pedrinhas].
const GROUND = { soil: ["#7a5236", "#a87c5a"], snow: ["#6b5a52", "#e2e8f0"], lava: ["#3b2a28", "#57403b"], sand: ["#d6b074", "#b98f52"], grave: ["#4b4650", "#716a78"], moss: ["#5f5238", "#7fa65a"], dark: ["#463b35", "#6b5b50"], night: ["#3d3a5c", "#6d68a0"], water: ["#2b86c5", "#a5dcf7"], clay: ["#a4553a", "#cf8663"] };

// O que flutua com a flor aberta: [movimento, desenho, cor].
const STAR = "M0-4L1-1 4 0 1 1 0 4-1 1-4 0-1-1Z";
const DOT = "M-1.8 0A1.8 1.8 0 1 1 1.8 0 1.8 1.8 0 1 1-1.8 0Z";
const AIR = {
  pollen: ["up", DOT, "#fde047"],
  snow: ["fall", "M0-3V3M-2.6-1.5L2.6 1.5M-2.6 1.5L2.6-1.5", "#93c5fd", 1],
  ember: ["up", DOT, "#f97316"],
  dust: ["drift", DOT, "#d6a55c"],
  leaf: ["fall", "M0 4C0 1-2-1-5-3-3-6-1-5 0-3 1-5 3-6 5-3 2-1 0 1 0 4Z", "#eab308"],
  petal: ["fall", "M0 3C-4 1-3-3 0-4 3-3 4 1 0 3Z", "var(--glow)"],
  wisp: ["up", "M0 4C-4 2-3-1 0-6 3-1 4 2 0 4Z", "#a78bfa"],
  rune: ["up", "M-2.5-3.5V3.5M-2.5-3.5L2.5 0M2.5-3.5V3.5", "#8f80ea", 1],
  poison: ["up", "M-3 0A3 3 0 1 1 3 0 3 3 0 1 1-3 0Z", "var(--glow)"],
  star: ["twinkle", STAR, "#fcd34d"],
  spark: ["twinkle", STAR, "#7dd3fc"],
  gold: ["twinkle", STAR, "#f59e0b"],
  bubble: ["up", "M-2.6 0A2.6 2.6 0 1 1 2.6 0 2.6 2.6 0 1 1-2.6 0Z", "#38bdf8", 1],
  seed: ["drift", "M0 6V0M0 0L-4-4M0 0V-5M0 0L4-4", "#94a3b8", 1],
  heal: ["up", "M-1-3H1V-1H3V1H1V3H-1V1H-3V-1H-1Z", "#34d399"],
  anger: ["up", "M-4 2C-2-3 0 3 2-1 3-3 4-2 4-1", "#dc2626", 1],
};
const SPOTS = [[24, 22, 0], [40, 8, 1.3], [78, 12, 0.6], [94, 28, 2], [32, 48, 2.6], [88, 50, 1.6]];

// [altura no caule (0 = chão, 1 = ponta), lado, tamanho, a partir da seção]
const LEAVES = [[1, 1, 0.5, 0], [1, -1, 0.5, 0], [0.34, 1, 0.85, 1], [0.5, -1, 0.85, 1], [0.66, 1, 0.75, 2], [0.8, -1, 0.65, 2]];
// Folhas que saem do pé da planta.
const LOW = [[1, 1, 0.5, 0], [1, -1, 0.5, 0], [0.03, 1, 0.95, 1], [0.03, -1, 1.05, 1], [0.05, 1, 0.7, 2], [0.05, -1, 0.75, 2]];
const LOW_LEAF = ["blade", "pad", "paddle", "tooth"];
const BASE = 112;
const at = (x, y, extra = "") => ({ transform: `translate(${x}px, ${y}px) ${extra}` });
/** Posição horizontal do caule numa altura (mesma curva do desenho). */
const stemX = (y) => {
  const k = (BASE - y) / 76;
  return 60 - 12 * k * (1 - k) ** 2 + 12 * k * k * (1 - k);
};

function layerAngles([n, , , , o = {}]) {
  const list = o.angles || Array.from({ length: n }, (_, i) => (o.arc ? -o.arc / 2 + (o.arc / (n - 1)) * i : (360 / n) * i + (o.turn || 0)));
  const half = list.map((a) => (a > 180 ? a - 360 : a));
  return o.arc ? half.sort((a, b) => Math.abs(b) - Math.abs(a)) : half; // de lado, o meio fica na frente
}

function Core({ core: [kind, c, c2] }) {
  if (kind === "none") return null;
  if (kind === "trumpet") return <><path d="M0-10L3-8 7-8 8-4 10 0 8 4 7 8 3 8 0 10-3 8-7 8-8 4-10 0-8-4-7-8-3-8Z" fill={c} stroke={c2} /><circle r="5" fill={c2} /><circle r="1.6" fill="#fef3c7" /></>;
  if (kind === "eye") return <><circle r="9" fill={c} /><circle r="5.5" fill={c2} /><circle r="2" fill={c} /></>;
  if (kind === "star") return <path d="M0-9L2.4-3 8.6-2.8 3.8 1.2 5.3 7.3 0 3.9-5.3 7.3-3.8 1.2-8.6-2.8-2.4-3Z" fill={c} stroke="#d97706" strokeWidth="0.7" />;
  if (kind === "spiral") return <path d="M-6 1C-6-6 5-7 6 0 6 6-3 6-3 1-3-3 3-3 3 0" fill="none" stroke={c} strokeWidth="1.8" strokeLinecap="round" />;
  if (kind === "cone") return <path d="M-4-2C-3-5 3-5 4-2L0 9Z" fill={c} stroke="#a16207" strokeWidth="0.6" />;
  if (kind === "dome") return <><path d="M-12 0C-13-13-6-23 0-25 6-23 13-13 12 0 6 4-6 4-12 0Z" fill={c} stroke={c2} strokeWidth="0.8" /><path d="M-6 1C-7-9-3-18 0-24 3-18 7-9 6 1M0 2V-24" fill="none" stroke={c2} strokeWidth="0.8" opacity="0.6" /></>;
  if (kind === "lip") return <><path d="M0-3C5-4 6 1 4 4 11 6 9 15 0 18-9 15-11 6-4 4-6 1-5-4 0-3Z" fill={c} stroke={c2} strokeWidth="0.8" /><path d="M-4 8V13M0 6V15M4 8V13" stroke={c2} strokeWidth="1.2" strokeLinecap="round" /></>;
  if (kind === "beak") return <path d="M-32-5C-18-7 2-9 10-2 11 4 4 7-4 6-14 4-22 0-32-5Z" fill={c} stroke={c2} strokeWidth="1" />;
  if (kind === "stamens") {
    const r = c2 === "long" ? 14 : 8;
    return Array.from({ length: 6 }, (_, i) => {
      const a = ((i * 60 + 30) * Math.PI) / 180;
      return <g key={i}><path d={`M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`} stroke={c} strokeWidth="0.9" /><circle cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="1.7" fill={c} /></g>;
    });
  }
  return <circle r="6" fill={c} />;
}

/** Flor (ou botão, na seção 2). Nasce em 0,0. */
function Flower({ look, s }) {
  const spread = s === 3 ? 1 : 0.16; // no botão as pétalas ficam fechadas
  return (
    <g className="aq-plant-part" style={{ transform: `scale(${s < 2 ? 0 : s === 2 ? 0.45 : 1})` }}>
      {look.petals.map((layer, l) => {
        const [, shape, color, size = 1, o = {}] = layer;
        return (
          <g key={l} style={{ "--petal": (s < 3 && look.bud) || color }}>
            {layerAngles(layer).map((a, i) => (
              <g key={i} className={cn("aq-plant-petal", shape === "seed" && "aq-plant-seedhead")} style={{ transform: `rotate(${a * spread}deg) scale(${size})`, "--i": i }}>
                <path d={PETAL[shape]} />
                {o.mark && <path d="M0-5V-19M-3-9L-4-16M3-9L4-16" className="aq-plant-mark" style={{ stroke: o.mark }} />}
              </g>
            ))}
          </g>
        );
      })}
      <g className="aq-plant-part" style={{ transform: `scale(${s === 3 ? 1 : 0})` }}><Core core={look.core} /></g>
      <path d="M-7-2C-5 6 5 6 7-2 4-8-4-8-7-2Z" className="aq-plant-cup" style={{ opacity: s === 2 ? 1 : 0 }} />
    </g>
  );
}

function Ground({ kind }) {
  const [fill, pebble] = GROUND[kind];
  return (
    <g>
      {kind === "grave" && <><path d="M86 112V92C86 82 104 82 104 92V112Z" fill="#8b8794" stroke="#5f5a68" /><path d="M95 89V101M91 93H99" stroke="#5f5a68" strokeWidth="1.6" strokeLinecap="round" /></>}
      <path d="M18 116C26 106 44 108 60 107 78 106 94 107 102 116 92 124 28 124 18 116Z" fill={fill} />
      {kind === "snow" && <path d="M17 115C24 104 44 107 60 105 78 104 95 105 103 115 95 119 88 113 80 117 70 120 62 113 52 117 40 121 30 113 17 115Z" fill="#f1f5f9" stroke="#bfdbfe" strokeWidth="0.8" />}
      {kind === "moss" && <path d="M18 116C26 106 44 108 60 107 78 106 94 107 102 116 88 112 78 114 60 112 44 114 30 112 18 116Z" fill="#6f9a4c" />}
      {kind === "lava" && <path d="M30 115L40 112 46 117 58 113 66 118 78 112 90 116" className="aq-plant-lava" />}
      {kind === "water" ? <path d="M28 113C34 110 38 116 44 113M72 116C78 113 84 119 92 115M44 120C52 117 60 122 70 119" className="aq-plant-pebble aq-plant-ripple" style={{ stroke: pebble }} />
        : !["snow", "lava"].includes(kind) && <path d="M34 114h5M52 117h7M74 113h6M86 117h4" className="aq-plant-pebble" style={{ stroke: pebble }} />}
    </g>
  );
}

export default function GardenPlant({ seed, stage = 0, leaving, className }) {
  const s = Math.max(0, Math.min(3, stage));
  const species = seed ? `${seed.name}|${seed.customName || ""}` : "";
  const first = useRef(species); // plantar ou enxertar com a tela aberta faz a planta brotar
  const look = plantLook(seed);
  const tip = seed ? look.tops[s] : BASE;
  const [leafShape, leafColor] = look.leaf;
  const [stemColor, stemWidth] = look.stem;
  const low = look.low || LOW_LEAF.includes(leafShape);
  const top = look.tops[3];
  const label = seed ? ["broto", "folhas", "botão", "flor aberta"][s] : "jardim vazio";
  const open = s === 3 && !!seed;
  const [move, shape, airColor, line] = AIR[look.air];
  return (
    <svg viewBox="0 0 120 130" role="img" aria-label={`Planta: ${label}`} data-stage={seed ? s : "empty"} className={cn("aq-plant", leaving && "aq-plant-leaving", className)} style={{ "--glow": look.glow, "--leaf": leafColor, "--stem": stemColor }}>
      {open && look.back === "moon" && <g className="aq-plant-moon"><circle cx="60" cy="27" r="31" /><path d="M36 22a4 4 0 1 0 8 0a4 4 0 1 0-8 0M78 40a5 5 0 1 0 10 0a5 5 0 1 0-10 0M74 9a3 3 0 1 0 6 0a3 3 0 1 0-6 0" fill="#e9d8a0" stroke="none" /></g>}
      {open && <circle cx="60" cy={top} r="34" className="aq-plant-glow" />}
      {look.ground === "water" && seed && <Ground kind="water" />}
      {seed && (
        <g key={species} className={first.current !== species ? "aq-plant-sprout" : undefined}>
          <g className="aq-plant-sway">
            {look.tangle && (
              <g className="aq-plant-part" style={at(60, BASE, `scale(${[0.25, 0.6, 0.85, 1][s]})`)}>
                <path d="M-4 0C-30-14-2-34-28-58M5 0C32-16 0-36 28-56M-10 0C-8-22 26-26 14-62M10 0C10-24-28-24-12-60" fill="none" stroke={look.tangle} strokeWidth="3" strokeLinecap="round" />
                <path d="M-17-13l-7-1 5-4ZM17-14l7-1-5-4ZM-14-38l-6 3 2-7ZM15-36l6 3-2-7ZM-25-50l-7 0 5-5ZM25-48l7 0-5-5ZM8-28l6 3 0-7ZM-9-27l-6 3 0-7Z" fill={look.thorns} />
              </g>
            )}
            {look.horns && (
              <g className="aq-plant-part" style={at(60, tip + 22, `scale(${[0, 0.45, 0.8, 1][s]})`)}>
                <path d="M0 4C-18 2-34-8-31-34-25-18-16-8 0-5 16-8 25-18 31-34 34-8 18 2 0 4Z" fill={look.horns} />
              </g>
            )}
            <path d={`M60 ${BASE}C56 ${BASE - 22} 64 ${BASE - 48} 60 36${top < 36 ? `L60 ${top}` : ""}`} pathLength="1" className="aq-plant-stem" style={{ strokeWidth: stemWidth, strokeDashoffset: Math.max(0, 1 - (BASE - tip) / (BASE - Math.min(36, top))) }} />
            {look.thorns && [0.18, 0.32, 0.46, 0.6, 0.74].map((h, i) => {
              const y = BASE - (BASE - top) * h;
              const side = i % 2 ? -1 : 1;
              return <path key={h} d={`M${side * (stemWidth / 2 - 0.6)}-2.6L${side * (stemWidth / 2 + 5)}-2 ${side * (stemWidth / 2 - 0.6)} 2.2Z`} fill={look.thorns} className="aq-plant-part" style={at(stemX(y), y, `scale(${y > tip + 4 ? 1 : 0})`)} />;
            })}
            {(low ? LOW : LEAVES).map(([h, side, size, from], i) => {
              const on = s >= from && !(from === 0 && s > 0);
              const tiny = from === 0 && ["blade", "paddle"].includes(leafShape); // broto de folha comprida é curto
              const k = on ? size * (tiny ? 0.6 : 1) : 0;
              const y = leafShape === "pad" && from ? 114 + (i % 3) * 2 : BASE - (BASE - tip) * h;
              return (
                <g key={i} className="aq-plant-part" style={at(leafShape === "pad" && from ? 60 + side * 8 : 60, y, `scale(${k * side}, ${k})`)}>
                  <path d={LEAF[leafShape]} className="aq-plant-leaf" />
                  <path d={VEIN[leafShape]} className="aq-plant-vein" />
                </g>
              );
            })}
            {look.side.map(([x, y, size], i) => (
              <g key={i} className="aq-plant-part" style={at(60, Math.min(tip + y + 12, BASE), `scale(${s < 2 ? 0 : s === 2 ? 0.7 : 1})`)}>
                <path d={`M0 0Q${x * 0.7} 0 ${x}-12`} className="aq-plant-twig" style={{ strokeWidth: Math.max(1.8, stemWidth * 0.55) }} />
                <g transform={`translate(${x} -12) scale(${size})`}><Flower look={look} s={s} /></g>
              </g>
            ))}
            {look.berries?.slice(1).map(([x, y], i) => (
              <g key={i} className="aq-plant-part" style={at(60, tip + y - 8, `scale(${s < 2 ? 0 : s === 2 ? 0.55 : 1})`)}>
                <path d={`M0 0Q${x * 0.8}-1 ${x} 8`} className="aq-plant-twig" style={{ strokeWidth: 1.4 }} />
                <circle cx={x} cy="9" r="4.4" fill={s === 3 ? look.berries[0] : "#86a94f"} className="aq-plant-berry" />
                <circle cx={x - 1.4} cy="7.5" r="1.1" fill="#fff" opacity="0.7" />
              </g>
            ))}
            <g className="aq-plant-part" style={at(60, tip)}><Flower look={look} s={s} /></g>
          </g>
        </g>
      )}
      {!(look.ground === "water" && seed) && <Ground kind={seed ? look.ground : "soil"} />}
      {open && SPOTS.map(([x, y, d]) => (
        <g key={x} transform={`translate(${x} ${move === "up" ? y + 30 : y})`}>
          <path d={shape} className={`aq-plant-air aq-plant-${move}`} style={{ fill: line ? "none" : airColor, stroke: line ? airColor : "none", animationDelay: `-${d}s` }} />
        </g>
      ))}
    </svg>
  );
}
