import React from "react";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";
import { typeLabel } from "@/libs/damageTypes";
import { Star, TriangleAlert } from "lucide-react";
import { affinityPoints } from "../../../libs/npcs";
import { fmtSP } from "../NpcSkillMeter";

const TYPES = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const OPTIONS = [
  ["", "—", "Normal", ""],
  ["vu", "VU", "Vulnerável: sofre o dobro do dano (dá pontos de habilidade)", "bg-rose-600 text-white"],
  ["rs", "RS", "Resistente: sofre metade do dano", "bg-sky-700 text-white"],
  ["im", "IM", "Imune: não sofre dano", "bg-violet-600 text-white"],
  ["ab", "AB", "Absorve: recupera PV em vez de sofrer dano", "bg-emerald-700 text-white"],
];
const CARD = {
  vu: "border-rose-500/50 bg-rose-500/5",
  rs: "border-sky-500/50 bg-sky-500/5",
  im: "border-violet-500/50 bg-violet-500/5",
  ab: "border-emerald-500/50 bg-emerald-500/5",
};

/** Escolha da afinidade: tocar numa opção, arrastar o marcador pela fileira ou usar as setas do teclado. */
function AffinitySlider({ label, value, onChange }) {
  const idx = Math.max(0, OPTIONS.findIndex(([val]) => val === (value || "")));
  const drag = React.useRef(false);
  const ref = React.useRef(null);
  const at = (clientX) => {
    const r = ref.current.getBoundingClientRect();
    return Math.max(0, Math.min(OPTIONS.length - 1, Math.floor(((clientX - r.left - 2) / (r.width - 4)) * OPTIONS.length)));
  };
  const go = (i) => i !== idx && onChange(OPTIONS[i][0]);
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-label={label}
      className="relative flex shrink-0 touch-pan-y select-none rounded-lg border bg-background p-0.5"
      onPointerDown={(e) => {
        drag.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        go(at(e.clientX));
      }}
      onPointerMove={(e) => drag.current && go(at(e.clientX))}
      onPointerUp={() => (drag.current = false)}
      onPointerCancel={() => (drag.current = false)}
      onKeyDown={(e) => {
        const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        const i = Math.max(0, Math.min(OPTIONS.length - 1, idx + d));
        go(i);
        ref.current.querySelectorAll("[role=radio]")[i]?.focus();
      }}
    >
      <span
        aria-hidden="true"
        className={cn("pointer-events-none absolute inset-y-0.5 left-0.5 w-7 rounded-md transition-[translate,background-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", OPTIONS[idx][3] || "bg-muted")}
        style={{ translate: `${idx * 28}px 0` }}
      />
      {OPTIONS.map(([val, short, hint], i) => (
        <button
          key={val || "none"}
          type="button"
          role="radio"
          aria-checked={i === idx}
          tabIndex={i === idx ? 0 : -1}
          title={hint}
          className={cn("relative z-[1] h-6 w-7 cursor-grab rounded-md text-[0.625rem] font-bold transition-colors active:cursor-grabbing", i === idx ? (OPTIONS[i][3] ? "text-white" : "text-foreground") : "text-muted-foreground hover:text-foreground")}
        >
          {short}
        </button>
      ))}
    </div>
  );
}

/** Quanto a afinidade marcada rende ou custa. */
function Price({ p }) {
  if (!p) return null;
  const tone = p.free ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : p.gain ? "bg-sky-500/15 text-sky-700 dark:text-sky-300" : "bg-muted text-muted-foreground";
  return (
    <span title={p.free ? "Vem da espécie" : p.gain ? `Rende ${fmtSP(p.gain)}` : `Custa ${fmtSP(p.cost)}`} className={cn("inline-flex items-center gap-0.5 rounded px-1 text-[0.625rem] font-bold tabular-nums", tone)}>
      {p.free ? "grátis" : <><Star className="size-2.5" aria-hidden="true" />{p.gain ? `+${fmtSP(p.gain)}` : fmtSP(p.cost)}</>}
    </span>
  );
}

/** O que cada espécie já traz, e o que falta escolher aqui. */
const SPECIES_TIP = {
  Construct: "Construto já vem imune a veneno e resistente a terra, sem gastar pontos.",
  Demon: "Demônio é resistente a dois tipos de dano à sua escolha, sem gastar pontos: marque os dois aqui.",
  Elemental: "Elemental já vem imune a veneno e ganha mais uma imunidade à sua escolha, sem gastar pontos: marque aqui.",
  Plant: "Planta é vulnerável a um destes, à sua escolha: ar, raio, fogo ou gelo. Essa vulnerabilidade não dá pontos.",
  Undead: "Morto-vivo já vem imune a trevas e veneno e vulnerável a luz. Essa vulnerabilidade não dá pontos.",
};

/** Afinidades do NPC: um cartão por tipo de dano com escolha rápida. */
export default function NpcAffinitiesForm({ npc, setNpc }) {
  const { t } = useTranslate();
  const aff = npc.affinities || {};
  const setAff = (type, value) =>
    setNpc((p) => {
      const next = { ...(p.affinities || {}) };
      if (!value) delete next[type];
      else next[type] = value;
      return { ...p, affinities: next };
    });
  const { types, lost } = affinityPoints(npc);
  const count = (v) => Object.values(aff).filter((x) => x === v).length;

  return (
    <div className="tw space-y-3">
      <div className="flex flex-wrap gap-1.5 text-[0.6875rem]">
        {OPTIONS.slice(1).map(([v, short, hint, cls]) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5" title={hint}>
            <span className={cn("rounded px-1 font-bold", cls)}>{short}</span>
            {hint.split(":")[0]} · {count(v)}
          </span>
        ))}
      </div>
      {SPECIES_TIP[npc.species] && <p className="m-0 text-xs font-medium">{SPECIES_TIP[npc.species]}</p>}
      {lost > 0 && (
        <p role="status" className="m-0 flex items-start gap-2 rounded-lg border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-xs">
          <TriangleAlert className="mt-px size-4 shrink-0 text-amber-700 dark:text-amber-300" />
          <span>{npc.species === "Plant" ? "Falta escolher a fraqueza da planta: ar, raio, fogo ou gelo." : "Morto-vivo sem a fraqueza a luz."} Sem ela, custa ½ ponto (p. 307).</span>
        </p>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {TYPES.map((type) => {
          const v = aff[type] || "";
          return (
            <div key={type} className={cn("flex items-center gap-2 rounded-xl border p-2 transition-colors", CARD[v])}>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
                <TypeIcon type={type} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col items-start gap-0.5 leading-tight">
                <span className="max-w-full truncate text-sm font-medium">{typeLabel(t, type)}</span>
                {v && <Price p={types[type]} />}
              </span>
              <AffinitySlider label={`Afinidade a ${t(type)}`} value={v} onChange={(val) => setAff(type, val)} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
