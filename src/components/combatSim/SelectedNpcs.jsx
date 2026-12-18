import React from "react";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Swords } from "lucide-react";
import NpcListItem from "./selectedNpcs/NpcListItem";
import SelectedNpcsHeader from "./selectedNpcs/SelectedNpcsHeader";

/** NPCs do encontro, na ordem em que agem. */
export default function SelectedNpcs({ npcs, selectedId, isMobile, useDragAndDrop = true, onOpen, onSort, onRemove, onTurns, onStat, onNewRound, onClocks, onNotes, live, onToggleHidden, turn, onTurnOf, pcs, hitTypes }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const at = (id) => npcs.findIndex((n) => n.combatId === id);
  const move = (id, step) => {
    const i = at(id);
    if (i + step >= 0 && i + step < npcs.length) onSort(arrayMove(npcs, i, i + step));
  };
  return (
    <>
      <SelectedNpcsHeader selectedNPCs={npcs} isMobile={isMobile} onNotesClick={onNotes} onClockClick={onClocks} handleResetTurns={onNewRound} pcs={pcs} />
      <div className="tw min-h-0 flex-1 overflow-y-auto pt-2">
        {!npcs.length ? (
          <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 px-6 py-8 text-center">
            <span className="grid size-12 place-items-center rounded-full bg-muted text-muted-foreground"><Swords className="size-6" /></span>
            <p className="m-0 text-sm font-semibold">Nenhum NPC no encontro</p>
            <p className="m-0 max-w-xs text-sm text-muted-foreground">{isMobile ? "Toque em Adicionar NPCs para escolher quem entra na luta." : "Escolha na lista ao lado quem entra na luta."}</p>
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={({ active, over }) => over && active.id !== over.id && onSort(arrayMove(npcs, at(active.id), at(over.id)))}>
            <SortableContext items={npcs.map((n) => n.combatId)} strategy={verticalListSortingStrategy}>
              <ul className="m-0 flex flex-col gap-2 py-1">
                {npcs.map((npc, index) => (
                  <NpcListItem
                    key={npc.combatId}
                    npc={npc}
                    index={index}
                    selectedNpcID={selectedId}
                    handleListItemClick={(_e, id) => onOpen(id)}
                    handleUpdateNpcTurns={onTurns}
                    handleMoveUp={(id) => move(id, -1)}
                    handleMoveDown={(id) => move(id, 1)}
                    handleRemoveNPC={onRemove}
                    isMobile={isMobile}
                    handleHpMpClick={onStat}
                    selectedNPCs={npcs}
                    useDragAndDrop={useDragAndDrop}
                    live={live}
                    onToggleHidden={onToggleHidden}
                    onTheClock={turn === npc.combatId}
                    onTurnOf={onTurnOf}
                    hitTypes={hitTypes}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </>
  );
}
