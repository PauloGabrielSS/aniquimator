import React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { DIE_STEPS, NPC_ATTRS } from "../../libs/combat";

/** Aumentos e diminuições do dado de cada atributo, em passos (como na ficha do personagem). `value`: { dexterity: 1 }. */
export default function DieBoosts({ value = {}, onChange, className }) {
  const set = (k, n) => {
    const { [k]: _old, ...rest } = value;
    onChange(n ? { ...rest, [k]: n } : rest);
  };
  return (
    <div role="group" aria-label="Aumentos de dado" className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className="text-[0.6875rem] font-medium text-muted-foreground">Aumentos:</span>
      {NPC_ATTRS.map(([k, short]) => {
        const n = value[k] || 0;
        return (
          <span key={k} title="Cada passo muda o dado em um tamanho (d6 ↔ d8 ↔ d10 ↔ d12)" className={cn("inline-flex items-center rounded-full border text-xs transition-colors", n > 0 ? "border-emerald-500/50 bg-emerald-500/10 font-semibold text-emerald-800 dark:text-emerald-300" : n < 0 ? "border-rose-500/50 bg-rose-500/10 font-semibold text-rose-700 dark:text-rose-300" : "text-muted-foreground")}>
            <button type="button" aria-label={`Diminuir o dado de ${short}`} disabled={n <= -DIE_STEPS} onClick={() => set(k, n - 1)} className="grid size-7 place-items-center rounded-l-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30"><Minus className="size-3" /></button>
            <span className="tabular-nums">{short}{n ? ` ${n > 0 ? "+" : "−"}${Math.abs(n)}` : ""}</span>
            <button type="button" aria-label={`Aumentar o dado de ${short}`} disabled={n >= DIE_STEPS} onClick={() => set(k, n + 1)} className="grid size-7 place-items-center rounded-r-full outline-none hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-30"><Plus className="size-3" /></button>
          </span>
        );
      })}
    </div>
  );
}
