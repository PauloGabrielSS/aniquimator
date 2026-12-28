import React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { filledOf, findMoveClock, moveClock } from "../../libs/npcClocks";
import { ClockPie } from "./CombatSimClocks";

const btn = "grid size-8 place-items-center rounded-full outline-none transition-[background-color,transform] duration-150 hover:bg-accent active:scale-95 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-35";

/**
 * Reloginho de um feitiço ou de uma ação do NPC: − volta uma seção, + avança (tocar nas fatias também).
 * `moves`: os relógios do combate; sem ele (fora do combate ou só leitura) mostra o relógio parado.
 */
export default function MoveClock({ npc, it, id, moves, className }) {
  const want = moveClock(it);
  if (!want) return null;
  const clock = moves ? findMoveClock(moves.clocks, id) : null;
  const sections = clock?.sections || want.sections;
  const round = clock ? Number(clock.auto?.round) || 0 : want.round;
  const n = filledOf(clock);
  const full = n >= sections;
  const name = it.name || "ação";
  const perRound = round ? `+${round} por rodada` : "";
  if (!moves?.fill)
    return (
      <span className={cn("inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground", className)}>
        <ClockPie sections={sections} filled={n} className="size-6" label="" /> {moves ? `${n} de ${sections}` : `Relógio de ${sections}`}{perRound && ` · ${perRound}`}
      </span>
    );
  const step = (d) => moves.fill(npc, id, it, d);
  return (
    <span role="group" aria-label={`Relógio de ${name}`} className={cn("inline-flex max-w-full items-center gap-1 rounded-full border p-0.5 pr-3 text-xs", full ? "border-emerald-500/60 bg-emerald-500/10" : "bg-background/70", className)}>
      <button type="button" disabled={!n} aria-label={`Voltar uma seção do relógio de ${name}`} title="Voltar uma seção" onClick={() => step(-1)} className={btn}><Minus className="size-3.5" /></button>
      <button type="button" disabled={full} tabIndex={-1} aria-hidden="true" title="Avançar uma seção" onClick={() => step(1)} className="rounded-full disabled:cursor-default"><ClockPie sections={sections} filled={n} className="size-8" label="" /></button>
      <button type="button" disabled={full} aria-label={`Avançar uma seção do relógio de ${name}`} title="Avançar uma seção" onClick={() => step(1)} className={btn}><Plus className="size-3.5" /></button>
      <span role="status" className="min-w-0 tabular-nums"><b>{n}/{sections}</b> <span className={full ? "font-medium text-emerald-700 dark:text-emerald-400" : "text-muted-foreground"}>{full ? "pronto" : perRound}</span></span>
    </span>
  );
}
