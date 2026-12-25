import React from "react";
import { Dices, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NPC_ATTRS, npcDie, npcDieOver, overText } from "../../../libs/combat";
import DieBoosts from "../../npc/DieBoosts";
import FreeDie from "./FreeDie";
import { ModStepper } from "../../player/playerSheet/AttributeRoller";

/** Atributos atuais. Toque em dois (ou duas vezes no mesmo) e role um teste. A escolha fica no painel, porque a ficha também a muda. */
export default function AttributeBar({ npc, pick, onTap, onClear, mod, onMod, onRoll, onDice, addLog }) {
  return (
    <div className="shrink-0 space-y-2 border-t pt-2.5">
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Atributos: toque em dois para um teste">
        {NPC_ATTRS.map(([k, short]) => {
          const now = npcDie(npc, k);
          const base = npc.attributes?.[k] || 6;
          const n = pick.filter((x) => x === k).length;
          return (
            <button key={k} type="button" aria-pressed={n > 0} aria-label={`${short}, d${now}`} onClick={() => onTap(k)} className={cn("relative rounded-xl border bg-background/60 py-1 text-center outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring", n > 0 && "border-primary bg-primary/10")}>
              <span className="block text-[0.6875rem] font-semibold text-muted-foreground">{short}</span>
              <span className={cn("text-base font-bold tabular-nums", now < base && "text-rose-700 dark:text-rose-400", now > base && "text-emerald-700 dark:text-emerald-400")}>
                d{now}
                {npcDieOver(npc, k) !== 0 && <sup className={cn("ml-px text-[0.625rem]", npcDieOver(npc, k) > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")} title="Passos além do limite (d6 a d12)">{overText(npcDieOver(npc, k))}</sup>}
              </span>
              {now !== base && <span className="ml-1 text-[0.6875rem] text-muted-foreground line-through">d{base}</span>}
              {n === 2 && <span className="absolute right-1 top-1 rounded bg-primary px-1 text-[0.625rem] font-bold text-primary-foreground">×2</span>}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-2">
        {onDice && <DieBoosts value={npc.combatStats?.dice} onChange={onDice} className="min-w-0 flex-1" />}
        <FreeDie name={npc.name || "NPC"} addLog={addLog} />
      </div>
      {pick.length > 0 && (
        <div className="flex items-center gap-2">
          <ModStepper value={mod} onChange={onMod} />
          <Button size="sm" className="min-w-0 flex-1" disabled={pick.length < 2} onClick={onRoll}>
            <Dices /> {pick.length < 2 ? "Escolha mais um" : `Rolar ${pick.map((k) => NPC_ATTRS.find((a) => a[0] === k)[1]).join(" + ")}`}
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label="Limpar escolha" onClick={onClear}><X /></Button>
        </div>
      )}
    </div>
  );
}
