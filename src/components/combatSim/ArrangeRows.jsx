import React, { useRef, useState } from "react";
import { closestCenter, DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { EyeOff, GripVertical, LayoutDashboard, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BLOCK_HINT, BLOCK_LABEL, MAX_PER_ROW, REQUIRED, TALL } from "@/lib/combatLayout";

/**
 * A tela de combate em linhas (cada linha com um ou mais blocos lado a lado).
 * Com `arranging`, cada bloco ganha uma etiqueta para arrastar: soltar sobre outro
 * bloco põe o arrastado à esquerda ou à direita dele (na mesma linha, como coluna);
 * soltar numa faixa entre linhas cria uma linha só para ele. A etiqueta também esconde
 * o bloco, e a barra de cima devolve os escondidos.
 *
 * O bloco de verdade não se mexe durante o arrasto: quem acompanha o ponteiro é uma
 * etiqueta pequena (DragOverlay, posição fixa). Assim a página não cresce e não rola
 * sem parar, e nada muda de lugar até soltar (sem o vai e volta entre linhas).
 *
 * `blocks[id]`: { node, render?(alone), className?, style? }; um bloco sem `node` só
 * aparece no Organizar, como um espaço tracejado com o nome.
 */

const collide = (args) => {
  const hit = pointerWithin(args);
  return hit.length ? hit : closestCenter(args);
};

function Gap({ index, active }) {
  const { setNodeRef, isOver } = useDroppable({ id: `gap:${index}` });
  if (!active) return null;
  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex h-9 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-xs text-muted-foreground transition-colors",
        isOver ? "border-primary bg-primary/10 text-primary" : "border-primary/25"
      )}
    >
      <Plus className="size-3.5" /> Solte aqui para virar uma linha
    </div>
  );
}

function Block({ id, arranging, dragging, side, className, style, onHide, children }) {
  const drag = useDraggable({ id, disabled: !arranging });
  const drop = useDroppable({ id: `b:${id}`, disabled: !arranging });
  const ref = (el) => {
    drag.setNodeRef(el);
    drop.setNodeRef(el);
  };
  if (!arranging) return <div className={className} style={style}>{children}</div>;
  const target = drop.isOver && dragging && dragging !== id;
  return (
    <div ref={ref} style={style} className={cn("relative rounded-2xl outline-2 outline-dashed outline-offset-2 outline-primary/40", drag.isDragging && "opacity-40", className)}>
      <div className="absolute left-1/2 top-1 z-40 flex -translate-x-1/2 items-center overflow-hidden whitespace-nowrap rounded-full border bg-primary text-xs font-semibold text-primary-foreground shadow-md">
        <button type="button" {...drag.attributes} {...drag.listeners} aria-label={`Arrastar: ${BLOCK_LABEL[id]}`} className="flex cursor-grab touch-none items-center gap-1 py-1 pl-2.5 pr-2 outline-none focus-visible:bg-primary-foreground/20 active:cursor-grabbing">
          <GripVertical className="size-3.5" /> {BLOCK_LABEL[id]}
        </button>
        {!REQUIRED.includes(id) && (
          <button type="button" aria-label={`Esconder ${BLOCK_LABEL[id]}`} title="Esconder" onClick={onHide} className="grid size-7 place-items-center border-l border-primary-foreground/25 outline-none hover:bg-primary-foreground/15 focus-visible:bg-primary-foreground/20">
            <EyeOff className="size-3.5" />
          </button>
        )}
      </div>
      {/* Onde vai cair: uma barra no lado esquerdo ou direito do bloco. */}
      {target && <span aria-hidden="true" className={cn("pointer-events-none absolute inset-y-2 z-30 w-1.5 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_25%,transparent)]", side === "left" ? "-left-2" : "-right-2")} />}
      {/* Mesmo jeito de ocupar espaço de fora do Organizar: o filho estica como antes. */}
      <div className={cn("pointer-events-none flex h-full min-w-0 flex-1 select-none", id === "detail" ? "flex-row" : "flex-col")}>{children}</div>
    </div>
  );
}

function Placeholder({ id }) {
  return (
    <div className="flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed p-4 pt-9 text-center text-xs text-muted-foreground">
      <b className="text-sm text-foreground/80">{BLOCK_LABEL[id]}</b>
      {BLOCK_HINT[id] || "Aparece aqui quando houver o que mostrar."}
    </div>
  );
}

/** Barra do Organizar: explicação, blocos escondidos, Como era e Pronto. */
export function ArrangeBar({ hidden, custom, onShow, onReset, onDone }) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
      <LayoutDashboard className="size-4 shrink-0 text-primary" />
      <span className="min-w-48 flex-1">
        Arraste cada bloco pela etiqueta: sobre outro bloco fica ao lado dele, como coluna; numa faixa entre linhas vira uma linha só dele. Vale para todos os seus combates.
      </span>
      {hidden.length > 0 && (
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Escondidos:</span>
          {hidden.map((id) => (
            <Button key={id} size="sm" variant="outline" className="h-7 px-2 text-xs" title={BLOCK_HINT[id] || undefined} onClick={() => onShow(id)}>
              <Plus /> {BLOCK_LABEL[id]}
            </Button>
          ))}
        </span>
      )}
      {custom && <Button size="sm" variant="ghost" onClick={onReset}><RotateCcw /> Como era</Button>}
      <Button size="sm" onClick={onDone}>Pronto</Button>
    </div>
  );
}

export default function ArrangeRows({ rows, blocks, arranging, hidden, onChange, rowStyle }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const [dragging, setDragging] = useState(null);
  const [side, setSide] = useState("right");
  const start = useRef({ x: 0, y: 0 });
  // No Organizar, também os blocos vazios (ex.: pedidos sem mesa aberta) aparecem, para ter lugar.
  const shown = rows.map((r) => r.filter((id) => arranging || blocks[id]?.node)).filter((r) => r.length);
  const lastTall = shown.reduce((at, r, i) => (r.some((id) => TALL.includes(id)) ? i : at), -1);

  const pointerX = (e) => start.current.x + (e.delta?.x || 0);
  const onMove = (e) => {
    const r = e.over?.rect;
    if (r && String(e.over.id).startsWith("b:")) setSide(pointerX(e) < r.left + r.width / 2 ? "left" : "right");
  };
  const onEnd = (e) => {
    setDragging(null);
    const id = e.active.id;
    const o = e.over && String(e.over.id);
    if (!o) return;
    const marked = rows.map((r) => r.filter((x) => x !== id));
    if (o.startsWith("gap:")) {
      // A faixa i fica antes da linha mostrada i: acha a linha guardada correspondente.
      const i = Number(o.slice(4));
      const before = shown[i]?.[0];
      const at = before == null ? marked.length : Math.max(0, marked.findIndex((r) => r.includes(before)));
      marked.splice(at < 0 ? marked.length : at, 0, [id]);
      return onChange({ rows: marked.filter((r) => r.length), hidden });
    }
    const target = o.slice(2);
    if (target === id) return;
    const ri = marked.findIndex((r) => r.includes(target));
    if (ri < 0) return;
    const r = marked[ri];
    if (r.length >= MAX_PER_ROW) marked.splice(ri + 1, 0, [id]);
    else {
      const ti = r.indexOf(target);
      const left = pointerX(e) < e.over.rect.left + e.over.rect.width / 2;
      r.splice(left ? ti : ti + 1, 0, id);
    }
    onChange({ rows: marked.filter((x) => x.length), hidden });
  };
  const hide = (id) => onChange({ rows: rows.map((r) => r.filter((x) => x !== id)).filter((r) => r.length), hidden: [...hidden, id] });

  const body = (
    <div className="flex flex-col gap-2">
      {shown.map((r, i) => {
        const tall = r.some((id) => TALL.includes(id));
        const many = r.length > 1;
        return (
          <React.Fragment key={r.join()}>
            <Gap index={i} active={!!dragging} />
            <div className={cn("flex gap-3", !tall && many && "flex-col md:flex-row")} style={tall ? rowStyle(i === lastTall && i === shown.length - 1) : undefined}>
              {r.map((id) => {
                const b = blocks[id];
                const alone = !many || (id === "detail" && !r.includes("order"));
                const style = id === "detail" && !alone ? b?.style : undefined;
                const cls = cn("min-w-0", b && tall ? b.className : many ? "flex-1" : "", id === "detail" && alone && "flex min-w-0 flex-1");
                return (
                  <Block key={id} id={id} arranging={arranging} dragging={dragging} side={side} className={cls} style={style} onHide={() => hide(id)}>
                    {!b?.node ? <Placeholder id={id} /> : id === "detail" ? b.render(alone) : b.node}
                  </Block>
                );
              })}
            </div>
          </React.Fragment>
        );
      })}
      <Gap index={shown.length} active={!!dragging} />
    </div>
  );
  if (!arranging) return body;
  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collide}
      autoScroll={{ threshold: { x: 0, y: 0.06 }, acceleration: 5 }}
      onDragStart={(e) => {
        setDragging(e.active.id);
        const ev = e.activatorEvent;
        const t = ev?.touches?.[0] || ev;
        start.current = { x: t?.clientX ?? 0, y: t?.clientY ?? 0 };
      }}
      onDragMove={onMove}
      onDragEnd={onEnd}
      onDragCancel={() => setDragging(null)}
    >
      {body}
      <DragOverlay dropAnimation={null}>
        {dragging ? (
          <div className="inline-flex cursor-grabbing items-center gap-1 rounded-full border bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground shadow-xl ring-4 ring-primary/25">
            <GripVertical className="size-3.5" /> {BLOCK_LABEL[dragging]}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
