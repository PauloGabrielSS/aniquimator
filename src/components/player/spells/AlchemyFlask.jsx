import React, { useId } from "react";
import { cn } from "@/lib/utils";
import { effectColors, mixColor, targetColor } from "../../../libs/alchemyLook";

/* Frasco da alquimia. Vazio até rolar; cada dado escolhido pinga uma cor (a do
   alvo, depois a do efeito) e as duas giram até virar a cor final. Desfazer uma
   escolha esvazia de volta. Movimento em styles/tailwind.css (.aq-flask). */

const GLASS = "M48 12V50C48 55 45 58 41 61A40 40 0 1 0 79 61C75 58 72 55 72 50V12Z";
const BUBBLES = [[34, 3, 0], [46, 2, 1.1], [57, 4, 0.5], [68, 2.5, 1.7], [80, 3, 0.9], [88, 2, 2.2]];
const SPARKS = [[-26, -34], [-12, -46], [4, -52], [18, -44], [30, -30]];
const LEVEL = [134, 112, 88, 64]; // altura do líquido: vazio, rolado, com alvo, pronta

export default function AlchemyFlask({ rollId, target, effect, className }) {
  const id = useId();
  const ready = !!target && !!effect;
  const stage = !rollId ? 0 : ready ? 3 : target || effect ? 2 : 1;
  const a = target ? targetColor(target) : null;
  const fx = effect ? effectColors(effect) : [];
  const color = mixColor(target, effect) || "#cbd5e1";
  // Cada escolha pinga a própria cor; a chave repete o pingo quando a cor muda.
  const drops = [a && ["alvo", a, target], ...fx.map((c, i) => [`efeito${i}`, c, effect])].filter(Boolean);
  const label = ["Frasco vazio", "Frasco com a base da mistura", "Frasco com uma cor", "Mistura pronta"][stage];
  return (
    <svg viewBox="0 0 120 150" role="img" aria-label={label} data-stage={stage} className={cn("aq-flask", className)} style={{ "--mix": color }}>
      <defs>
        <clipPath id={`${id}c`}><path d={GLASS} /></clipPath>
        <filter id={`${id}b`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
      </defs>
      {ready && <circle key={`g${effect}${target}`} cx="60" cy="94" r="46" className="aq-flask-glow" />}
      <g key={rollId || "vazio"} className={cn("aq-flask-body", rollId && "aq-flask-shake")}>
        <path d={GLASS} className="aq-flask-back" />
        <g clipPath={`url(#${id}c)`}>
          <g className="aq-flask-liquid" style={{ transform: `translateY(${LEVEL[stage]}px)` }}>
            <path d="M-120 3Q-105-3-90 3T-60 3-30 3 0 3 30 3 60 3 90 3 120 3 150 3 180 3 210 3 240 3V110H-120Z" className="aq-flask-wave aq-flask-wave2" />
            <path d="M-120 5Q-105 0-90 5T-60 5-30 5 0 5 30 5 60 5 90 5 120 5 150 5 180 5 210 5 240 5V110H-120Z" className="aq-flask-wave" />
          </g>
          {/* As cores escolhidas giram dentro do líquido e se dissolvem na cor final. */}
          {drops.length > 0 && (
            <g filter={`url(#${id}b)`}>
              <g key={`${target}|${effect}`} className={cn("aq-flask-swirl", ready && "aq-flask-swirl-mix")}>
                {drops.map(([k, c], i) => <ellipse key={k} cx={60 + Math.cos((i / drops.length) * 6.28) * 17} cy={100 + Math.sin((i / drops.length) * 6.28) * 13} rx={drops.length > 1 ? 21 : 26} ry={drops.length > 1 ? 14 : 18} fill={c} />)}
              </g>
            </g>
          )}
          {stage > 0 && BUBBLES.slice(0, stage * 2).map(([x, r, d]) => <circle key={x} cx={x} cy="130" r={r} className="aq-flask-bubble" style={{ animationDelay: `-${d}s` }} />)}
        </g>
        <path d={GLASS} className="aq-flask-glass" />
        <path d="M33 84C35 76 40 71 46 68" className="aq-flask-shine" />
        <path d="M44 10H76" className="aq-flask-lip" />
      </g>
      {drops.map(([k, c, text], i) => <path key={`${k}${text}${c}`} d="M60 0C64 7 66 10 66 13A6 6 0 1 1 54 13C54 10 56 7 60 0Z" fill={c} className="aq-flask-drop" style={{ animationDelay: `${k === "efeito1" ? 0.22 : 0}s`, "--to": `${LEVEL[stage]}px`, "--i": i }} />)}
      {ready && (
        <g key={`p${target}${effect}`}>
          {SPARKS.map(([x, y], i) => <circle key={x} cx="60" cy="12" r={i % 2 ? 2 : 2.8} className="aq-flask-spark" style={{ "--x": `${x}px`, "--y": `${y}px`, animationDelay: `${0.55 + i * 0.05}s` }} />)}
        </g>
      )}
    </svg>
  );
}
