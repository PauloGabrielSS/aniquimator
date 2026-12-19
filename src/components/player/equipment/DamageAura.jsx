import React from "react";
import { cn } from "@/lib/utils";
import { damageType } from "../../../libs/damageTypes";

/* Efeito discreto do tipo de dano no fundo do card da arma equipada.
   O card precisa de `relative isolate`; o desenho fica atrás do conteúdo.
   Movimento e cores em styles/tailwind.css (.aq-aura). Com animações suaves ou
   desligadas, o desenho fica parado. */

const FLAME = "M20 60C8 60 3 51 4 42 5 33 11 29 12 20 12 13 10 9 8 5 17 9 22 16 22 24 25 21 26 17 25 12 32 19 37 30 36 43 35 53 30 60 20 60Z";
// esquerda (%), largura (px), altura (px), atraso (s); as do segundo grupo só aparecem em cards largos
const FLAMES = [[2, 32, 30, 0], [10, 38, 42, 0.7], [19, 30, 28, 1.3], [27, 40, 48, 0.3], [36, 34, 34, 1], [44, 42, 52, 1.6], [53, 32, 32, 0.5], [60, 40, 46, 1.2], [69, 36, 38, 0.1], [76, 44, 56, 0.9], [85, 34, 36, 1.5], [92, 40, 50, 0.4]];
const WIDE_FLAMES = [[4, 36, 38, 0.9], [7, 30, 26, 1.7], [13, 34, 30, 0.2], [16, 40, 44, 1.1], [22, 38, 40, 0.6], [24.5, 32, 28, 1.9], [30, 34, 32, 1.4], [33, 42, 50, 0.1], [39, 36, 42, 0.8], [41.5, 32, 28, 1.8], [47, 34, 34, 0.4], [50, 42, 48, 1.3], [56, 38, 42, 0.9], [58, 32, 28, 2], [63, 34, 32, 0.6], [66, 42, 50, 1.5], [72, 38, 46, 0.3], [74, 32, 30, 1.1], [79, 34, 34, 1.9], [82, 42, 54, 0.7], [88, 38, 44, 0.2], [90, 32, 30, 1.2], [95, 36, 36, 0.8], [98, 40, 46, 1.6]];
const EMBERS = [[14, 0], [33, 1.4], [51, 2.6], [67, 0.8], [81, 2], [94, 3.2]];
const BUBBLES = [[8, 7, 0], [21, 11, 2.1], [34, 6, 3.6], [47, 13, 1], [58, 8, 4.2], [69, 10, 2.8], [80, 15, 0.5], [90, 7, 3.3], [96, 10, 1.7]];
const MOTES = [[38, 60, 0], [52, 25, 1.2], [63, 70, 2.4], [74, 35, 0.6], [84, 62, 3], [93, 28, 1.8]];
const CRACKS = [
  "M600 52 548 60 520 46 478 62 446 54 402 70 372 58 330 66",
  "M548 60 536 84 548 104 530 132",
  "M520 46 508 22 518 2 500-18",
  "M478 62 462 88 470 112 452 138",
  "M446 54 428 34 434 12 416-8",
  "M402 70 388 94 394 120",
  "M372 58 352 38 356 14",
];
const FROST = "M0 80 62 18M18 62V34M18 62H46M34 46V20M34 46H60M48 32V12M48 32H68M62 18 60 4M62 18 76 20";
const WINDS = [
  ["M-20 34C70 10 140 58 230 34S400 12 500 36 590 30 640 22", 0],
  ["M-20 62C80 84 150 40 250 62S420 86 520 58 600 60 640 66", 1.6],
  ["M-20 92C60 78 150 104 240 88S410 72 500 92 600 88 640 84", 3],
];

const RIBBONS = [
  ["M-40 92C60 10 150 128 260 62S420 4 500 66 600 110 660 40", 11, 0],
  ["M-40 40C70 112 160 2 270 72S430 120 520 44 610 20 660 78", 7, 2.4],
  ["M-40 70C80 40 170 96 280 40S440 60 520 92 610 70 660 18", 3, 4.2],
];

const pos = (left, extra) => ({ left: `${left}%`, ...extra });
const delay = (s) => ({ animationDelay: `-${s}s` });

const DRAW = {
  fire: () => (
    <>
      {[...FLAMES, ...WIDE_FLAMES].map(([x, w, h, d], i) => (
        <svg key={x} viewBox="0 0 40 60" preserveAspectRatio="none" className={cn("aq-aura-flame", i >= FLAMES.length && "aq-aura-wide")} style={pos(x, { width: w, height: h, ...delay(d) })}>
          <path d={FLAME} />
        </svg>
      ))}
      {EMBERS.map(([x, d]) => <i key={x} className="aq-aura-ember" style={pos(x, delay(d))} />)}
    </>
  ),
  earth: () => (
    <svg viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid slice" className="aq-aura-fill aq-aura-cracks">
      {CRACKS.map((d, i) => <path key={d} d={d} pathLength="1" style={{ animationDelay: `${i ? 0.5 + i * 0.12 : 0}s` }} />)}
    </svg>
  ),
  ice: () => (
    <>
      {["br", "tr", "bl"].map((c, i) => (
        <svg key={c} viewBox="0 0 80 80" className={`aq-aura-frost aq-aura-${c}`}>
          <path d={FROST} pathLength="1" style={delay(i * 2)} />
        </svg>
      ))}
      <i className="aq-aura-glint" />
    </>
  ),
  bolt: () => (
    <>
      <svg viewBox="0 0 60 120" preserveAspectRatio="none" className="aq-aura-bolt" style={{ right: "9%" }}><path d="M38 0 22 42 36 46 14 84 28 88 8 120" /></svg>
      <svg viewBox="0 0 60 120" preserveAspectRatio="none" className="aq-aura-bolt" style={{ right: "34%", ...delay(2.2) }}><path d="M20 0 34 34 18 40 42 80 26 86 44 120" /></svg>
      <svg viewBox="0 0 60 120" preserveAspectRatio="none" className="aq-aura-bolt" style={{ right: "60%", ...delay(4.3) }}><path d="M40 0 26 30 40 38 18 74 32 80 20 120" /></svg>
    </>
  ),
  wind: () => (
    <svg viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid slice" className="aq-aura-fill aq-aura-wind">
      {WINDS.map(([d, s]) => <path key={d} d={d} pathLength="1" style={delay(s)} />)}
    </svg>
  ),
  dark: () => [[6, 0], [38, 3], [66, 6]].map(([x, d]) => <i key={x} className="aq-aura-mist" style={pos(x, delay(d))} />),
  light: () => (
    <>
      <i className="aq-aura-rays" />
      {MOTES.map(([x, y, d]) => <i key={x} className="aq-aura-mote" style={pos(x, { top: `${y}%`, ...delay(d) })} />)}
    </>
  ),
  poison: () => (
    <>
      <i className="aq-aura-pool" />
      {BUBBLES.map(([x, s, d]) => <i key={x} className="aq-aura-bubble" style={pos(x, { width: s, height: s, ...delay(d) })} />)}
    </>
  ),
  physical: () => (
    <>
      <i className="aq-aura-slash" style={{ right: "12%" }} />
      <i className="aq-aura-slash" style={{ right: "30%", ...delay(3.4) }} />
    </>
  ),
  // Manancial de água do Invocador.
  water: () => (
    <>
      {[0, 1].map((i) => (
        <svg key={i} viewBox="0 0 800 60" preserveAspectRatio="none" className={`aq-aura-wave aq-aura-wave${i}`}>
          <path d="M0 24C50 4 100 4 150 20S250 40 300 24 350 8 400 24 500 4 550 20 650 40 700 24 750 8 800 24V60H0Z" />
        </svg>
      ))}
      {BUBBLES.slice(0, 5).map(([x, s, d]) => <i key={x} className="aq-aura-bubble" style={pos(x * 1.5, { width: s * 0.7, height: s * 0.7, ...delay(d) })} />)}
    </>
  ),
  // Ondas do verso do Virtuoso: partem do ícone, à esquerda.
  sound: () => (
    <>
      {[0, 1, 2, 3].map((i) => <i key={i} className="aq-aura-echo" style={delay(i)} />)}
      <svg viewBox="0 0 800 60" preserveAspectRatio="none" className="aq-aura-voice"><path d="M0 30Q25 2 50 30T100 30 150 30 200 30 250 30 300 30 350 30 400 30 450 30 500 30 550 30 600 30 650 30 700 30 750 30 800 30" /></svg>
    </>
  ),
  // Células pulsando da Teriomorfose.
  bio: () => [[4, 10, 70, 0], [24, 58, 46, 0.5], [44, 18, 58, 1.1], [63, 55, 78, 0.3], [82, 12, 52, 0.8], [93, 62, 40, 1.4]].map(([x, y, s, d]) => <i key={x} className="aq-aura-cell" style={pos(x, { top: `${y}%`, width: s, height: s, ...delay(d) })} />),
  // Fitas da dança em efeito.
  dance: () => (
    <>
      <svg viewBox="0 0 600 120" preserveAspectRatio="xMaxYMid slice" className="aq-aura-fill aq-aura-ribbons">
        {RIBBONS.map(([d, w, s]) => <path key={d} d={d} pathLength="1" strokeWidth={w} style={delay(s)} />)}
      </svg>
      {MOTES.map(([x, y, d]) => <i key={x} className="aq-aura-mote" style={pos(x, { top: `${y}%`, ...delay(d) })} />)}
    </>
  ),
  // Magia sem elemento: círculo de runas e centelhas (Arcanos de domínios como tempo ou conhecimento).
  arcane: () => (
    <>
      <svg viewBox="0 0 200 200" className="aq-aura-rune">
        <circle cx="100" cy="100" r="94" />
        <circle cx="100" cy="100" r="78" strokeDasharray="3 9" />
        <path d="M100 22 167.5 139H32.5ZM100 178 32.5 61H167.5Z" />
        <circle cx="100" cy="100" r="30" />
      </svg>
      {MOTES.map(([x, y, d]) => <i key={x} className="aq-aura-mote" style={pos(x, { top: `${y}%`, ...delay(d) })} />)}
    </>
  ),
};

/** Fundo animado do tipo de dano (ou "arcane"). Sem tipo conhecido, não desenha nada. `color` troca a cor padrão do tipo. */
export default function DamageAura({ type, color, className }) {
  const dt = damageType(type);
  if (!DRAW[type]) return null;
  return (
    <span aria-hidden="true" data-aura={type} className={cn("aq-aura", className)} style={{ "--aura": color || dt?.color || "var(--primary)" }}>
      {DRAW[type]()}
    </span>
  );
}
