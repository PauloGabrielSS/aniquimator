import React from "react";
import { Droplet } from "lucide-react";
import { cn } from "@/lib/utils";

/** Custo em PM: gota e número numa etiqueta; em Crise, o custo cheio riscado; sem PM que chegue, quanto falta. */
export default function MpCost({ cost, full, have, per }) {
  const lack = cost > have;
  const reduced = full != null && full !== cost;
  return (
    <span className="flex shrink-0 items-center gap-2">
      <span className={cn("text-xs", lack ? "font-semibold text-amber-700 dark:text-amber-300" : "text-muted-foreground")}>{lack ? `faltam ${cost - have}` : per}</span>
      <span
        title={`Custa ${cost} PM${per ? ` ${per}` : ""}${reduced ? `, em vez de ${full}, em Crise` : ""}`}
        className={cn("flex h-5 min-w-11 items-center justify-center gap-1 rounded-full px-1.5 text-xs font-bold tabular-nums", lack ? "bg-muted text-muted-foreground" : reduced ? "bg-rose-600 text-white" : "bg-[color-mix(in_oklab,var(--aq-mp,#0284c7)_80%,black)] text-white")}
      >
        <Droplet aria-hidden="true" className="size-2.5 fill-current" />
        {reduced && <s className="text-[0.6875rem] font-semibold opacity-75">{full}</s>}
        {cost}<span className="sr-only"> PM</span>
      </span>
    </span>
  );
}
