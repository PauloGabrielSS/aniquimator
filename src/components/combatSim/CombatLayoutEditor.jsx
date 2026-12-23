import React, { useEffect, useRef, useState } from "react";
import { closestCenter, DndContext, pointerWithin, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { horizontalListSortingStrategy, SortableContext, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDownToLine, ArrowUpToLine, Columns3, EyeOff, GripVertical, LayoutDashboard, Plus, RotateCcw, Rows3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SORT_TRANSITION } from "@/lib/motion";
import { BLOCK_HINT, BLOCK_LABEL, MAX_PER_ROW, REQUIRED, TALL, resetCombatLayout, setCombatLayout, useCombatLayout } from "@/lib/combatLayout";

// Editor do layout do combate: um mapa pequeno da tela, em linhas. Os blocos
// (etiquetas) vão de uma linha para outra arrastando, ou pelos botões de cada
// um; soltar em "Nova linha" cria uma linha. Esconder tira o bloco da tela, e
// "Blocos escondidos" devolve. A tela de verdade, embaixo, já mostra o resultado.
// Arrastar etiquetas pequenas (e não os blocos inteiros) evita a página crescer
// e rolar sem parar enquanto se arrasta.

const NEW_ROW = "new-row";
// O que está sob o ponteiro manda; sem nada embaixo (teclado), o mais próximo.
const collide = (args) => {
  const hit = pointerWithin(args);
  if (!hit.length) return closestCenter(args);
  // Em cima de um bloco e da linha dele ao mesmo tempo: vale o bloco.
  const chip = hit.find((c) => !String(c.id).startsWith("row:") && c.id !== NEW_ROW);
  return chip ? [chip] : hit;
};
const rowId = (i) => `row:${i}`;

function Chip(props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: props.id, transition: SORT_TRANSITION });
  return <ChipFace {...props} handle={{ ...attributes, ...listeners }} innerRef={setNodeRef} style={{ transform: CSS.Translate.toString(transform), transition }} faded={isDragging} />;
}

function ChipFace({ id, onHide, onUp, onDown, onAlone, alone, overlay, handle, innerRef, style, faded }) {
  const required = REQUIRED.includes(id);
  return (
    <div
      ref={innerRef}
      style={style}
      className={cn(
        "group flex min-w-0 flex-1 basis-32 items-center gap-1 rounded-lg border bg-background py-1 pl-1 pr-1 text-xs shadow-sm",
        TALL.includes(id) && "border-primary/40",
        faded && "opacity-30",
        overlay && "rotate-1 shadow-xl ring-2 ring-primary"
      )}
    >
      <button type="button" {...handle} aria-label={`Arrastar: ${BLOCK_LABEL[id]}`} className="grid size-7 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing">
        <GripVertical className="size-3.5" />
      </button>
      <span className="min-w-0 flex-1 truncate font-medium" title={BLOCK_HINT[id] || undefined}>{BLOCK_LABEL[id]}</span>
      {!overlay && (
        <span className="flex shrink-0 items-center opacity-70 group-hover:opacity-100 group-focus-within:opacity-100">
          {onUp && <IconBtn label={`${BLOCK_LABEL[id]}: para a linha de cima`} onClick={onUp}><ArrowUpToLine /></IconBtn>}
          {onDown && <IconBtn label={`${BLOCK_LABEL[id]}: para a linha de baixo`} onClick={onDown}><ArrowDownToLine /></IconBtn>}
          {!alone && <IconBtn label={`${BLOCK_LABEL[id]}: numa linha só dele`} onClick={onAlone}><Rows3 /></IconBtn>}
          {!required && <IconBtn label={`Esconder ${BLOCK_LABEL[id]}`} onClick={onHide}><EyeOff /></IconBtn>}
        </span>
      )}
    </div>
  );
}

function IconBtn({ label, onClick, children }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-3.5">
      {children}
    </button>
  );
}

function Row({ index, ids, children }) {
  const { setNodeRef, isOver } = useDroppable({ id: rowId(index) });
  const full = ids.length >= MAX_PER_ROW;
  return (
    <SortableContext id={rowId(index)} items={ids} strategy={horizontalListSortingStrategy}>
      <div ref={setNodeRef} className={cn("flex min-h-11 flex-wrap items-stretch gap-1.5 rounded-xl border border-dashed p-1.5", isOver && !full && "border-primary bg-primary/5")}>
        <span className="flex w-6 shrink-0 items-center justify-center text-[0.625rem] font-semibold tabular-nums text-muted-foreground" aria-hidden="true">{index + 1}</span>
        {children}
      </div>
    </SortableContext>
  );
}

function NewRow({ active }) {
  const { setNodeRef, isOver } = useDroppable({ id: NEW_ROW });
  return (
    <div ref={setNodeRef} className={cn("flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-dashed text-xs text-muted-foreground transition-colors", active ? "opacity-100" : "opacity-60", isOver && "border-primary bg-primary/5 text-primary")}>
      <Plus className="size-3.5" /> Solte aqui para criar uma linha nova
    </div>
  );
}

export default function CombatLayoutEditor({ onDone }) {
  const saved = useCombatLayout();
  // Cópia local durante o arrasto (muda de linha no "over"); grava ao soltar.
  const [rows, setRows] = useState(saved.rows);
  const [dragging, setDragging] = useState(null);
  useEffect(() => {
    if (!dragging) setRows(saved.rows);
  }, [saved.rows, dragging]);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const commit = (next, hidden = saved.hidden) => setCombatLayout({ rows: next.filter((r) => r.length), hidden });
  const rowOf = (list, id) => list.findIndex((r) => r.includes(id));
  const without = (list, id) => list.map((r) => r.filter((x) => x !== id));

  // Ao trocar de linha, o mapa muda de altura e o ponteiro pode cair na linha de onde o
  // bloco saiu: sem esta trava ele ia e voltava a cada quadro (React #185).
  const lastMove = useRef({ id: null, from: -1, at: 0 });
  const over = ({ active, over: o }) => {
    if (!o || o.id === NEW_ROW || o.id === active.id) return;
    setRows((list) => {
      const from = rowOf(list, active.id);
      const isRow = String(o.id).startsWith("row:");
      const to = isRow ? Number(String(o.id).slice(4)) : rowOf(list, o.id);
      if (from < 0 || to < 0 || from === to || !list[to] || list[to].length >= MAX_PER_ROW) return list;
      const now = performance.now();
      const last = lastMove.current;
      if (last.id === active.id && last.from === to && now - last.at < 300) return list;
      lastMove.current = { id: active.id, from, at: now };
      const next = without(list, active.id);
      const at = isRow ? next[to].length : Math.max(0, next[to].indexOf(o.id));
      next[to] = [...next[to].slice(0, at), active.id, ...next[to].slice(at)];
      return next;
    });
  };
  const end = ({ active, over: o }) => {
    setDragging(null);
    if (!o) return setRows(saved.rows);
    if (o.id === NEW_ROW) return commit([...without(rows, active.id), [active.id]]);
    const r = rowOf(rows, active.id);
    const next = rows.map((x) => [...x]);
    if (r >= 0 && next[r].includes(o.id) && o.id !== active.id) {
      const a = next[r].indexOf(active.id);
      const b = next[r].indexOf(o.id);
      next[r].splice(a, 1);
      next[r].splice(b, 0, active.id);
    }
    commit(next);
  };
  const move = (id, dir) => {
    const r = rowOf(rows, id);
    const to = r + dir;
    if (to < 0 || to >= rows.length || rows[to].length >= MAX_PER_ROW) return commit(dir < 0 ? [[id], ...without(rows, id)] : [...without(rows, id), [id]]);
    const next = without(rows, id);
    next[to] = [...next[to], id];
    commit(next);
  };
  const alone = (id) => {
    const r = rowOf(rows, id);
    const next = without(rows, id);
    next.splice(r + 1, 0, [id]);
    commit(next);
  };
  const hide = (id) => commit(without(rows, id), [...saved.hidden, id]);
  const show = (id) => commit([...rows, [id]], saved.hidden.filter((x) => x !== id));
  const joinAll = () => commit([rows.flat().filter((id) => !TALL.includes(id)).map((id) => [id]), [rows.flat().filter((id) => TALL.includes(id))]].flat().filter((r) => r.length));

  return (
    <section aria-label="Organizar o layout" className="flex flex-col gap-2 rounded-2xl border border-primary/40 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <LayoutDashboard className="size-4 shrink-0 text-primary" />
        <p className="m-0 min-w-0 flex-1 text-sm">
          <b>Organizar a tela.</b> Cada linha é uma faixa da tela; blocos na mesma linha ficam lado a lado, como colunas. Arraste pela alça, use os botões de cada bloco ou esconda o que não usa. Vale para todos os seus combates.
        </p>
        <Button size="sm" variant="ghost" onClick={joinAll} title="Blocos pequenos em cima, um por linha, e as colunas embaixo"><Columns3 /> Arrumar</Button>
        {saved.custom && <Button size="sm" variant="ghost" onClick={resetCombatLayout}><RotateCcw /> Como era</Button>}
        {onDone && <Button size="sm" onClick={onDone}>Pronto</Button>}
      </div>
      <DndContext sensors={sensors} collisionDetection={collide} autoScroll={false} onDragStart={({ active }) => setDragging(active.id)} onDragOver={over} onDragEnd={end} onDragCancel={() => (setDragging(null), setRows(saved.rows))}>
        <div className="flex flex-col gap-1.5">
          {rows.map((r, i) => (
            <Row key={i} index={i} ids={r}>
              {r.map((id) => (
                <Chip key={id} id={id} alone={r.length === 1} onHide={() => hide(id)} onUp={() => move(id, -1)} onDown={() => move(id, 1)} onAlone={() => alone(id)} />
              ))}
            </Row>
          ))}
          <NewRow active={!!dragging} />
        </div>
        <DragOverlay dropAnimation={null}>{dragging ? <ChipFace id={dragging} overlay /> : null}</DragOverlay>
      </DndContext>
      {saved.hidden.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-muted-foreground">Blocos escondidos:</span>
          {saved.hidden.map((id) => (
            <Button key={id} size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => show(id)} title={BLOCK_HINT[id] || undefined}>
              <Plus /> {BLOCK_LABEL[id]}
            </Button>
          ))}
        </div>
      )}
    </section>
  );
}
