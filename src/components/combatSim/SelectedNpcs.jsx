import React, { useMemo } from "react";
import { rubberbandListY } from "@/lib/motion";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Skull, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useGroups } from "@local-db/groups";
import NpcListItem from "./selectedNpcs/NpcListItem";
import SelectedNpcsHeader from "./selectedNpcs/SelectedNpcsHeader";
import AddParty from "./order/AddParty";
import PartyRow from "./order/PartyRow";

/** Lista que se reordena arrastando, dentro de um lado só. */
function SortList({ ids, onSort, children }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} modifiers={[rubberbandListY]} onDragEnd={({ active, over }) => over && active.id !== over.id && onSort(ids.indexOf(active.id), ids.indexOf(over.id))}>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="m-0 flex flex-col gap-2 p-0">{children}</ul>
      </SortableContext>
    </DndContext>
  );
}

const SIDE = {
  pc: { title: "Jogadores", icon: Users, text: "text-emerald-700 dark:text-emerald-300", on: "border-emerald-500/60 bg-emerald-500/5" },
  npc: { title: "Adversários", icon: Skull, text: "text-rose-700 dark:text-rose-300", on: "border-rose-500/50 bg-rose-500/5" },
};

/** Um lado do combate: nome, turnos da rodada e quem luta por ele. */
function Side({ side, round, extra, children }) {
  const { title, icon: Icon, text, on } = SIDE[side];
  const total = round.taken[side] + round.left[side];
  const active = round.side === side;
  return (
    <section aria-label={title} data-side={side} className={cn("flex min-w-0 flex-col gap-2 rounded-2xl border p-2 transition-colors", active ? on : "border-transparent bg-muted/30")}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1 px-1">
        <h3 className={cn("m-0 flex items-center gap-1.5 text-sm font-semibold", text)}><Icon className="size-4" /> {title}</h3>
        {total > 0 && <span className="rounded-md bg-background px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground" title="Turnos feitos nesta rodada">Turnos {round.taken[side]}/{total}</span>}
        {active && <span className={cn("text-[0.6875rem] font-bold", text)}>É a vez deles</span>}
        {extra && <span className="ml-auto">{extra}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * Ordem do combate: jogadores e adversários, cada lado com os seus turnos. No
 * Fabula os lados alternam, e quem age dentro de cada um é a mesa que decide.
 */
export default function SelectedNpcs({
  npcs, selectedId, isMobile, useDragAndDrop = true, onOpen, onSort, onRemove, onTurns, onStat, onNewRound, onClocks, onNotes, live, onToggleHidden, onPhase, turn, onTurnOf, pcs, hitTypes,
  party = [], first, skipped = [], round, readOnly, pcLive, onParty, onBase, onPcTurn, onOpenSheet, pickedPc, onPickPc, orient = "auto", tools, onAddParty, top, info,
}) {
  const { groups } = useGroups();
  const mastered = useMemo(() => (groups || []).filter((g) => g.isOwner), [groups]);
  const moveNpc = (id, step) => {
    const i = npcs.findIndex((n) => n.combatId === id);
    if (i + step >= 0 && i + step < npcs.length) onSort(arrayMove(npcs, i, i + step));
  };
  // Com a lateral do combate, o botão abre a aba Jogadores dela; sem ela, a janelinha de sempre.
  const add = !readOnly && mastered.length > 0 && (onAddParty ? (
    <Button size="sm" variant="outline" className="h-7" onClick={onAddParty}><UserPlus className="size-3.5" /> Adicionar da mesa</Button>
  ) : <AddParty party={party} mastered={mastered} onChange={onParty} />);

  const players = (party.length > 0 || !readOnly) && (
    <Side key="pc" side="pc" round={round} extra={add}>
      {party.length ? (
        <SortList ids={party.map((m) => m.id)} onSort={(a, b) => onParty(arrayMove(party, a, b))}>
          {party.map((m, i) => (
            <PartyRow
              key={m.id}
              member={m}
              index={i}
              count={party.length}
              readOnly={readOnly}
              drag={useDragAndDrop}
              onTheClock={turn?.pc === m.id}
              skipped={skipped.includes(m.id)}
              live={pcLive && m.groupId === pcLive.groupId ? { state: pcLive.states[m.id], hit: pcLive.hits.filter((h) => h.charId === m.id && h.status !== "cancelled").at(-1), onHit: () => pcLive.onHit(m.id), onCancel: pcLive.onCancel } : null}
              onBase={onBase}
              onTurn={() => onPcTurn(m.id)}
              onActed={() => onParty(party.map((x) => (x.id === m.id ? { ...x, acted: !x.acted } : x)))}
              onMove={(step) => onParty(arrayMove(party, i, i + step))}
              onRemove={() => onParty(party.filter((x) => x.id !== m.id))}
              onOpenSheet={() => onOpenSheet(m.id)}
              picked={pickedPc === m.id}
              onPick={onPickPc ? () => onPickPc(m.id) : null}
            />
          ))}
        </SortList>
      ) : (
        <p className="m-0 px-1 pb-1 text-xs text-muted-foreground">
          {mastered.length ? "Adicione os personagens da sua mesa para ver PV, PM, PI e os turnos deles junto dos NPCs." : "Para trazer jogadores, você precisa ser o mestre de uma mesa (página Mesas)."}
        </p>
      )}
    </Side>
  );
  const enemies = (
    <Side key="npc" side="npc" round={round}>
      {npcs.length ? (
        <SortList ids={npcs.map((n) => n.combatId)} onSort={(a, b) => onSort(arrayMove(npcs, a, b))}>
          {npcs.map((npc, index) => (
            <NpcListItem
              key={npc.combatId}
              npc={npc}
              index={index}
              selectedNpcID={selectedId}
              handleListItemClick={(_e, id) => onOpen(id)}
              handleUpdateNpcTurns={onTurns}
              handleMoveUp={(id) => moveNpc(id, -1)}
              handleMoveDown={(id) => moveNpc(id, 1)}
              handleRemoveNPC={onRemove}
              isMobile={isMobile}
              handleHpMpClick={onStat}
              selectedNPCs={npcs}
              useDragAndDrop={useDragAndDrop}
              live={live}
              onToggleHidden={onToggleHidden}
              onPhase={onPhase}
              onTheClock={turn?.npc === npc.combatId}
              skipped={skipped.includes(npc.combatId)}
              onTurnOf={onTurnOf}
              hitTypes={hitTypes}
            />
          ))}
        </SortList>
      ) : (
        <div className="flex flex-col items-center justify-center gap-1 px-6 py-8 text-center">
          <p className="m-0 text-sm font-semibold">Nenhum NPC no encontro</p>
          <p className="m-0 max-w-xs text-sm text-muted-foreground">{isMobile ? "Toque em Adicionar NPCs para escolher quem entra na luta." : "Clique ou arraste da lista ao lado quem entra na luta."}</p>
        </div>
      )}
    </Side>
  );
  return (
    <>
      <SelectedNpcsHeader selectedNPCs={npcs} isMobile={isMobile} onNotesClick={onNotes} onClockClick={onClocks} handleResetTurns={onNewRound} pcs={pcs} tools={tools} info={info} />
      {top}
      <div data-npc-scroll className="tw @container min-h-0 flex-1 overflow-y-auto pt-2">
        {/* Quem começa a rodada vem primeiro. Com espaço e jogadores na luta, os lados ficam frente a frente. */}
        {/* Vertical: um lado embaixo do outro; horizontal: lado a lado; automático: decide pela largura do painel. */}
        <div className={cn("grid grid-cols-1 items-start gap-2", party.length > 0 && (orient === "h" ? "grid-cols-2" : orient === "auto" && "@3xl:grid-cols-2"))}>{first === "npc" ? [enemies, players] : [players, enemies]}</div>
      </div>
    </>
  );
}
