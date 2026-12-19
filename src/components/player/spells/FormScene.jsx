import React, { useId } from "react";
import { cn } from "@/lib/utils";

/* Parte do corpo que cada terioforma ativa transforma, saindo da borda do card
   (sem moldura nem fundo). As criadas pela pessoa usam a hélice de DNA.
   Movimento em styles/tailwind.css (.aq-th-*); --d é o atraso de cada peça.
   Área de desenho: 120 × 72. O lado direito e o de cima encostam na borda do card. */

const INK = "#14300a";
const FUR_INK = "#3b1d04";
const LIGHT = "#d9f99d";
const d = (s, extra) => ({ "--d": `${s}s`, ...extra });
/** Peça que gira em torno de um ponto (x, y) do desenho. */
const at = (x, y, s = 0, extra) => d(s, { transformBox: "view-box", transformOrigin: `${x}px ${y}px`, ...extra });

/** Corpo mole feito de anéis: cada um se mexe um pouco depois do anterior. pts: [x, y, raio]. */
function Chain({ from, to, bend = 0, r0, r1, n = 14, amp = 5, delay = 0, pace = 2.4, skin, tint, ink = INK, dots, dotSide = 0.45 }) {
  const rings = Array.from({ length: n }, (_, i) => {
    const k = i / (n - 1);
    const mid = 4 * k * (1 - k) * bend;
    return { k, x: from[0] + (to[0] - from[0]) * k, y: from[1] + (to[1] - from[1]) * k + mid, r: r0 + (r1 - r0) * k };
  });
  const move = (k) => ({ "--a": `${(amp * k).toFixed(1)}px`, "--d": `${(delay - k * pace * 0.55).toFixed(2)}s`, "--pace": `${pace}s` });
  return (
    <>
      {rings.map((p, i) => <circle key={`o${i}`} className="aq-th-seg" style={move(p.k)} cx={p.x} cy={p.y} r={p.r + 1.1} fill={ink} opacity=".75" />)}
      {rings.map((p, i) => <circle key={`s${i}`} className="aq-th-seg" style={move(p.k)} cx={p.x} cy={p.y} r={p.r} fill={tint ? tint(i, p.k) : skin} />)}
      {dots && rings.map((p, i) => i % 2 === 0 && <circle key={`d${i}`} className="aq-th-seg" style={move(p.k)} cx={p.x} cy={p.y + p.r * dotSide} r={Math.max(0.8, p.r * 0.27)} fill={dots} />)}
    </>
  );
}

const PARTS = {
  // Mão de sapo, com membranas entre os dedos.
  amphibia: (skin) => (
    <>
      <path d="M126 24 72 36" stroke={INK} strokeWidth="20" strokeLinecap="round" opacity=".75" /><path d="M126 24 72 36" stroke={skin} strokeWidth="17.6" strokeLinecap="round" />
      <g className="aq-th-spread" style={at(72, 36)}>
        <path d="M34 8Q34 20 22 28 30 36 25 50 38 50 46 64L74 42 70 28Z" fill="#a3e635" opacity=".5" />
        {[[34, 8], [21, 28], [24, 50], [46, 65]].map(([x, y]) => <g key={y}><path d={`M${x} ${y}L72 36`} stroke={INK} strokeWidth="8.4" strokeLinecap="round" opacity=".75" /><path d={`M${x} ${y}L72 36`} stroke={skin} strokeWidth="6.2" strokeLinecap="round" /><circle cx={x} cy={y} r="5.6" fill="#84cc16" stroke={INK} strokeWidth="1" /><circle cx={x - 1.4} cy={y - 1.6} r="1.6" fill={LIGHT} /></g>)}
        <circle cx="72" cy="36" r="11" fill={skin} />
      </g>
      <circle cx="84" cy="30" r="2.4" fill={INK} opacity=".35" /><circle cx="96" cy="33" r="3" fill={INK} opacity=".35" /><circle cx="106" cy="25" r="2" fill={INK} opacity=".35" />
      {[[22, 34, 0], [26, 57, 0.8], [47, 66, 1.5]].map(([x, y, s]) => <path key={s} className="aq-th-drip" style={d(s)} d={`M${x} ${y}q-3 4-1.6 6 1.6 1.6 3.2 0 1.4-2-1.6-6Z`} fill="#38bdf8" />)}
    </>
  ),
  // Olho de caçador: a pupila procura e se fecha.
  arpaktida: (skin, id) => (
    <>
      <path d="M111 35L123 36L110 41L121 53L105 48L109 59L99 53L101 67L90 57L85 69L79 60L71 74L68 62L56 72L56 62L53 74L45 60L39 69L34 57L23 67L25 53L15 59L19 48L3 53L14 41L2 43L13 35L-2 26L14 29L7 19L19 22L12 9L25 17L26 5L34 13L37 -2L45 10L53 -1L56 8L69 -4L68 8L71 -1L79 10L87 -2L90 13L98 5L99 17L112 9L105 22L117 19L110 29L126 26Z" fill={skin} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M30 20Q52 2 88 12" stroke={INK} strokeWidth="2" fill="none" strokeLinecap="round" opacity=".4" />
      <clipPath id={`${id}e`}><path d="M16 42Q48 6 106 30 78 66 16 42Z" /></clipPath>
      <g clipPath={`url(#${id}e)`}>
        <path d="M0 0H120V72H0Z" fill="#facc15" /><circle cx="62" cy="36" r="30" fill="#f59e0b" opacity=".55" />
        <g className="aq-th-look"><ellipse className="aq-th-pupil" style={at(62, 36)} cx="62" cy="36" rx="6" ry="19" fill="#0c0a09" /><circle cx="55" cy="27" r="3.4" fill="#fffbeb" /></g>
        <path className="aq-th-lid" d="M0-74H120V4Q60-14 0 12Z" fill={skin} />
      </g>
      <path d="M16 42Q48 6 106 30 78 66 16 42Z" fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </>
  ),
  // Pata de urso dando a patada.
  dynamotheria: (skin) => (
    <>
      {[0, 1, 2, 3].map((i) => <path key={i} pathLength="1" className="aq-th-slash" style={d(i * 0.05)} d={`M${54 - i * 12} ${8 + i * 2}Q${30 - i * 8} 30 ${34 - i * 9} ${64 - i * 4}`} stroke="#bef264" strokeWidth="3" fill="none" strokeLinecap="round" />)}
      <g className="aq-th-swipe" style={at(122, -6)}>
        <path d="M128-10 78 36" stroke={INK} strokeWidth="34" strokeLinecap="round" opacity=".75" /><path d="M128-10 78 36" stroke={skin} strokeWidth="31" strokeLinecap="round" />
        {[[56, 28, 20], [59, 41, 8], [68, 52, -10], [81, 57, -30]].map(([x, y, r]) => (
          <g key={x} transform={`rotate(${r} ${x} ${y})`}><circle cx={x} cy={y} r="8.4" fill={skin} stroke={INK} strokeWidth="1.2" /><path d={`M${x - 4} ${y - 4}Q${x - 18} ${y - 2} ${x - 20} ${y + 10} ${x - 10} ${y + 5} ${x - 3} ${y + 5}Z`} fill="#fefce8" stroke={INK} strokeWidth="1" strokeLinejoin="round" /></g>
        ))}
        <ellipse cx="80" cy="36" rx="13" ry="11" fill={INK} opacity=".3" transform="rotate(-40 80 36)" />
        <path d="M92 8l8 7M100 2l8 8M96 24l8 5" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".5" />
      </g>
    </>
  ),
  // Cauda de enguia elétrica.
  electrophora: (skin) => (
    <>
      <Chain from={[126, 30]} to={[14, 42]} bend={-8} r0={14} r1={2.6} n={18} amp={13} pace={1.8} skin={skin} dots="#67e8f9" dotSide={0} />
      {[["M30 6 22 18h8l-7 12", 0], ["M66 48 58 58h8l-6 11", 0.7], ["M88 1 81 10h7l-6 9", 1.25], ["M44 50 40 57h6l-4 8", 1.6]].map(([p, s]) => <path key={p} className="aq-th-zap" style={d(s)} d={p} stroke="#22d3ee" strokeWidth="2.6" fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
    </>
  ),
  // Boca de lampreia sugando almas.
  neurophagoida: (skin) => (
    <>
      <Chain from={[126, 22]} to={[58, 36]} bend={5} r0={19} r1={22} n={7} amp={2} skin={skin} />
      <g className="aq-th-pulse" style={at(50, 37)}>
        <ellipse cx="50" cy="37" rx="22" ry="27" fill="#84cc16" stroke={INK} strokeWidth="1.4" /><ellipse cx="49" cy="37" rx="16.5" ry="21.5" fill="#3b0764" /><ellipse cx="49" cy="37" rx="7" ry="10" fill="#0c0413" />
        {Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6; const p = (r, b) => `${(49 + Math.cos(b) * 16.5 * r).toFixed(1)} ${(37 + Math.sin(b) * 21.5 * r).toFixed(1)}`; return <path key={i} d={`M${p(1, a - 0.2)}L${p(0.55, a)} ${p(1, a + 0.2)}Z`} fill="#fefce8" />; })}
      </g>
      {[[14, 0], [36, 1], [60, 2]].map(([y, s]) => <path key={y} className="aq-th-soul" style={d(-s, { "--y": `${37 - y}px` })} d={`M2 ${y}c5-5 12-4 12 1 0 4-6 5-9 2-1-1-3-2-3-3Z`} fill="#a78bfa" />)}
    </>
  ),
  // Carapaça: as placas se travam e aparam o golpe.
  placophora: (skin) => (
    <>
      <path d="M12 76Q8 10 66 8T124 70V76Z" fill={INK} opacity=".75" /><path d="M14 76Q11 12 66 10T122 72V76Z" fill={skin} />
      {[["M52 26 66 18 80 26V42L66 50 52 42Z", 0], ["M50 26 36 20Q22 32 18 52L36 54 50 43Z", 0.12], ["M82 26 96 20Q110 32 116 52L96 54 82 43Z", 0.12], ["M52 45 66 53 80 45 92 56 88 76H44L40 56Z", 0.24]].map(([p, s]) => <path key={p} className="aq-th-plate" style={d(s, { transformBox: "fill-box", transformOrigin: "center" })} d={p} fill="#a3e635" fillOpacity=".75" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />)}
      <path d="M30 24Q44 13 62 13" stroke="#f7fee7" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".7" />
      <path className="aq-th-bounce" d="M0 6 22 20M22 20l-8-1M22 20l-3-7" stroke="#94a3b8" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path className="aq-th-spark" style={at(28, 23)} d="M28 14v5M28 27v5M19 23h5M32 23h5M22 17l3 3M34 17l-3 3" stroke="#f59e0b" strokeWidth="2.2" strokeLinecap="round" />
    </>
  ),
  // Sifão de lula soltando o jato.
  pneumophora: (skin) => (
    <>
      {[[0, 6, 0], [0.12, 4.4, -8], [0.22, 5, 8], [0.34, 3.4, -3], [0.45, 3, 5]].map(([s, r, y]) => <circle key={s} className="aq-th-exhaust" style={d(s, { "--y": `${y}px` })} cx="40" cy="36" r={r} fill="#7dd3fc" stroke="#0284c7" strokeWidth=".8" />)}
      {[[27, 0], [37, 0.15], [46, 0.08]].map(([y, s]) => <path key={y} className="aq-th-exhaust" style={d(s)} d={`M40 ${y}H24`} stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" />)}
      <g className="aq-th-squeeze" style={at(124, 36)}>
        <path d="M128 4Q98 6 84 20T44 24Q38 36 44 48T84 52Q98 66 128 68Z" fill={skin} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <ellipse cx="44" cy="36" rx="5.5" ry="12.5" fill="#1a2e05" stroke="#a3e635" strokeWidth="2" />
        {[58, 70, 83, 98].map((x, i) => <path key={x} d={`M${x} ${22 - i * 3.6}Q${x + 7} 36 ${x} ${50 + i * 3.6}`} stroke={INK} strokeWidth="1.6" fill="none" opacity=".5" />)}
        <path d="M62 28Q86 24 110 14" stroke={LIGHT} strokeWidth="2.6" strokeLinecap="round" fill="none" opacity=".7" />
      </g>
    </>
  ),
  // Tentáculos com ventosas.
  polypoda: (skin) => (
    <>
      <Chain from={[126, 8]} to={[40, 8]} bend={14} r0={10} r1={2.2} n={15} amp={9} delay={-0.8} pace={2.8} skin={skin} dots={LIGHT} />
      <Chain from={[126, 60]} to={[30, 62]} bend={-12} r0={10} r1={2.2} n={16} amp={-9} delay={-0.3} pace={2.6} skin={skin} dots={LIGHT} dotSide={-0.45} />
      <Chain from={[128, 34]} to={[10, 34]} bend={4} r0={13} r1={2.6} n={19} amp={14} pace={2.3} skin={skin} dots={LIGHT} />
    </>
  ),
  // Asa de morcego batendo.
  pterotheria: (skin) => (
    <>
      {[[16, 0], [8, 0.5]].map(([x, s]) => <path key={x} className="aq-th-waft" style={d(s)} d={`M${x} 60q16 8 34 2`} stroke="#93c5fd" strokeWidth="2" fill="none" strokeLinecap="round" />)}
      <g className="aq-th-wing" style={at(122, 40)}>
        <path d="M126 34 84 14 8 10Q22 20 18 38 34 34 42 52 54 42 70 60 82 48 126 56Z" fill="#84cc16" fillOpacity=".6" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M84 14 18 38M84 14 42 52M84 14 70 60" stroke={INK} strokeWidth="1.8" opacity=".6" strokeLinecap="round" />
        <path d="M128 36 84 14 8 10" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity=".75" /><path d="M128 36 84 14 8 10" fill="none" stroke={skin} strokeWidth="6.6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M83 13Q80 4 85-2 87 5 88 12Z" fill="#fefce8" stroke={INK} strokeWidth="1" />
      </g>
    </>
  ),
  // Pinça de camarão-pistola disparando fogo.
  pyrophora: (skin) => (
    <>
      <g className="aq-th-blast" style={at(46, 38)}>
        <path className="aq-th-flame" style={at(46, 38)} d="M48 38Q36 14 18 16 22 22 12 25-2 28 0 36 8 35 4 42 4 52 18 50 34 56 48 38Z" fill="#ea580c" />
        <path className="aq-th-flame" style={at(46, 38, -0.2)} d="M47 38Q36 24 24 27 26 31 15 34 18 38 15 42 32 49 47 38Z" fill="#facc15" /><path d="M46 38q-9-5-18-1 6 5 18 1Z" fill="#fffbeb" />
      </g>
      <path d="M128 22 98 30" stroke={INK} strokeWidth="18" strokeLinecap="round" opacity=".75" /><path d="M128 22 98 30" stroke={skin} strokeWidth="15.6" strokeLinecap="round" />
      <path d="M104 22Q110 48 86 58 64 64 42 46 58 48 66 42 74 22 104 22Z" fill={skin} stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <g className="aq-th-snap" style={at(92, 27)}><path d="M98 22Q88 8 66 12 46 18 42 34 54 28 66 32 78 40 94 34Z" fill="#a3e635" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" /><path d="M54 24Q68 14 84 19" stroke="#f7fee7" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".7" /></g>
      <circle cx="92" cy="28" r="4" fill={INK} opacity=".6" /><path d="M72 54l3-5M82 52l1-5M91 47l-1-4" stroke={INK} strokeWidth="1.6" strokeLinecap="round" opacity=".5" />
    </>
  ),
  // Guepardo que já passou: garupa, cauda anelada e as pernas na passada, entrando na borda do card.
  // A perna é desenhada virada para a esquerda e espelhada; coxa, canela e pata dobram em tempos próprios.
  tachytheria: (_skin, id) => (
    <>
      <linearGradient id={`${id}f`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64"><stop stopColor="#fbbf24" /><stop offset="1" stopColor="#d97706" /></linearGradient>
      {[[30, 0, 24], [42, 0.3, 14], [55, 0.5, 20], [5, 0.15, 18]].map(([y, s, w]) => <path key={y} className="aq-th-gust" style={d(-s)} d={`M124 ${y}h${w}`} stroke="#84cc16" strokeWidth="1.8" strokeLinecap="round" opacity=".6" />)}
      {[[62, 3.4, 0], [54, 2.6, 0.05], [47, 3.8, 0.1]].map(([x, r, s]) => <circle key={x} className="aq-th-dust" style={d(s)} cx={x} cy="66" r={r} fill="#a8a29e" />)}
      <Chain from={[86, 17]} to={[10, 20]} bend={-9} r0={4.4} r1={3.5} n={27} amp={9} pace={1.36} ink={FUR_INK} tint={(i, k) => (k > 0.86 || (k > 0.5 && i % 4 < 2) ? "#292524" : "#f59e0b")} />
      {[[-0.3, true], [0, false]].map(([s, far]) => (
        <React.Fragment key={s}>
          <g transform="translate(92 19) scale(-.68 .68) translate(-95 -4)" style={{ filter: far ? "brightness(.62)" : undefined }} stroke={FUR_INK} strokeWidth="1.9" strokeLinejoin="round" strokeLinecap="round">
            <g className="aq-th-hip" style={at(95, 4, s)}>
              <g className="aq-th-shin" style={at(75, 29, s)}>
                <g className="aq-th-hock" style={at(91, 47, s)}>
                  <path d="M88 44Q94 42 96 47 96 51 91 55L81 63Q80 68 74 68H61Q56 66 59 62 64 58 72 59 80 53 88 44Z" fill={`url(#${id}f)`} />
                  <path d="M64 67q-1-4 2-6M69 68q-1-4 2-7" fill="none" strokeWidth="1.3" opacity=".7" />
                </g>
                <path d="M68 26Q66 35 75 40 83 43 87 50 91 53 94 49 96 45 90 39L84 26Z" fill={`url(#${id}f)`} />
                <path d="M77 35l1 .6M83 41l.8.8M72 31l.4.6" strokeWidth="3" opacity=".85" />
              </g>
              <path d="M82-6Q72 5 66 20 63 34 75 36 92 37 105 20 110 8 104-4 93-12 82-6Z" fill={`url(#${id}f)`} stroke="none" /><path d="M76 1Q69 11 66 20 63 34 75 36 92 37 105 20 108 13 107 6" fill="none" />
              {[[74, 22], [82, 28], [80, 13], [89, 19], [97, 13], [88, 5], [97, 0], [93, 27]].map(([x, y], i) => <path key={x + y} transform={`translate(${x} ${y}) rotate(${i * 47})`} d="M-2.8 1Q-3-2.2 0-2.6 3-2 2.8.8 1 2.8-2.8 1Z" fill={FUR_INK} stroke="none" opacity=".9" />)}
            </g>
          </g>
          {far && (
            <g>
              <path d="M126 6Q104 3 90 10 78 18 83 32 92 41 126 38Z" fill={`url(#${id}f)`} stroke={FUR_INK} strokeWidth="1.5" /><path d="M98 38.5Q112 40.5 126 38V32Q110 36 98 33Z" fill="#fef3c7" opacity=".85" />
              {[[94, 12], [103, 9], [112, 12], [119, 9], [116, 19], [119, 27]].map(([x, y], i) => <circle key={x + y} cx={x} cy={y} r={1.8 + (i % 2) * 0.4} fill={FUR_INK} opacity=".9" />)}
            </g>
          )}
        </React.Fragment>
      ))}
    </>
  ),
  // Presas de serpente pingando veneno.
  toxicophora: (skin) => (
    <>
      <g className="aq-th-bite">
        <path d="M6-6Q8 22 34 24 62 30 92 24 116 20 120-6Z" fill={skin} stroke={INK} strokeWidth="1.6" />
        <path d="M28 22Q60 32 96 22 84 36 62 35 40 36 28 22Z" fill="#be185d" stroke={INK} strokeWidth="1" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${14 + i * 15} 4q6 8 12 0`} stroke={INK} strokeWidth="1.4" fill="none" opacity=".35" />)}
        {[[42, 1], [82, -1]].map(([x, s]) => <path key={x} d={`M${x - 8} 26Q${x - 6 + s * 2} 46 ${x + s * 5} 60 ${x + 9} 44 ${x + 8} 26Z`} fill="#fefce8" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />)}
        <path d="M39 32q1 11 5 18M79 32q-1 11-1 18" stroke="#a3a36b" strokeWidth="1.5" fill="none" strokeLinecap="round" opacity=".6" />
      </g>
      {[[47, 0], [77, 0.8]].map(([x, s]) => <path key={x} className="aq-th-drip" style={d(s)} d={`M${x} 57q-4 5-2.2 8 2.2 2 4.4 0 1.8-3-2.2-8Z`} fill="#c026d3" />)}
    </>
  ),
  // Terioforma criada pela pessoa: a hélice girando.
  custom: () => (
    <>
      {Array.from({ length: 11 }, (_, i) => (
        <g key={i} transform={`translate(${12 + i * 10.5} 36)`}>
          <path className="aq-th-rung" style={d(-i * 0.2)} d="M0-18V18" stroke="#65a30d" strokeWidth="1.8" opacity=".6" />
          <circle className="aq-th-helix" style={d(-i * 0.2)} r="3.8" fill="#84cc16" /><circle className="aq-th-helix" style={d(-i * 0.2 - 2)} r="3.8" fill="#059669" />
        </g>
      ))}
    </>
  ),
};

export default function FormScene({ name, className }) {
  const id = useId();
  const key = String(name || "").replace("mutant_therioform_", "");
  const part = PARTS[key] || PARTS.custom;
  return (
    <svg aria-hidden viewBox="0 0 120 72" data-form={PARTS[key] ? key : "custom"} className={cn("aq-th h-18 w-30 shrink-0 max-sm:h-14 max-sm:w-23", className)}>
      <linearGradient id={id} gradientUnits="userSpaceOnUse" x1="20" y1="0" x2="110" y2="72"><stop stopColor="#84cc16" /><stop offset="1" stopColor="#15803d" /></linearGradient>
      {part(`url(#${id})`, id)}
    </svg>
  );
}
