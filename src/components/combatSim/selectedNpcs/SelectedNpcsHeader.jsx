import React from "react";
import { ListOrdered, RotateCcw, Zap } from "lucide-react";
import ActionTypes from "../ActionTypes";
import { useCombatView } from "@/lib/combatView";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import DifficultyMeter from "../DifficultyMeter";
import { calcInit } from "../../../libs/npcs";

/** Topo da ordem do combate: contagem, maior iniciativa e atalhos. */
export default function SelectedNpcsHeader({ selectedNPCs, foes, allies = [], isMobile, onNotesClick, onClockClick, handleResetTurns, pcs, tools, info }) {
  const view = useCombatView();
  const alive = selectedNPCs.filter((n) => n.id);
  // Iniciativa e dificuldade olham só os adversários (NPCs fora do lado dos jogadores).
  const enemies = foes ?? alive;
  const highestInit = enemies.length ? Math.max(...enemies.map((n) => calcInit(n))) : 0;
  const down = alive.filter((n) => (n.combatStats?.currentHp ?? 1) <= 0).length;
  return (
    <div className="tw flex flex-wrap items-center gap-2 border-b pb-2.5">
      <ListOrdered className="size-4 text-primary" />
      <p className="text-sm font-semibold">Ordem do combate</p>
      <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">
        {alive.length + (pcs?.length || 0)}
        {down ? ` · ${down} caído${down > 1 ? "s" : ""}` : ""}
      </span>
      {enemies.length > 0 && view.initiative && (
        <Popover>
          <PopoverTrigger asChild>
            <button type="button" aria-label={`Iniciativa ${highestInit}: ver a de cada NPC`} className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <Zap className="size-3 text-amber-500" /> Iniciativa {highestInit}
            </button>
          </PopoverTrigger>
          <PopoverContent align="start" className="tw flex w-72 flex-col gap-2.5 p-3 text-sm">
            <p className="m-0 flex items-center gap-1.5 font-semibold"><Zap className="size-4 text-amber-500" /> Iniciativa dos NPCs</p>
            <ul className="m-0 flex max-h-60 list-none flex-col gap-1 overflow-y-auto p-0">
              {enemies
                .map((n) => [n, calcInit(n)])
                .sort((a, b) => b[1] - a[1])
                .map(([n, v], i) => (
                  <li key={n.combatId || n.id + i} className="flex items-center gap-2 rounded-md px-1.5 py-1 odd:bg-muted/50">
                    <span className="min-w-0 flex-1 truncate" title={n.name}>{n.name}</span>
                    {v === highestInit && <span className="shrink-0 rounded bg-amber-500/15 px-1 text-[0.625rem] font-semibold text-amber-700 dark:text-amber-300">maior</span>}
                    <span className="w-6 shrink-0 text-right font-semibold tabular-nums">{v}</span>
                  </li>
                ))}
            </ul>
            <p className="m-0 text-xs text-muted-foreground">No começo do conflito, os jogadores fazem um teste em grupo de Iniciativa contra a maior Iniciativa entre os adversários: se igualarem ou passarem, escolhem quem começa.</p>
          </PopoverContent>
        </Popover>
      )}
      {enemies.length > 0 && view.difficulty && <DifficultyMeter npcs={enemies} allies={allies} pcs={pcs} />}
      {info}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
        {/* Anotações e relógios ficam na lateral e na barra de baixo. */}
        {view.actionTypes && <ActionTypes isMobile={isMobile} />}
        <Button size="sm" variant="outline" onClick={handleResetTurns} title="Avança a rodada e limpa os turnos de todos">
          <RotateCcw /> {!isMobile && "Nova rodada"}
        </Button>
        {tools}
      </div>
    </div>
  );
}
