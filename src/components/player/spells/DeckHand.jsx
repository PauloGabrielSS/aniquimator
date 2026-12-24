import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { playSfx } from "@/lib/sfx";

function Slot({ index, enabled, joining, hidden, children }) {
  const drag = useDraggable({ id: `c${index}` /* 0 seria lido como "sem id" */, disabled: !enabled });
  return (
    <div
      ref={drag.setNodeRef}
      data-drop={`card:${index}`}
      {...(enabled ? drag.listeners : {})}
      onContextMenu={enabled ? (e) => e.preventDefault() : undefined /* segurar no celular não abre o menu */}
      className={cn(
        "rounded-[9px] transition-opacity",
        enabled && "cursor-grab select-none [-webkit-touch-callout:none]",
        hidden && "opacity-25",
        joining && "ring-4 ring-emerald-400 ring-offset-2 ring-offset-background"
      )}
    >
      {children}
    </div>
  );
}

/** Altura estimada do painel de ações, para decidir se ele cabe acima da mão. */
const PANEL_H = 132;

/**
 * Mão do Carteador: toque para selecionar, ou segure e arraste até uma ação.
 * Arrastar uma carta selecionada leva a seleção inteira. `actionsFor(i)`
 * devolve { drag: índices arrastados, zones: [{ id, icon, label, hint, tone,
 * disabled, run }] }; `onJoin(i, j)` junta uma carta à outra em que foi solta.
 */
export default function DeckHand({ count, enabled, renderCard, actionsFor, onJoin }) {
  const box = useRef(null);
  const [active, setActive] = useState(null); // índice da carta segurada
  const [over, setOver] = useState(null); // data-drop sob o ponteiro
  const [place, setPlace] = useState(null);
  const overRef = useRef(null);

  const plan = active == null ? null : actionsFor(active);
  // O dnd-kit pode chamar o fim do arraste com funções de um render anterior.
  const live = useRef({});
  live.current = { active, plan, onJoin };

  useEffect(() => {
    if (active == null) return undefined;
    const move = (e) => {
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      const hit = document
        .elementsFromPoint(pt.clientX, pt.clientY)
        .map((el) => el.closest("[data-drop]"))
        .find(Boolean);
      overRef.current = hit?.dataset.drop || null;
      setOver(overRef.current);
    };
    window.addEventListener("mousemove", move, true);
    window.addEventListener("touchmove", move, { capture: true, passive: true });
    return () => {
      window.removeEventListener("mousemove", move, true);
      window.removeEventListener("touchmove", move, true);
    };
  }, [active]);

  const start = ({ active: a }) => {
    const r = box.current.getBoundingClientRect();
    const above = r.top - PANEL_H - 8 >= 8;
    const width = Math.min(Math.max(r.width, 300), window.innerWidth - 16);
    const left = Math.min(Math.max(8, r.left), window.innerWidth - width - 8);
    setPlace(above ? { left, width, bottom: window.innerHeight - r.top + 8 } : { left, width, top: Math.min(r.bottom + 8, window.innerHeight - PANEL_H - 8) });
    overRef.current = null;
    setOver(null);
    setActive(Number(a.id.slice(1)));
    playSfx("card");
  };
  const finish = () => {
    setActive(null);
    setOver(null);
  };
  const end = () => {
    const target = overRef.current;
    const { active: from, plan: current, onJoin: joinCards } = live.current;
    finish();
    if (!target || !current) return;
    if (target.startsWith("card:")) {
      const j = Number(target.slice(5));
      if (!current.drag.includes(j)) joinCards(from, j);
      return;
    }
    const zone = current.zones.find((z) => z.id === target);
    if (zone && !zone.disabled) zone.run();
  };

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 12 } })
  );

  return (
    <DndContext sensors={sensors} autoScroll={false} onDragStart={start} onDragCancel={finish} onDragEnd={end}>
      <div ref={box} className="flex flex-wrap gap-2 pt-3">
        {Array.from({ length: count }, (_, i) => (
          <Slot key={i} index={i} enabled={enabled} hidden={plan?.drag.includes(i)} joining={over === `card:${i}` && plan && !plan.drag.includes(i)}>
            {renderCard(i)}
          </Slot>
        ))}
      </div>
      {createPortal(
        <div className="tw">
          {plan && place && (
            <div data-slot="deck-actions" className="fixed z-[1250] flex flex-wrap gap-2 rounded-2xl border bg-card/95 p-2 text-foreground shadow-2xl backdrop-blur" style={place}>
              {plan.zones.map((z) => {
                const on = over === z.id;
                return (
                  <div
                    key={z.id}
                    data-drop={z.id}
                    aria-disabled={!!z.disabled}
                    className={cn(
                      "flex min-h-24 min-w-24 flex-1 basis-24 flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-dashed p-2 text-center transition",
                      z.tone === "use" && "border-emerald-500/60 bg-emerald-500/10",
                      z.tone === "danger" && "border-red-500/50 bg-red-500/10",
                      !z.tone && "border-primary/50 bg-primary/5",
                      z.disabled && "opacity-45",
                      on && !z.disabled && "scale-[1.03] border-solid shadow-lg",
                      on && !z.disabled && z.tone === "use" && "bg-emerald-500/30",
                      on && !z.disabled && z.tone === "danger" && "bg-red-500/30",
                      on && !z.disabled && !z.tone && "bg-primary/25"
                    )}
                  >
                    <span className="text-xl leading-none [&_svg]:size-5">{z.icon}</span>
                    <span className="text-sm font-bold leading-tight">{z.label}</span>
                    <span className="line-clamp-3 text-[0.6875rem] leading-snug text-muted-foreground">{z.hint}</span>
                  </div>
                );
              })}
            </div>
          )}
          {/* pointer-events-none: a carta flutuante é um botão desativado e engoliria o soltar do mouse */}
          <DragOverlay dropAnimation={null} zIndex={1300}>
            {plan ? (
              <div className={cn("pointer-events-none relative transition duration-150", over && "scale-75 opacity-80")}>
                {plan.drag.map((i, k) => (
                  <div key={i} className={k ? "absolute inset-0" : ""} style={{ transform: `translateX(${k * 16}px) rotate(${(k - (plan.drag.length - 1) / 2) * 5}deg)` }}>
                    {renderCard(i, true)}
                  </div>
                ))}
              </div>
            ) : null}
          </DragOverlay>
        </div>,
        document.body
      )}
    </DndContext>
  );
}
