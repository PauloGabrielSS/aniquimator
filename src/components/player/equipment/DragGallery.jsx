import React, { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, closestCenter, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { cn } from "@/lib/utils";

const GAP = 8;

// O cartão inteiro serve para arrastar, inclusive sobre os botões: um clique
// sem mover continua sendo clique. Só campos e a chave de equipar ficam de fora.
const canDrag = (target) => !target?.closest?.("input, textarea, select, label, [role=switch]");

class CardMouseSensor extends MouseSensor {
  static activators = [{ eventName: "onMouseDown", handler: ({ nativeEvent: e }) => e.button === 0 && canDrag(e.target) }];
}
class CardTouchSensor extends TouchSensor {
  static activators = [{ eventName: "onTouchStart", handler: ({ nativeEvent: e }) => e.touches.length === 1 && canDrag(e.target) }];
}

const collision = (args) => {
  const hit = pointerWithin(args);
  return hit.length ? hit : closestCenter(args);
};

function Cell({ id, masonry, enabled, children }) {
  const inner = useRef(null);
  const [span, setSpan] = useState(null);
  const drag = useDraggable({ id, disabled: !enabled });
  const drop = useDroppable({ id, disabled: !enabled });

  // Galeria: cada cartão ocupa só a própria altura (em linhas de 1px), então o
  // próximo sobe para o espaço livre da coluna mais curta.
  useLayoutEffect(() => {
    const el = inner.current;
    if (!masonry || !el) return undefined;
    const measure = () => setSpan(el.offsetHeight + GAP);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [masonry]);

  return (
    <div
      ref={(el) => {
        drag.setNodeRef(el);
        drop.setNodeRef(el);
      }}
      {...(enabled ? drag.listeners : {})}
      onDragStart={enabled ? (e) => e.preventDefault() : undefined /* links e imagens não usam o arraste do navegador */}
      className={cn("min-w-0 rounded-xl", enabled && "cursor-grab select-none [-webkit-touch-callout:none]", drag.isDragging && "opacity-30")}
      style={masonry && span ? { gridRowEnd: `span ${span}` } : undefined}
    >
      <div ref={inner} className={cn("rounded-xl", drop.isOver && !drag.isDragging && "ring-2 ring-primary ring-offset-2 ring-offset-background")}>
        {children}
      </div>
    </div>
  );
}

/**
 * Itens em galeria (encaixados, sem buracos) ou lista. Com o mouse basta clicar e
 * mover; no toque, segurar um instante. Arrastar um item até outro coloca-o naquela posição: `onMove(chave, chaveDestino)`.
 */
export default function DragGallery({ ids, view, enabled, renderItem, onMove }) {
  const [active, setActive] = useState(null);
  const sensors = useSensors(
    useSensor(CardMouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(CardTouchSensor, { activationConstraint: { delay: 200, tolerance: 12 } })
  );
  const masonry = view !== "list";
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={(e) => setActive(e.active.id)}
      onDragCancel={() => setActive(null)}
      onDragEnd={({ active: a, over }) => {
        setActive(null);
        if (over && over.id !== a.id) onMove(a.id, over.id);
      }}
    >
      <div className={masonry ? "grid auto-rows-[1px] grid-cols-[repeat(auto-fill,minmax(min(280px,100%),1fr))] gap-x-2" : "flex flex-col gap-1.5"}>
        {ids.map((id) => (
          <Cell key={id} id={id} masonry={masonry} enabled={enabled}>
            {renderItem(id)}
          </Cell>
        ))}
      </div>
      {createPortal(
        <div className="tw">
          <DragOverlay dropAnimation={null}>
            {active && ids.includes(active) ? <div className="cursor-grabbing rounded-xl bg-background opacity-95 shadow-2xl">{renderItem(active)}</div> : null}
          </DragOverlay>
        </div>,
        document.body
      )}
    </DndContext>
  );
}
