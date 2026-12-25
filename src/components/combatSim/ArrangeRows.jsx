import React, { useLayoutEffect, useRef, useState } from "react";
import { closestCenter, DndContext, DragOverlay, KeyboardSensor, PointerSensor, TouchSensor, pointerWithin, useDraggable, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { EyeOff, GripVertical, LayoutDashboard, Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMedia } from "@/hooks/useMedia";
import { BLOCK_HINT, BLOCK_LABEL, MAX_PER_ROW, REQUIRED, TALL, rowKey } from "@/lib/combatLayout";
import { PanelRail } from "./CombatPanel";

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
        "flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-dashed text-xs text-muted-foreground transition-colors",
        isOver ? "border-primary bg-primary/10 text-primary" : "border-primary/25"
      )}
    >
      <Plus className="size-3.5" /> Solte aqui para virar uma linha
    </div>
  );
}

function Block({ id, arranging, dragging, side, className, style, onHide, edge, children }) {
  const drag = useDraggable({ id, disabled: !arranging });
  const drop = useDroppable({ id: `b:${id}`, disabled: !arranging });
  const ref = (el) => {
    drag.setNodeRef(el);
    drop.setNodeRef(el);
  };
  if (!arranging) return <div data-block={id} className={className} style={style}>{children}</div>;
  const target = drop.isOver && dragging && dragging !== id;
  return (
    <div ref={ref} data-block={id} style={style} className={cn("relative rounded-2xl outline-2 outline-dashed outline-offset-2 outline-primary/40", drag.isDragging && "opacity-40", className)}>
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
      {edge}
      {/* Onde vai cair: uma barra no lado esquerdo ou direito do bloco. */}
      {target && <span aria-hidden="true" className={cn("pointer-events-none absolute inset-y-2 z-30 w-1.5 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_oklab,var(--primary)_25%,transparent)]", side === "left" ? "-left-2" : "-right-2")} />}
      {/* Mesmo jeito de ocupar espaço de fora do Organizar: o filho estica como antes. */}
      <div className={cn("pointer-events-none flex h-full min-w-0 flex-1 select-none brightness-[0.82] saturate-[0.8] transition-[filter] duration-300", id === "detail" ? "flex-row" : "flex-col")}>{children}</div>
      {/* Véu escuro: o bloco está parado, em edição; a etiqueta e as bordas continuam vivas. */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 rounded-2xl bg-background/35" />
    </div>
  );
}

/**
 * Borda para arrastar no Organizar: entre dois blocos da mesma linha muda a largura
 * dos dois (o espaço passa de um para o outro); embaixo de uma linha muda a altura dela.
 * Setas do teclado também funcionam (Shift para passos maiores).
 */
function EdgeHandle({ axis, label, onDrag, onDone }) {
  const startDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const x0 = e.clientX;
    const y0 = e.clientY;
    const move = (m) => onDrag(axis === "x" ? m.clientX - x0 : m.clientY - y0, el, true);
    const stop = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stop);
      el.removeEventListener("pointercancel", stop);
      onDone();
    };
    move(e);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const key = (e) => {
    const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    onDrag(d * (e.shiftKey ? 80 : 20), e.currentTarget, false);
    onDone();
  };
  return (
    <div
      role="separator"
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-label={label}
      tabIndex={0}
      onPointerDown={startDrag}
      onKeyDown={key}
      className={cn(
        "group absolute z-40 flex touch-none items-center justify-center outline-none",
        axis === "x" ? "inset-y-0 -left-2.5 w-5 cursor-ew-resize max-md:hidden" : "inset-x-0 -bottom-2.5 h-5 cursor-ns-resize"
      )}
    >
      <span className={cn("rounded-full bg-primary/35 transition-colors group-hover:bg-primary group-focus-visible:bg-primary group-active:bg-primary", axis === "x" ? "h-16 w-1.5" : "h-1.5 w-16")} />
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

/** Bloco escondido na barra: arrasta para o lugar desejado ou toca para pôr no fim. */
function HiddenChip({ id, onShow }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id });
  return (
    <Button
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      size="sm"
      variant="outline"
      className={cn("h-7 cursor-grab touch-none px-2 text-xs active:cursor-grabbing", isDragging && "opacity-40")}
      title={`${BLOCK_HINT[id] ? `${BLOCK_HINT[id]} ` : ""}Arraste até onde quer, ou toque para pôr no fim.`}
      onClick={() => onShow(id)}
    >
      <GripVertical /> {BLOCK_LABEL[id]}
    </Button>
  );
}

/** Barra do Organizar: explicação, blocos escondidos, Como era e Pronto. */
export function ArrangeBar({ hidden, custom, onShow, onReset, onDone, extra }) {
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-primary/40 bg-primary/10 px-3 py-2 text-sm">
      <LayoutDashboard className="size-4 shrink-0 text-primary" />
      <span className="min-w-48 flex-1">
        Arraste cada painel pela etiqueta: sobre outro fica ao lado dele, como coluna; numa faixa entre linhas vira uma linha só dele. As bordas mudam largura e altura. Vale para todos os seus combates.
      </span>
      {extra}
      {hidden.length > 0 && (
        <span className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs text-muted-foreground">Escondidos:</span>
          {hidden.map((id) => (
            <HiddenChip key={id} id={id} onShow={onShow} />
          ))}
        </span>
      )}
      {custom && <Button size="sm" variant="ghost" onClick={onReset}><RotateCcw /> Como era</Button>}
      <Button size="sm" onClick={onDone}>Pronto</Button>
    </div>
  );
}

/**
 * `fit`: tudo cabe na altura da janela, sem rolar a página. As linhas dividem a
 * altura: as de painéis altos (ordem, ficha, NPCs, turno) crescem e a última delas
 * fica com o que sobrar; as outras ocupam o que precisam, até 40%. Cada painel rola
 * por dentro. A altura que a pessoa arrasta vira o tamanho preferido da linha, que
 * ainda encolhe se faltar espaço. No celular a página rola como antes.
 */
export default function ArrangeRows({ rows, blocks, arranging, hidden, sizes = {}, heights = {}, collapsed = [], onChange, rowStyle, custom, onReset, onDone, bar, fit }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );
  const [dragging, setDragging] = useState(null);
  // Enquanto arrasta uma borda: larguras (px) e alturas ao vivo; gravam ao soltar.
  // Celular: blocos da mesma linha sempre um embaixo do outro, sem as larguras e alturas do PC.
  const narrow = useMedia("(max-width: 767px)");
  const [liveSizes, setLiveSizes] = useState(null);
  const [liveHeights, setLiveHeights] = useState(null);
  const base = useRef(null);
  const live = useRef({ sizes: null, heights: null }); // o mesmo, para o soltar ler o valor atual
  const [side, setSide] = useState("right");
  const start = useRef({ x: 0, y: 0 });
  // No Organizar, também os blocos vazios (ex.: pedidos sem mesa aberta) aparecem, para ter lugar.
  const shown = rows.map((r) => r.filter((id) => arranging || blocks[id]?.node)).filter((r) => r.length);
  const lastTall = shown.reduce((at, r, i) => (r.some((id) => TALL.includes(id)) ? i : at), -1);
  // Encaixar na janela: a altura do quadro é do topo dele até o fim da tela.
  const fits = fit && !narrow;
  const boxRef = useRef(null);
  const [fitH, setFitH] = useState(null);
  useLayoutEffect(() => {
    if (!fits) return setFitH(null);
    const calc = () => {
      const el = boxRef.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      setFitH(Math.max(360, Math.floor(window.innerHeight - top - 12)));
    };
    calc();
    const raf = requestAnimationFrame(calc);
    window.addEventListener("resize", calc);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", calc);
    };
  }, [fits, arranging, rows.length]);
  // A linha que fica com o que sobra: a do turno atual, se houver; senão a última de painéis altos.
  const turnRow = shown.findIndex((r) => r.includes("turn"));
  const grow = turnRow >= 0 ? turnRow : lastTall >= 0 ? lastTall : shown.length - 1;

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
    // Vindo dos escondidos: deixa de estar escondido onde quer que caia.
    const nowHidden = hidden.filter((x) => x !== id);
    if (o.startsWith("gap:")) {
      // A faixa i fica antes da linha mostrada i: acha a linha guardada correspondente.
      const i = Number(o.slice(4));
      const before = shown[i]?.[0];
      const at = before == null ? marked.length : Math.max(0, marked.findIndex((r) => r.includes(before)));
      marked.splice(at < 0 ? marked.length : at, 0, [id]);
      return onChange({ rows: marked.filter((r) => r.length), hidden: nowHidden });
    }
    const target = o.slice(2);
    if (target === id) return;
    if (!marked.some((r) => r.includes(target))) return;
    const ri = marked.findIndex((r) => r.includes(target));
    if (ri < 0) return;
    const r = marked[ri];
    if (r.length >= MAX_PER_ROW) marked.splice(ri + 1, 0, [id]);
    else {
      const ti = r.indexOf(target);
      const left = pointerX(e) < e.over.rect.left + e.over.rect.width / 2;
      r.splice(left ? ti : ti + 1, 0, id);
    }
    onChange({ rows: marked.filter((x) => x.length), hidden: nowHidden });
  };
  // Largura: mede os blocos da linha no começo do arrasto e passa espaço de um para o vizinho.
  const resizeCol = (row, i) => (dx, el, dragging2) => {
    if (!base.current || !dragging2) {
      const rowEl = el.closest("[data-row]");
      base.current = Object.fromEntries([...rowEl.querySelectorAll(":scope > [data-block]")].map((b) => [b.dataset.block, b.getBoundingClientRect().width]));
    }
    const w = { ...base.current };
    const a = row[i - 1];
    const b = row[i];
    const MIN = 180;
    const d = Math.max(MIN - w[a], Math.min(w[b] - MIN, dx));
    w[a] += d;
    w[b] -= d;
    live.current.sizes = w;
    setLiveSizes(w);
  };
  const resizeRow = (row) => (dy, el, dragging2) => {
    const k = rowKey(row);
    if (!base.current || !dragging2) base.current = { h: el.closest("[data-row]").getBoundingClientRect().height };
    const hs = { [k]: Math.max(fits ? 72 : 160, base.current.h + dy) };
    live.current.heights = hs;
    setLiveHeights(hs);
  };
  const doneResize = () => {
    base.current = null;
    const { sizes: ls, heights: lh } = live.current;
    live.current = { sizes: null, heights: null };
    if (ls) onChange({ rows, hidden, sizes: { ...sizes, ...Object.fromEntries(Object.entries(ls).map(([id, px]) => [id, Math.round(px) / 100])) } });
    if (lh) onChange({ rows, hidden, heights: { ...heights, ...lh } });
    setLiveSizes(null);
    setLiveHeights(null);
  };
  const hide = (id) => onChange({ rows: rows.map((r) => r.filter((x) => x !== id)).filter((r) => r.length), hidden: [...hidden, id] });

  const body = (
    <div ref={boxRef} className={cn("flex flex-col gap-2", fits && "min-h-0 overflow-hidden")} style={fits && fitH ? { height: fitH } : undefined}>
      {shown.map((r, i) => {
        const many = r.length > 1;
        // Recolhido ao lado de outros vira uma faixa de pé; não conta para a altura da linha.
        const railed = (id) => !arranging && many && collapsed.includes(id) && blocks[id]?.collapsible !== false;
        const tall = r.some((id) => TALL.includes(id) && !railed(id));
        const stack = narrow && many;
        // Larguras escolhidas (sizes) ou as do arrasto em andamento: valem para a linha inteira.
        const widths = liveSizes && r.some((id) => id in liveSizes) ? liveSizes : r.some((id) => sizes[id]) ? sizes : null;
        const weighted = many && !!widths;
        const avg = weighted ? r.reduce((t, id) => t + (widths[id] || 0), 0) / Math.max(1, r.filter((id) => widths[id]).length) : 1;
        const h = liveHeights?.[rowKey(r)] ?? heights[rowKey(r)];
        const rowCss = fits
          ? i === grow
            ? { flex: "3 1 0", minHeight: 120 }
            : tall
              ? { flex: h ? `0 1 ${h}px` : "1 1 0", minHeight: 120 }
              : { flex: h ? `0 1 ${h}px` : "0 1 auto", minHeight: 0, maxHeight: h ? undefined : "40%" }
          : tall
            ? { ...rowStyle(i === lastTall && i === shown.length - 1), ...(h ? { height: h, minHeight: 160 } : {}) }
            : h
              ? { minHeight: h }
              : undefined;
        return (
          <React.Fragment key={r.join()}>
            <Gap index={i} active={!!dragging} />
            <div data-row="" className={cn("relative flex gap-3", (stack || (!tall && many)) && "flex-col md:flex-row")} style={stack ? undefined : rowCss}>
              {r.map((id, j) => {
                const b = blocks[id];
                if (railed(id)) return <PanelRail key={id} id={id} icon={b.icon} title={BLOCK_LABEL[id]} count={b.count} />;
                const alone = !many || weighted || (id === "detail" && !r.includes("order"));
                const style = weighted ? { flex: `${widths[id] || avg} 1 0%`, minWidth: 0 } : id === "detail" && !alone ? b?.style : undefined;
                // Sozinho na linha, o painel ocupa a largura toda.
                const cls = cn("min-w-0", b && tall ? b.className : "flex flex-1 flex-col", id === "detail" && alone && "flex min-w-0 flex-1", fits && "min-h-0", fits && !tall && "overflow-y-auto");
                return (
                  <Block
                    key={id}
                    id={id}
                    arranging={arranging}
                    dragging={dragging}
                    side={side}
                    className={stack ? cn("min-w-0", id === "detail" && "flex") : cls}
                    style={stack ? undefined : style}
                    onHide={() => hide(id)}
                    edge={arranging && j > 0 && !dragging ? <EdgeHandle axis="x" label={`Largura entre ${BLOCK_LABEL[r[j - 1]]} e ${BLOCK_LABEL[id]}`} onDrag={resizeCol(r, j)} onDone={doneResize} /> : null}
                  >
                    {!b?.node ? <Placeholder id={id} /> : id === "detail" ? b.render(alone) : b.node}
                  </Block>
                );
              })}
              {arranging && !dragging && !(fits && i === grow) && <EdgeHandle axis="y" label={`Altura da linha ${i + 1}`} onDrag={resizeRow(r)} onDone={doneResize} />}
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
      <div className="mb-2">
        <ArrangeBar hidden={hidden} custom={custom} onShow={(bid) => onChange({ rows: [...rows, [bid]], hidden: hidden.filter((x) => x !== bid) })} onReset={onReset} onDone={onDone} extra={bar} />
      </div>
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
