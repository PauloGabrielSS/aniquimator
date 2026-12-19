import React from "react";
import { cn } from "@/lib/utils";

/* Cena animada da terioforma ativa, uma para cada forma do livro. As criadas pela
   pessoa usam a hélice de DNA. Movimento em styles/tailwind.css (.aq-th-*);
   --d é o atraso de cada peça. Área de desenho: 100 × 56. */

const d = (s, extra) => ({ "--d": `${s}s`, ...extra });
/** Peça que gira em torno de um ponto (x, y) do desenho. */
const at = (x, y, s = 0, extra) => d(s, { transformBox: "view-box", transformOrigin: `${x}px ${y}px`, ...extra });

const Water = ({ y = 42, c = "#0ea5e9" }) => (
  <>
    <path className="aq-th-drift" d={`M-20 ${y}q10-4 20 0t20 0 20 0 20 0 20 0 20 0 20 0V60H-20Z`} fill={c} opacity=".55" />
    <path className="aq-th-drift" style={d(-1.4)} d={`M-20 ${y + 5}q10-3 20 0t20 0 20 0 20 0 20 0 20 0 20 0V60H-20Z`} fill={c} opacity=".75" />
  </>
);

const SCENES = {
  // Sapo que espia da água; o "+" é a cura a mais.
  amphibia: ["#083344", "#155e75", (
    <>
      <g className="aq-th-bob">
        <ellipse cx="50" cy="42" rx="21" ry="14" fill="#65a30d" />
        <circle cx="39" cy="28" r="7" fill="#84cc16" /><circle cx="61" cy="28" r="7" fill="#84cc16" />
        <g className="aq-th-blink"><circle cx="39" cy="28" r="4.4" fill="#fefce8" /><circle cx="61" cy="28" r="4.4" fill="#fefce8" /><path d="M35.6 28h6.8M57.6 28h6.8" stroke="#1a2e05" strokeWidth="2.4" strokeLinecap="round" /></g>
        <path d="M38 38q12 6 24 0" stroke="#365314" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
      <Water y={43} />
      {[[17, 0], [83, 1.3], [74, 2.1]].map(([x, s]) => <path key={x} className="aq-th-rise" style={d(s)} d={`M${x} 34v7M${x - 3.5} 37.5h7`} stroke="#bef264" strokeWidth="2.2" strokeLinecap="round" />)}
    </>
  )],
  // Olhos de lobo no escuro e três garras que rasgam.
  arpaktida: ["#0f172a", "#334155", (
    <>
      <path d="M28 50 24 14 40 26h20L76 14 72 50 50 62Z" fill="#1e293b" stroke="#475569" strokeWidth="1" />
      <path d="M28 19 30 32 37 27ZM72 19 70 32 63 27Z" fill="#475569" />
      <path d="M30 44 42 41 50 31 58 41 70 44 60 56H40Z" fill="#64748b" />
      <path d="M45 43h10l-5 6Z" fill="#0b1220" /><path d="M50 49v7" stroke="#0b1220" strokeWidth="1.4" />
      <g className="aq-th-blink"><path d="M33 31 45 36 36 38.5Z" fill="#fde047" /><path d="M67 31 55 36 64 38.5Z" fill="#fde047" /><circle cx="39" cy="35.3" r="1.3" fill="#1c1917" /><circle cx="61" cy="35.3" r="1.3" fill="#1c1917" /></g>
      {[0, 1, 2].map((i) => <path key={i} pathLength="1" className="aq-th-slash" style={d(i * 0.09)} d={`M${36 + i * 15} 4Q${32 + i * 15} 28 ${18 + i * 15} 53`} stroke="#f8fafc" strokeWidth="3" fill="none" strokeLinecap="round" />)}
    </>
  )],
  // Pata enorme que pisa e racha o chão.
  dynamotheria: ["#292524", "#78350f", (
    <>
      <rect x="0" y="45" width="100" height="12" fill="#57402b" />
      <g className="aq-th-crack" stroke="#fbbf24" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M36 46 26 49 20 47 10 52M64 46 73 50 80 47 91 51M50 47 48 51 53 55" /></g>
      <g className="aq-th-stomp">
        <path d="M37-14V22Q33 30 30 36q-2 8 6 8h28q8 0 6-8-3-6-7-14V-14Z" fill="#a16207" stroke="#451a03" strokeWidth="1.4" />
        <path d="M42 4h16M43 12h14M42 20h16" stroke="#713f12" strokeWidth="1.6" strokeLinecap="round" />
        {[35, 45, 55, 65].map((x) => <path key={x} d={`M${x - 4} 44q4-10 8 0l-4 3Z`} fill="#fef3c7" stroke="#451a03" strokeWidth=".8" />)}
      </g>
      {[[24, -1], [76, 1]].map(([x, s]) => <g key={x} className="aq-th-puff" style={{ "--x": `${s * 12}px` }}><circle cx={x} cy="43" r="5" fill="#d6b58a" /><circle cx={x + s * 7} cy="44" r="3.4" fill="#e7cfa8" /></g>)}
    </>
  )],
  // Enguia ondulando com descargas.
  electrophora: ["#172554", "#1e3a8a", (
    <>
      <svg width="69" height="56" overflow="hidden">
        <path className="aq-th-swim" d="M-34 30q8-13 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#0891b2" strokeWidth="9" fill="none" strokeLinecap="round" />
        <path className="aq-th-swim" d="M-34 30q8-13 16 0t16 0 16 0 16 0 16 0 16 0" stroke="#a5f3fc" strokeWidth="1.6" strokeDasharray="1 7" fill="none" strokeLinecap="round" />
      </svg>
      <g className="aq-th-bob"><ellipse cx="69" cy="30" rx="11" ry="7.5" fill="#06b6d4" /><circle cx="73" cy="27.5" r="1.9" fill="#fef9c3" /><path d="M72 33.5h7" stroke="#164e63" strokeWidth="1.5" strokeLinecap="round" /></g>
      {[["M22 3 15 14h7l-6 11", 0], ["M50 53 56 43h-7l7-10", 0.7], ["M90 5 83 15h7l-7 11", 1.25]].map(([p, s]) => <path key={p} className="aq-th-zap" style={d(s)} d={p} stroke="#fde047" strokeWidth="2.4" fill="none" strokeLinejoin="round" strokeLinecap="round" />)}
    </>
  )],
  // Boca que suga almas.
  neurophagoida: ["#1e1b4b", "#4c1d95", (
    <>
      <g className="aq-th-pulse" style={at(50, 28)}>
        <circle cx="50" cy="28" r="15" fill="#6d28d9" /><circle cx="50" cy="28" r="10" fill="#180a33" />
        {Array.from({ length: 10 }, (_, i) => <path key={i} d="M47.4 17.2 50 23l2.6-5.8Z" fill="#ede9fe" transform={`rotate(${i * 36} 50 28)`} />)}
      </g>
      {[[0, 0], [72, 0.6], [144, 1.2], [216, 1.8], [288, 2.4]].map(([r, s]) => (
        <g key={r} transform={`rotate(${r} 50 28)`}><g className="aq-th-suck" style={d(-s)}><path d="M88 24c5 0 7 3 6 6-3 4-7 2-14-2 4 0 5-4 8-4Z" fill="#a5f3fc" /><circle cx="90" cy="27.4" r="1" fill="#155e75" /></g></g>
      ))}
    </>
  )],
  // Casco: a flecha bate e volta.
  placophora: ["#1c1917", "#3f6212", (
    <>
      <rect x="0" y="47" width="100" height="10" fill="#365314" />
      <path d="M28 43q-3 4-1 6h8l2-6M66 43l2 6h8q2-3-1-6" fill="#a3a36b" />
      <g className="aq-th-peek"><ellipse cx="80" cy="38" rx="7" ry="5" fill="#bfbf7f" /><circle cx="82.5" cy="36.6" r="1.1" fill="#1c1917" /></g>
      <path d="M22 44C22 22 35 13 50 13s28 9 28 31Z" fill="#4d7c0f" stroke="#1a2e05" strokeWidth="1.6" />
      <path d="M50 18 59 23v9l-9 5-9-5v-9Z" fill="#84cc16" stroke="#1a2e05" strokeWidth="1.2" />
      <path d="M41 23 31 22M41 32 27 38M59 23 69 22M59 32 73 38M50 37v7" stroke="#1a2e05" strokeWidth="1.4" />
      <path className="aq-th-guard" d="M16 46C16 18 32 7 50 7s34 11 34 39" stroke="#d9f99d" strokeWidth="2" fill="none" strokeLinecap="round" />
      <g className="aq-th-bounce"><path d="M4 10 21 21M21 21l-6.5-.6M21 21l-2.6-5.8" stroke="#e7e5e4" strokeWidth="2" fill="none" strokeLinecap="round" /></g>
      <path className="aq-th-spark" style={at(27, 22)} d="M27 15v4M27 25v4M20 22h4M30 22h4" stroke="#fde68a" strokeWidth="1.8" strokeLinecap="round" />
    </>
  )],
  // Lula em propulsão a jato.
  pneumophora: ["#0c4a6e", "#0284c7", (
    <>
      {[[10, 0, 26], [20, 0.35, 18], [44, 0.6, 24], [49, 0.15, 15]].map(([y, s, w]) => <path key={y} className="aq-th-gust" style={d(-s)} d={`M100 ${y}h${w}`} stroke="#e0f2fe" strokeWidth="1.8" strokeLinecap="round" />)}
      <g className="aq-th-jet">
        {[[0, 5], [0.15, 3.6], [0.3, 2.6]].map(([s, r]) => <circle key={s} className="aq-th-exhaust" style={d(s)} cx="27" cy="29" r={r} fill="#f0f9ff" />)}
        <path className="aq-th-flap" style={at(44, 29)} d="M46 25Q36 20 27 23M46 29H25M46 33Q36 38 27 35" stroke="#fda4af" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path d="M44 20Q62 17 80 29 62 41 44 38 39 29 44 20Z" fill="#fb7185" stroke="#881337" strokeWidth="1.2" />
        <path d="M68 22 79 14 82 29 79 44 68 36Z" fill="#f43f5e" stroke="#881337" strokeWidth="1" />
        <circle cx="51" cy="28" r="3.6" fill="#fff" /><circle cx="52" cy="28" r="1.8" fill="#1c1917" />
      </g>
    </>
  )],
  // Polvo com tentáculos soltos.
  polypoda: ["#2e1065", "#701a75", (
    <>
      {[["M42 32Q24 30 18 42 14 50 6 46", 0], ["M45 34Q34 42 32 50 30 56 22 54", 0.5], ["M50 35Q46 44 50 52", 1], ["M55 34Q66 42 68 50 70 56 78 54", 0.3], ["M58 32Q76 30 82 42 86 50 94 46", 0.8]].map(([p, s], i) => <path key={p} className={i % 2 ? "aq-th-wave2" : "aq-th-wave"} style={at(50, 30, -s)} d={p} stroke="#e879f9" strokeWidth="5.5" fill="none" strokeLinecap="round" />)}
      <g className="aq-th-bob">
        <path d="M34 30C28 8 40 4 50 4s22 4 16 26Q58 40 50 39 42 40 34 30Z" fill="#c026d3" stroke="#4a044e" strokeWidth="1.2" />
        <g className="aq-th-blink"><ellipse cx="43" cy="25" rx="4" ry="4.8" fill="#fdf4ff" /><ellipse cx="57" cy="25" rx="4" ry="4.8" fill="#fdf4ff" /><circle cx="44" cy="26" r="2" fill="#3b0764" /><circle cx="56" cy="26" r="2" fill="#3b0764" /></g>
        <circle cx="41" cy="12" r="1.8" fill="#f0abfc" /><circle cx="58" cy="11" r="2.3" fill="#f0abfc" />
      </g>
    </>
  )],
  // Morcego sobre a lua.
  pterotheria: ["#1e1b4b", "#3730a3", (
    <>
      <circle cx="74" cy="17" r="10" fill="#fef3c7" opacity=".9" />
      <path className="aq-th-drift" d="M-10 50q10-9 20 0 10-9 20 0 10-9 20 0 10-9 20 0 10-9 20 0 10-9 20 0 10-9 20 0v10H-10Z" fill="#6366f1" opacity=".55" />
      <g className="aq-th-hover">
        <g className="aq-th-wing" style={at(50, 28)}>
          <path d="M47 27Q36 10 14 12 18 18 16 24 23 22 26 29 32 25 36 33 41 29 47 34Z" fill="#0f172a" stroke="#818cf8" strokeWidth="1.2" strokeLinejoin="round" />
          <path d="M53 27Q64 10 86 12 82 18 84 24 77 22 74 29 68 25 64 33 59 29 53 34Z" fill="#0f172a" stroke="#818cf8" strokeWidth="1.2" strokeLinejoin="round" />
        </g>
        <path d="M45 18l3 4h4l3-4 1 9q-1 10-6 14-5-4-6-14Z" fill="#1e293b" stroke="#818cf8" strokeWidth="1.2" strokeLinejoin="round" />
        <circle cx="47.6" cy="26" r="1.2" fill="#fde047" /><circle cx="52.4" cy="26" r="1.2" fill="#fde047" />
      </g>
    </>
  )],
  // Besouro-bombardeiro.
  pyrophora: ["#1c0a05", "#7c2d12", (
    <>
      <rect x="0" y="46" width="100" height="10" fill="#431407" />
      <g className="aq-th-blast" style={at(48, 34)}>
        <path className="aq-th-flame" style={at(48, 34)} d="M48 34Q62 14 78 18 74 22 82 24 96 25 97 32 88 31 90 37 92 43 80 43 64 46 48 34Z" fill="#ea580c" />
        <path className="aq-th-flame" style={at(48, 34, -0.2)} d="M50 34Q62 22 73 25 71 28 80 31 78 34 80 37 66 43 50 34Z" fill="#facc15" />
        <path d="M51 34q9-5 17-2-5 5-17 2Z" fill="#fffbeb" />
      </g>
      <path className="aq-th-legs" d="M20 42 15 49M28 43 26 50M36 42 41 49" stroke="#0c0a09" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M12 34Q14 20 30 19 46 20 49 33 46 43 30 43 14 43 12 34Z" fill="#292524" stroke="#fb923c" strokeWidth="1.3" />
      <path d="M20 22Q32 30 47 29" stroke="#fb923c" strokeWidth="1.2" fill="none" /><circle cx="15" cy="32" r="1.6" fill="#fde047" />
      <path d="M12 29Q5 25 5 18M14 26Q10 20 12 14" stroke="#a8a29e" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      {[[60, 0], [73, 0.6], [86, 1.1]].map(([x, s]) => <circle key={x} className="aq-th-rise" style={d(s)} cx={x} cy="26" r="1.7" fill="#fdba74" />)}
    </>
  )],
  // Felino em disparada.
  tachytheria: ["#422006", "#b45309", (
    <>
      <circle cx="20" cy="15" r="7" fill="#fde68a" opacity=".85" />
      <rect x="0" y="47" width="100" height="9" fill="#78350f" />
      {[[22, 0, 22], [30, 0.2, 15], [38, 0.4, 26], [50, 0.1, 12], [53, 0.3, 20]].map(([y, s, w]) => <path key={y} className="aq-th-gust aq-th-fast" style={d(-s)} d={`M100 ${y}h${w}`} stroke="#fffbeb" strokeWidth="1.5" strokeLinecap="round" opacity=".8" />)}
      <g className="aq-th-gallop">
        <path className="aq-th-tail" style={at(31, 28)} d="M31 28Q20 27 14 19" stroke="#f59e0b" strokeWidth="3" fill="none" strokeLinecap="round" />
        <path className="aq-th-leg" style={at(34, 32)} d="M34 31 27 39 20 43" stroke="#d97706" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aq-th-leg2" style={at(36, 32)} d="M36 31 31 40 25 46" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aq-th-leg2" style={at(62, 32)} d="M62 31 70 39 78 41" stroke="#d97706" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path className="aq-th-leg" style={at(60, 32)} d="M60 31 66 40 73 45" stroke="#f59e0b" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M30 27Q44 21 62 24L72 19 73 14 77 18Q85 20 85 25 80 29 73 28 66 35 56 34 44 31 34 35 28 33 30 27Z" fill="#fbbf24" stroke="#78350f" strokeWidth="1" strokeLinejoin="round" />
        <circle cx="78" cy="22" r="1.2" fill="#1c1917" />{[[39, 28], [46, 26.5], [52, 29], [59, 27.5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.5" fill="#78350f" />)}
      </g>
    </>
  )],
  // Presas pingando veneno.
  toxicophora: ["#052e16", "#3b0764", (
    <>
      <ellipse cx="50" cy="52" rx="30" ry="5" fill="#a3e635" opacity=".75" />
      {[[36, 0], [60, 0.9], [50, 1.6]].map(([x, s]) => <circle key={x} className="aq-th-bubble" style={d(s)} cx={x} cy="50" r="3" fill="#d9f99d" />)}
      <g className="aq-th-strike" style={at(50, -4)}>
        <path d="M20-4Q18 18 33 23L42 25h16l9-2Q82 18 80-4Z" fill="#16a34a" stroke="#052e16" strokeWidth="1.4" />
        <path d="M30 22Q50 30 70 22 64 31 50 31 36 31 30 22Z" fill="#7f1d1d" />
        <g><path d="M30 9 43 14 33 16Z" fill="#facc15" /><path d="M70 9 57 14 67 16Z" fill="#facc15" /><path d="M37 11.6v3.4M63 11.6v3.4" stroke="#052e16" strokeWidth="1.8" /></g>
        <path d="M37 25q0 8 3 13 3-5 3-12ZM57 26q0 7 3 12 3-5 3-13Z" fill="#f7fee7" stroke="#365314" strokeWidth=".8" />
        <path className="aq-th-tongue" style={at(50, 29)} d="M50 29v8l-3 4M50 37l3 4" stroke="#f43f5e" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </g>
      {[[40, 0], [60, 0.8]].map(([x, s]) => <path key={x} className="aq-th-drip" style={d(s)} d={`M${x} 36q-3 4-1.6 6 1.6 1.6 3.2 0Q${x + 3} 40 ${x} 36Z`} fill="#bef264" />)}
    </>
  )],
  // Terioforma criada pela pessoa: a hélice girando.
  custom: ["#1a2e05", "#14532d", (
    <>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} transform={`translate(${9.5 + i * 9} 28)`}>
          <path className="aq-th-rung" style={d(-i * 0.2)} d="M0-16V16" stroke="#ecfccb" strokeWidth="1.2" opacity=".6" />
          <circle className="aq-th-helix" style={d(-i * 0.2)} r="3" fill="#a3e635" />
          <circle className="aq-th-helix" style={d(-i * 0.2 - 2)} r="3" fill="#34d399" />
        </g>
      ))}
    </>
  )],
};

export default function FormScene({ name, className }) {
  const key = String(name || "").replace("mutant_therioform_", "");
  const [from, to, art] = SCENES[key] || SCENES.custom;
  return (
    <svg aria-hidden viewBox="0 0 100 56" preserveAspectRatio="xMidYMid slice" data-form={SCENES[key] ? key : "custom"} className={cn("aq-th h-14 w-25 shrink-0 rounded-xl border border-lime-500/50 max-sm:h-11 max-sm:w-20", className)} style={{ background: `linear-gradient(${from}, ${to})` }}>
      {art}
    </svg>
  );
}
