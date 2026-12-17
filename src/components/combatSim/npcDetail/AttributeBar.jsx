import React, { useState } from "react";
import { Dices, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NPC_ATTRS, npcDie } from "../../../libs/combat";

/** Atributos atuais. Toque em dois (ou duas vezes no mesmo) e role um teste. */
export default function AttributeBar({ npc, onRoll }) {
  const [pick, setPick] = useState([]);
  const tap = (k) => setPick((p) => (p.length >= 2 ? [k] : [...p, k]));
  return (
    <div className="shrink-0 space-y-2 border-t pt-2.5">
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Atributos: toque em dois para um teste">
        {NPC_ATTRS.map(([k, short]) => {
          const now = npcDie(npc, k);
          const base = npc.attributes?.[k] || 6;
          const n = pick.filter((x) => x === k).length;
          return (
            <button key={k} type="button" aria-pressed={n > 0} aria-label={`${short}, d${now}`} onClick={() => tap(k)} className={cn("relative rounded-xl border bg-background/60 py-1 text-center outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring", n > 0 && "border-primary bg-primary/10")}>
              <span className="block text-[11px] font-semibold text-muted-foreground">{short}</span>
              <span className={cn("text-base font-bold tabular-nums", now < base && "text-rose-600 dark:text-rose-400")}>d{now}</span>
              {now !== base && <span className="ml-1 text-[11px] text-muted-foreground line-through">d{base}</span>}
              {n === 2 && <span className="absolute right-1 top-1 rounded bg-primary px-1 text-[10px] font-bold text-primary-foreground">×2</span>}
            </button>
          );
        })}
      </div>
      {pick.length > 0 && (
        <div className="flex items-center gap-2">
          <Button size="sm" className="flex-1" disabled={pick.length < 2} onClick={() => { onRoll(pick[0], pick[1]); setPick([]); }}>
            <Dices /> {pick.length < 2 ? "Escolha mais um atributo" : `Rolar ${pick.map((k) => NPC_ATTRS.find((a) => a[0] === k)[1]).join(" + ")}`}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Limpar escolha" onClick={() => setPick([])}><X /></Button>
        </div>
      )}
    </div>
  );
}
