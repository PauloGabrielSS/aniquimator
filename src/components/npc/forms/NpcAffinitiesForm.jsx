import React from "react";
import { cn } from "@/lib/utils";
import { TypeIcon } from "../../types";
import { useTranslate } from "../../../translation/translate";

const TYPES = ["physical", "wind", "bolt", "dark", "earth", "fire", "ice", "light", "poison"];
const OPTIONS = [
  ["", "—", "Normal", ""],
  ["vu", "VU", "Vulnerável: sofre o dobro do dano (dá pontos de habilidade)", "bg-rose-500 text-white"],
  ["rs", "RS", "Resistente: sofre metade do dano", "bg-sky-500 text-white"],
  ["im", "IM", "Imune: não sofre dano", "bg-violet-500 text-white"],
  ["ab", "AB", "Absorve: recupera PV em vez de sofrer dano", "bg-emerald-500 text-white"],
];
const CARD = {
  vu: "border-rose-500/50 bg-rose-500/5",
  rs: "border-sky-500/50 bg-sky-500/5",
  im: "border-violet-500/50 bg-violet-500/5",
  ab: "border-emerald-500/50 bg-emerald-500/5",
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
  const count = (v) => Object.values(aff).filter((x) => x === v).length;

  return (
    <div className="tw space-y-3">
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {OPTIONS.slice(1).map(([v, short, hint, cls]) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5" title={hint}>
            <span className={cn("rounded px-1 font-bold", cls)}>{short}</span>
            {hint.split(":")[0]} · {count(v)}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {TYPES.map((type) => {
          const v = aff[type] || "";
          return (
            <div key={type} className={cn("flex items-center gap-2 rounded-xl border p-2 transition-colors", CARD[v])}>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted">
                <TypeIcon type={type} />
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{t(type)}</span>
              <div className="flex shrink-0 rounded-lg border bg-background p-0.5" role="radiogroup" aria-label={`Afinidade a ${t(type)}`}>
                {OPTIONS.map(([val, short, hint, cls]) => (
                  <button
                    key={val || "none"}
                    type="button"
                    role="radio"
                    aria-checked={v === val}
                    title={hint}
                    onClick={() => setAff(type, val)}
                    className={cn(
                      "h-6 min-w-7 rounded-md px-1 text-[10px] font-bold transition-colors",
                      v === val ? cls || "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {short}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
