import React from "react";
import { SORT_TRANSITION } from "@/lib/motion";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, TouchSensor, useSensor, useSensors } from "@dnd-kit/core";
import { arrayMove, horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Blocos que o mestre arrasta para mudar de lugar (só com "Organizar" ligado). Desligado, só desenha os blocos na ordem.
 * `items` = [{ id, label, node, className? }]; `onOrder(ids)` recebe a ordem nova.
 */
export default function ArrangeBlocks({ items, arranging, onOrder, horizontal, className, style }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  if (!items.length) return null;
  if (!arranging) {
    return (
      <div className={className} style={style}>
        {items.map((it) => (
          <React.Fragment key={it.id}>{it.node}</React.Fragment>
        ))}
      </div>
    );
  }
  const ids = items.map((it) => it.id);
  const end = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    onOrder(arrayMove(ids, ids.indexOf(active.id), ids.indexOf(over.id)));
  };
  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>
      <SortableContext items={ids} strategy={horizontal ? horizontalListSortingStrategy : verticalListSortingStrategy}>
        <div className={className} style={style}>
          {items.map((it) => (
            <Block key={it.id} item={it} />
          ))}
        </div>
      </SortableContext>
    </DndContext>
  );
}

function Block({ item }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id, transition: SORT_TRANSITION });
  return (
    <div
      ref={setNodeRef}
      style={{ ...item.style, transform: CSS.Translate.toString(transform), transition }}
      className={cn("relative rounded-2xl outline-2 outline-dashed outline-offset-2 outline-primary/50", isDragging && "z-30 opacity-80 shadow-2xl", item.className)}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        aria-label={`Arrastar: ${item.label}`}
        className="absolute left-1/2 top-1 z-40 flex -translate-x-1/2 cursor-grab touch-none items-center gap-1 rounded-full border bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground shadow-md active:cursor-grabbing"
      >
        <GripVertical className="size-3.5" /> {item.label}
      </button>
      <div className="pointer-events-none h-full select-none">{item.node}</div>
    </div>
  );
}
