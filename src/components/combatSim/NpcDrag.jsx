import React, { useEffect, useRef, useState } from "react";
import { DROP_ANIMATION } from "@/lib/motion";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { Plus, Skull } from "lucide-react";

const EDGE = 48; // perto da borda da lista, ela rola sozinha

/**
 * Onde a ficha entraria se fosse solta agora: o grupo sob o ponteiro (`[data-side]`).
 * Dentro da ordem do combate mas fora de um grupo, entra no grupo de sempre (group null).
 */
function spotAt({ x, y }) {
  const zone = document.querySelector("[data-npc-drop]");
  const box = zone?.getBoundingClientRect();
  if (!box || x < box.left || x > box.right || y < box.top || y > box.bottom) return null;
  // Com a HUD, o alvo é o mapa inteiro: solta no ponto exato.
  if ("mapDrop" in zone.dataset) return { box: { left: box.left, top: box.top, width: box.width, height: box.height }, group: null, map: true, x, y };
  const rect = (r) => ({ left: r.left, top: r.top, width: r.width, height: r.height });
  const side = [...zone.querySelectorAll("[data-side]")].find((el) => {
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom + 24;
  });
  if (!side) return { box: rect(box), group: null };
  return { box: rect(side.getBoundingClientRect()), group: side.dataset.side, name: side.getAttribute("aria-label") };
}

/** Torna um item da lista de NPCs arrastável. Clicar nele continua adicionando. */
export function useNpcDrag(npc) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: `pick-${npc.id}`, data: { npc } });
  return { ref: setNodeRef, dragging: isDragging, handlers: listeners };
}

/** Torna um personagem da aba Jogadores arrastável (`pc`: { id, name, img, groupId }). */
export function usePcDrag(pc) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: `pick-pc-${pc.id}`, data: { pc } });
  return { ref: setNodeRef, dragging: isDragging, handlers: listeners };
}

/** Torna arrastável quem já está no combate e ainda não está no mapa (`t`: { key, name, img }). */
export function useTokenDrag(t) {
  const { listeners, setNodeRef, isDragging } = useDraggable({ id: `tray-${t.key}`, data: { token: t } });
  return { ref: setNodeRef, dragging: isDragging, handlers: listeners };
}

/**
 * Arrastar um NPC ou um personagem da lateral para o combate. Envolve a lateral e a
 * ordem do combate, que leva `data-npc-drop`. onDrop({ npc } | { pc }, grupo): solto
 * sobre um grupo, entra nele; no resto da ordem, no grupo de sempre (grupo null).
 * Com a HUD, o alvo é o mapa (`data-map-drop`): onDrop recebe também o ponto ({ x, y } da tela), e `{ token }` pode vir da bandeja.
 */
export default function NpcDrag({ onDrop, children }) {
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 6 } }), useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }));
  const [item, setItem] = useState(null); // { npc } ou { pc }
  const npc = item && (item.npc || item.pc || item.token);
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
    if (to && (to.map || !item.token)) onDrop(item, to.group, to.map ? { x: to.x, y: to.y } : null);
    setItem(null);
    setSpot(null);
    pointer.current = null;
  };
  return (
    <DndContext sensors={sensors} autoScroll={false} onDragStart={({ active }) => setItem(active.data.current?.npc ? { npc: active.data.current.npc } : active.data.current?.pc ? { pc: active.data.current.pc } : active.data.current?.token ? { token: active.data.current.token } : null)} onDragCancel={() => finish(false)} onDragEnd={() => finish(true)}>
      {children}
      {npc &&
        createPortal(
          <div className="tw">
            {spot && <div aria-hidden className="pointer-events-none fixed z-[1190] rounded-2xl border-2 border-dashed border-primary bg-primary/5" style={spot.box} />}
            <DragOverlay dropAnimation={spot ? null : DROP_ANIMATION} zIndex={1200}>
              <div className="flex cursor-grabbing items-center gap-2 rounded-xl border border-primary bg-card p-1.5 text-card-foreground shadow-xl">
                <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {npc.imgurl || npc.img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl || npc.img}")` }} /> : item.pc ? <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">{(npc.name || "?").slice(0, 2).toUpperCase()}</span> : <span className="grid size-full place-items-center text-muted-foreground/60"><Skull className="size-4" /></span>}
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm font-semibold">{npc.name || "Sem nome"}</b>
                  <span className="block truncate text-[0.6875rem] text-muted-foreground">{spot ? (spot.map ? "Solte onde ele entra no mapa" : spot.name ? `Solte para entrar em ${spot.name}` : "Solte para entrar na luta") : document.querySelector("[data-map-drop]") ? "Leve até o mapa" : "Leve até um grupo da ordem do combate"}</span>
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
