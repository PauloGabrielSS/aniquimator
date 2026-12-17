import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { columnsFor, dropTarget, moveTo, placeItems } from "./galleryLayout";

const MIN_CARD = 280;

// O cartão inteiro serve para arrastar, inclusive sobre os botões: um clique
// sem mover continua sendo clique. Só campos e a chave de equipar ficam de fora.
const canDrag = (target) => !target?.closest?.("input, textarea, select, label, [role=switch]");

class CardMouseSensor extends MouseSensor {
  static activators = [{ eventName: "onMouseDown", handler: ({ nativeEvent: e }) => e.button === 0 && canDrag(e.target) }];
}
class CardTouchSensor extends TouchSensor {
  static activators = [{ eventName: "onTouchStart", handler: ({ nativeEvent: e }) => e.touches.length === 1 && canDrag(e.target) }];
}

function Cell({ id, enabled, onHeight, style, children }) {
  const ref = useRef(null);
  const drag = useDraggable({ id, disabled: !enabled });
  useLayoutEffect(() => {
    const el = ref.current;
    const measure = () => el.offsetHeight && onHeight(id, el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, onHeight]);
  return (
    <div
      ref={(el) => {
        ref.current = el;
        drag.setNodeRef(el);
      }}
      data-item={id}
      {...(enabled ? drag.listeners : {})}
      onDragStart={enabled ? (e) => e.preventDefault() : undefined /* links e imagens não usam o arraste do navegador */}
      className={cn("absolute rounded-xl", enabled && "cursor-grab select-none [-webkit-touch-callout:none]", drag.isDragging && "opacity-30")}
      style={style}
    >
      {children}
    </div>
  );
}

/**
 * Itens em galeria (colunas encaixadas) ou lista. Arrastar um item mostra uma
 * linha onde ele vai ficar: acima ou abaixo de qualquer outro, em qualquer
 * coluna. `items`: [{ id, columns }], com a coluna guardada por quantidade de
 * colunas. Ao soltar chama `onArrange(ids na nova ordem, n, coluna de cada id)`.
 */
export default function DragGallery({ items, view, enabled, renderItem, onArrange }) {
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState({});
  const [ready, setReady] = useState(false);
  const [active, setActive] = useState(null);
  const [target, setTarget] = useState(null);
  const live = useRef({});

  const gap = view === "list" ? 6 : 8;
  const n = view === "list" ? 1 : columnsFor(width, MIN_CARD, gap);
  const colW = Math.max(0, (width - gap * (n - 1)) / n);
  const { placed, height } = placeItems(items, n, heights, gap);
  live.current = { placed, n, colW, gap, active };

  const onHeight = React.useCallback((id, h) => setHeights((s) => (s[id] === h ? s : { ...s, [id]: h })), []);

  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => el.clientWidth && setWidth(el.clientWidth);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Só anima mudanças de posição depois da primeira montagem.
  useEffect(() => {
    const id = setTimeout(() => setReady(true), 60);
    return () => clearTimeout(id);
  }, []);

  // Acompanha o ponteiro (e a rolagem da página) para achar o ponto de encaixe.
  useEffect(() => {
    if (!active) return undefined;
    let last = null;
    const update = () => {
      if (!last || !box.current) return;
      const r = box.current.getBoundingClientRect();
      const { placed: p, n: cols, colW: w, gap: g } = live.current;
      const next = dropTarget(p, active, last.x - r.left, last.y - r.top, cols, w, g);
      live.current.target = next;
      setTarget((cur) => (cur && cur.col === next.col && cur.index === next.index ? cur : next));
    };
    const move = (e) => {
      const pt = e.touches ? e.touches[0] : e;
      if (!pt) return;
      last = { x: pt.clientX, y: pt.clientY };
      update();
    };
    window.addEventListener("mousemove", move, true);
    window.addEventListener("touchmove", move, { capture: true, passive: true });
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("mousemove", move, true);
      window.removeEventListener("touchmove", move, true);
      window.removeEventListener("scroll", update, true);
    };
  }, [active]);

  const targetRef = useRef(null);
  targetRef.current = target;
  const finish = () => {
    setActive(null);
    setTarget(null);
  };
  const drop = ({ active: a }) => {
    const t = targetRef.current;
    finish();
    if (!t) return;
    const { ids, columns } = moveTo(placed, a.id, t, n, gap);
    onArrange(ids, n, columns);
  };

  const sensors = useSensors(
    useSensor(CardMouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(CardTouchSensor, { activationConstraint: { delay: 200, tolerance: 12 } })
  );
  const x = (col) => Math.round(col * (colW + gap));

  return (
    <DndContext sensors={sensors} onDragStart={(e) => setActive(e.active.id)} onDragCancel={finish} onDragEnd={drop}>
      <div ref={box} className="relative w-full" style={{ height }}>
        {placed.map(({ id, col, top }) => (
          <Cell
            key={id}
            id={id}
            enabled={enabled}
            onHeight={onHeight}
            /* left/top, e não transform: o bloco arrastado é medido sem transforms e sairia do lugar */
            style={{ width: width ? colW : "100%", left: x(col), top, transition: ready ? "left 220ms ease, top 220ms ease" : "none" }}
          >
            {renderItem(id)}
          </Cell>
        ))}
        {active && target && (
          <div
            data-slot="drop-line"
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 z-10 h-1 rounded-full bg-primary shadow-[0_0_10px_var(--color-primary)]"
            style={{ width: colW, transform: `translate(${x(target.col)}px, ${target.line}px)`, transition: "transform 120ms ease-out" }}
          />
        )}
      </div>
      {createPortal(
        <div className="tw">
          <DragOverlay dropAnimation={null}>
            {active && items.some((i) => i.id === active) ? <div className="cursor-grabbing rounded-xl bg-background opacity-90 shadow-2xl">{renderItem(active)}</div> : null}
          </DragOverlay>
        </div>,
        document.body
      )}
    </DndContext>
  );
}
