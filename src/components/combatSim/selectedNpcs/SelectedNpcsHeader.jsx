import React from "react";
import { ListOrdered, RotateCcw, Zap } from "lucide-react";
import ActionTypes from "../ActionTypes";
import { useCombatView } from "@/lib/combatView";
import { Button } from "@/components/ui/button";
import DifficultyMeter from "../DifficultyMeter";
import { calcInit } from "../../../libs/npcs";

/** Topo da ordem do combate: contagem, maior iniciativa e atalhos. */
export default function SelectedNpcsHeader({ selectedNPCs, isMobile, onNotesClick, onClockClick, handleResetTurns, pcs, tools, info }) {
  const view = useCombatView();
  const alive = selectedNPCs.filter((n) => n.id);
  const highestInit = alive.length ? Math.max(...alive.map((n) => calcInit(n))) : 0;
  const down = alive.filter((n) => (n.combatStats?.currentHp ?? 1) <= 0).length;
  return (
    <div className="tw flex flex-wrap items-center gap-2 border-b pb-2.5">
      <ListOrdered className="size-4 text-primary" />
      <p className="text-sm font-semibold">Ordem do combate</p>
      <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">
        {alive.length + (pcs?.length || 0)}
        {down ? ` · ${down} caído${down > 1 ? "s" : ""}` : ""}
      </span>
      {alive.length > 0 && view.initiative && (
        <span className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold" title="Maior iniciativa entre os NPCs">
          <Zap className="size-3 text-amber-500" /> Iniciativa {highestInit}
        </span>
      )}
      {alive.length > 0 && view.difficulty && <DifficultyMeter npcs={alive} pcs={pcs} />}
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
