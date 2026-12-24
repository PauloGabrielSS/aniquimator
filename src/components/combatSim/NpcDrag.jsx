import React, { useEffect, useRef, useState } from "react";
import { DROP_ANIMATION } from "@/lib/motion";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { Plus, Skull } from "lucide-react";

const EDGE = 48; // perto da borda da lista, ela rola sozinha
const rows = (zone) => [...zone.querySelectorAll('[data-side="npc"] > ul > li')];

/** Onde o NPC entraria se fosse solto agora: posição na lista e a linha que mostra isso. */
function spotAt({ x, y }) {
  const zone = document.querySelector("[data-npc-drop]");
  const box = zone?.getBoundingClientRect();
  if (!box || x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
  const spot = { box: { left: box.left, top: box.top, width: box.width, height: box.height }, at: null, line: null };
  const side = zone.querySelector('[data-side="npc"]')?.getBoundingClientRect();
  const list = rows(zone).map((li) => li.getBoundingClientRect());
  // Fora do quadro dos adversários, entra no fim.
  if (!side || !list.length || x < side.left || x > side.right || y < side.top || y > side.bottom + 24) return spot;
  const i = list.findIndex((r) => y < r.top + r.height / 2);
  const at = i < 0 ? list.length : i;
  const top = at < list.length ? list[at].top - 5 : list.at(-1).bottom + 3;
  const visible = zone.querySelector("[data-npc-scroll]")?.getBoundingClientRect() || box;
  return { ...spot, at, line: top >= visible.top - 6 && top <= visible.bottom ? { left: list[0].left, width: list[0].width, top } : null };
}

/** Torna um item da lista de NPCs arrastável. Clicar nele continua adicionando. */
export function useNpcDrag(npc) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: `pick-${npc.id}`, data: { npc } });
  return { ref: setNodeRef, dragging: isDragging, handlers: listeners };
}

/**
 * Arrastar um NPC da lista para o combate. Envolve a lista e a ordem do combate,
 * que leva `data-npc-drop`. onDrop(idDoNpc, posição): sem posição, entra no fim.
 */
export default function NpcDrag({ onDrop, children }) {
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const [npc, setNpc] = useState(null);
  const [spot, setSpot] = useState(null);
  const pointer = useRef(null);
  useEffect(() => {
    if (!npc) return undefined;
    const track = (e) => {
      const p = e.touches?.[0] || e;
      pointer.current = { x: p.clientX, y: p.clientY };
      setSpot(spotAt(pointer.current));
    };
    let frame = 0;
    const scroll = () => {
      const el = document.querySelector("[data-npc-scroll]");
      const p = pointer.current;
      const r = el?.getBoundingClientRect();
      if (r && p && p.x > r.left && p.x < r.right && p.y > r.top - EDGE && p.y < r.bottom + EDGE) {
        const before = el.scrollTop;
        if (p.y < r.top + EDGE) el.scrollTop -= 7;
        else if (p.y > r.bottom - EDGE) el.scrollTop += 7;
        if (el.scrollTop !== before) setSpot(spotAt(p));
      }
      frame = requestAnimationFrame(scroll);
    };
    window.addEventListener("mousemove", track, true);
    window.addEventListener("touchmove", track, true);
    frame = requestAnimationFrame(scroll);
    return () => {
      window.removeEventListener("mousemove", track, true);
      window.removeEventListener("touchmove", track, true);
      cancelAnimationFrame(frame);
    };
  }, [npc]);
  const finish = (drop) => {
    const to = drop && pointer.current && spotAt(pointer.current);
    if (to) onDrop(npc.id, to.at ?? undefined);
    setNpc(null);
    setSpot(null);
    pointer.current = null;
  };
  return (
    <DndContext sensors={sensors} autoScroll={false} onDragStart={({ active }) => setNpc(active.data.current?.npc || null)} onDragCancel={() => finish(false)} onDragEnd={() => finish(true)}>
      {children}
      {npc &&
        createPortal(
          <div className="tw">
            {spot && <div aria-hidden className="pointer-events-none fixed z-[1190] rounded-2xl border-2 border-dashed border-primary bg-primary/5" style={spot.box} />}
            {spot?.line && <div aria-hidden className="pointer-events-none fixed z-[1191] h-1 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" style={spot.line} />}
            <DragOverlay dropAnimation={spot ? null : DROP_ANIMATION} zIndex={1200}>
              <div className="flex cursor-grabbing items-center gap-2 rounded-xl border border-primary bg-card p-1.5 text-card-foreground shadow-xl">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {npc.imgurl ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl}")` }} /> : <span className="grid size-full place-items-center text-muted-foreground/60"><Skull className="size-4" /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold">{npc.name || "Sem nome"}</b>
                  <span className="block truncate text-[0.6875rem] text-muted-foreground">{spot ? (spot.at == null ? "Solte para entrar na luta" : `Solte para entrar na posição ${spot.at + 1}`) : "Leve até a ordem do combate"}</span>
                </span>
                {spot && <Plus className="mr-1 size-4 shrink-0 text-primary" />}
              </div>
            </DragOverlay>
          </div>,
          document.body
        )}
    </DndContext>
  );
}
