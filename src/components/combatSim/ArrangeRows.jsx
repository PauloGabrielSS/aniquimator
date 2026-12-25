import React, { useLayoutEffect, useRef, useState } from "react";
import { DndContext, DragOverlay, PointerSensor, TouchSensor, useDraggable, useSensor, useSensors } from "@dnd-kit/core";
import { ChevronDown, Eye, EyeOff, GripVertical, LayoutDashboard, LayoutTemplate, RotateCcw } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useMedia } from "@/hooks/useMedia";
import { BLOCK_HINT, BLOCK_LABEL, MAX_PER_ROW, REQUIRED, TALL, rowKey } from "@/lib/combatLayout";
import { PanelRail } from "./CombatPanel";

/**
 * A tela de combate em linhas (cada linha com um ou mais painéis lado a lado).
 * No Organizar, cada painel tem uma alça pequena com o nome: arrastando, a tela se
 * rearruma na hora, mostrando onde ele vai ficar. Sobre a metade esquerda ou direita
 * de outro painel, entra ao lado dele; na faixa de cima ou de baixo, vira uma linha
 * própria acima ou abaixo. Soltar confirma; Esc desfaz. Setas na alça também movem
 * (Shift + ↑/↓ cria uma linha própria). A barra flutuante embaixo tem os modelos, os
 * escondidos, "Como era" e "Pronto".
 *
 * `blocks[id]`: { node, render?(alone), className?, style? }; um painel sem `node` só
 * aparece no Organizar, como um espaço tracejado com o nome.
 */

/** Tira `id` de onde está e põe junto de `target`: "left"/"right" na mesma linha, "above"/"below" numa linha nova. */
export function moveBlock(rows, id, target, zone) {
  const out = rows.map((r) => r.filter((x) => x !== id));
  if (zone === "top") out.unshift([id]);
  else if (zone === "end" || !target) out.push([id]);
  else {
    const ri = out.findIndex((r) => r.includes(target));
    if (ri < 0) out.push([id]);
    else if (zone === "above") out.splice(ri, 0, [id]);
    else if (zone === "below") out.splice(ri + 1, 0, [id]);
    else if (out[ri].length >= MAX_PER_ROW) out.splice(ri + 1, 0, [id]);
    else out[ri].splice(out[ri].indexOf(target) + (zone === "right" ? 1 : 0), 0, id);
  }
  return out.filter((r) => r.length);
}


function Block({ id, arranging, moving, className, style, onHide, onKey, edge, children }) {
  const drag = useDraggable({ id, disabled: !arranging });
  if (!arranging) return <div data-block={id} className={className} style={style}>{children}</div>;
  return (
    <div ref={drag.setNodeRef} data-block={id} style={style} className={cn("relative rounded-2xl ring-1 ring-primary/25 transition-shadow", moving && "ring-2 ring-primary", className)}>
      {/* Alça em cima da borda, no meio: não cobre o título nem os botões do painel. */}
      <div className="absolute left-1/2 top-0 z-40 flex -translate-x-1/2 -translate-y-1/2 items-center overflow-hidden whitespace-nowrap rounded-lg border bg-background text-xs font-medium shadow-sm">
        <button type="button" {...drag.attributes} {...drag.listeners} onKeyDown={onKey} aria-label={`Mover ${BLOCK_LABEL[id]} (arraste ou use as setas)`} title="Arraste para mover" className="flex min-h-7 cursor-grab touch-none items-center gap-1 pl-1.5 pr-2 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing">
          <GripVertical className="size-3.5 text-muted-foreground" /> {BLOCK_LABEL[id]}
        </button>
        {!REQUIRED.includes(id) && (
          <button type="button" aria-label={`Esconder ${BLOCK_LABEL[id]}`} title="Esconder" onClick={onHide} className="grid size-7 place-items-center border-l text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
            <EyeOff className="size-3.5" />
          </button>
        )}
      </div>
      {edge}
      {/* O painel fica parado enquanto organiza: os toques vão para a alça e as bordas. */}
      <div className={cn("pointer-events-none flex h-full min-w-0 flex-1 select-none transition-opacity", moving && "opacity-50", id === "detail" ? "flex-row" : "flex-col")}>{children}</div>
      {moving && <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-20 rounded-2xl bg-primary/8" />}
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

/** Painel sem nada para mostrar agora: só no Organizar, numa faixa baixa, para ter lugar. */
function Placeholder({ id }) {
  return (
    <div className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-3 text-center text-xs text-muted-foreground">
      {BLOCK_HINT[id] || "Aparece aqui quando houver o que mostrar."}
    </div>
  );
}

/** Barra flutuante do Organizar: modelos, escondidos, Como era e Pronto. Não ocupa lugar na tela. */
export function ArrangeBar({ hidden, custom, onShow, onReset, onDone, presets = [], onPreset }) {
  return (
    <div role="toolbar" aria-label="Organizar o combate" className="tw fixed bottom-4 left-1/2 z-50 flex max-w-[calc(100vw-1.5rem)] -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-2xl border bg-background/95 p-1.5 text-sm shadow-lg backdrop-blur">
      <span className="flex items-center gap-1.5 px-2 text-xs font-medium text-muted-foreground"><LayoutDashboard className="size-4 text-primary" /> Arraste pela alça</span>
      {presets.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost"><LayoutTemplate /> Modelos <ChevronDown className="opacity-60" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-72">
            {presets.map((p) => (
              <DropdownMenuItem key={p.id} onSelect={() => onPreset(p.id)} className="flex-col items-start gap-0.5">
                <span className="font-medium">{p.label}</span>
                <span className="text-xs text-muted-foreground">{p.hint}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
      {hidden.length > 0 && (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="ghost"><Eye /> Escondidos ({hidden.length}) <ChevronDown className="opacity-60" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="center" className="w-64">
            <DropdownMenuLabel className="text-xs font-normal text-muted-foreground">Toque para mostrar; depois arraste para o lugar.</DropdownMenuLabel>
            {hidden.map((id) => (
              <DropdownMenuItem key={id} onSelect={() => onShow(id)}>
                <Eye /> {BLOCK_LABEL[id]}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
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
export default function ArrangeRows({ rows, blocks, arranging, hidden, sizes = {}, heights = {}, collapsed = [], onChange, rowStyle, custom, onReset, onDone, presets, onPreset, fit, bottomGap = 0 }) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } })
  );
  const [dragging, setDragging] = useState(null);
  // Enquanto arrasta uma borda: larguras (px) e alturas ao vivo; gravam ao soltar.
  // Celular: blocos da mesma linha sempre um embaixo do outro, sem as larguras e alturas do PC.
  const narrow = useMedia("(max-width: 767px)");
  const [liveSizes, setLiveSizes] = useState(null);
  const [liveHeights, setLiveHeights] = useState(null);
  const base = useRef(null);
  const live = useRef({ sizes: null, heights: null }); // o mesmo, para o soltar ler o valor atual
  const start = useRef({ x: 0, y: 0 });
  // Arrastando: a tela já mostra onde o painel vai ficar (preview); soltar grava.
  const [preview, setPreview] = useState(null);
  const intent = useRef({ key: "", at: 0 });
  const cur = preview || rows;
  // No Organizar, também os painéis vazios (ex.: pedidos sem mesa aberta) aparecem, para ter lugar.
  const shown = cur.map((r) => r.filter((id) => arranging || blocks[id]?.node)).filter((r) => r.length);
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
      setFitH(Math.max(360, Math.floor(window.innerHeight - top - 12 - bottomGap)));
    };
    calc();
    const raf = requestAnimationFrame(calc);
    window.addEventListener("resize", calc);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", calc);
    };
  }, [fits, arranging, rows.length, bottomGap]);
  // A linha que fica com o que sobra: a do turno atual, se houver; senão a última de painéis altos.
  const turnRow = shown.findIndex((r) => r.includes("turn"));
  const grow = turnRow >= 0 ? turnRow : lastTall >= 0 ? lastTall : shown.length - 1;

  // Onde o ponteiro está: sobre qual painel e em que parte dele.
  const onMove = (e) => {
    const id = e.active.id;
    const x = start.current.x + (e.delta?.x || 0);
    const y = start.current.y + (e.delta?.y || 0);
    let target = null;
    let zone = null;
    for (const el of boxRef.current?.querySelectorAll("[data-block]") || []) {
      if (el.dataset.block === id) continue;
      const r = el.getBoundingClientRect();
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) continue;
      const ry = (y - r.top) / r.height;
      target = el.dataset.block;
      // Faixas de cima e de baixo (até 70 px) viram linha nova; o resto, ao lado.
      const band = Math.min(70, r.height * 0.25);
      zone = y - r.top < band ? "above" : r.bottom - y < band ? "below" : x < r.left + r.width / 2 ? "left" : "right";
      if (ry < 0) zone = "above";
      break;
    }
    if (!target) {
      const box = boxRef.current?.getBoundingClientRect();
      if (!box) return;
      if (y < box.top + 8) zone = "top";
      else if (y > box.bottom - 24) zone = "end";
      else return; // num vão entre painéis: fica como está
    }
    want({ key: `${target}:${zone}`, id, target, zone });
  };
  // Pequena trava: depois de rearrumar, espera um instante antes de mudar de novo (sem vai e volta).
  // O último pedido nunca se perde: se chegou durante a trava, entra quando ela acaba.
  const timer = useRef(0);
  const latest = useRef(null);
  const apply = (w) => {
    intent.current = { key: w.key, at: performance.now() };
    const next = moveBlock(rows, w.id, w.target, w.zone);
    latest.current = next.length ? next : null;
    setPreview(latest.current);
  };
  const want = (w) => {
    if (w.key === intent.current.key) return clearTimeout(timer.current);
    const wait = 140 - (performance.now() - intent.current.at);
    clearTimeout(timer.current);
    if (wait <= 0) apply(w);
    else timer.current = setTimeout(() => apply(w), wait);
  };
  const endDrag = (commit) => {
    clearTimeout(timer.current);
    setDragging(null);
    if (commit && latest.current) onChange({ rows: latest.current, hidden });
    latest.current = null;
    setPreview(null);
    intent.current = { key: "", at: 0 };
  };
  // Teclado na alça: ← → trocam de lugar na linha; ↑ ↓ vão para a linha de cima/baixo; com Shift, linha própria.
  const keyMove = (id) => (e) => {
    const ri = rows.findIndex((r) => r.includes(id));
    if (ri < 0) return;
    const row = rows[ri];
    const ci = row.indexOf(id);
    let next = null;
    if (e.key === "ArrowLeft" && ci > 0) next = moveBlock(rows, id, row[ci - 1], "left");
    else if (e.key === "ArrowRight" && ci < row.length - 1) next = moveBlock(rows, id, row[ci + 1], "right");
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      const up = e.key === "ArrowUp";
      const alone = row.length === 1;
      if (e.shiftKey) {
        // Linha própria logo acima ou abaixo.
        if (alone && (up ? ri === 0 : ri === rows.length - 1)) return;
        const out = rows.map((r) => r.filter((x) => x !== id)).filter((r) => r.length);
        const at = alone ? (up ? ri - 1 : ri + 1) : up ? ri : ri + 1;
        out.splice(Math.max(0, Math.min(out.length, at)), 0, [id]);
        next = out;
      } else {
        const other = rows[ri + (up ? -1 : 1)];
        if (other) next = moveBlock(rows, id, other.at(-1), "right");
        else if (!alone) next = moveBlock(rows, id, null, up ? "top" : "end");
      }
    }
    if (!next) return;
    e.preventDefault();
    onChange({ rows: next, hidden });
    requestAnimationFrame(() => boxRef.current?.querySelector(`[data-block="${id}"] button`)?.focus());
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
    <div ref={boxRef} className={cn("flex flex-col", arranging ? "select-none gap-5 pt-3.5" : "gap-2", fits && "min-h-0 overflow-hidden")} style={fits && fitH ? { height: fitH } : undefined}>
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
            <div data-row="" className={cn("relative flex gap-3", (stack || (!tall && many)) && "flex-col md:flex-row")} style={stack ? undefined : rowCss}>
              {r.map((id, j) => {
                const b = blocks[id];
                if (railed(id)) return <PanelRail key={id} id={id} icon={b.icon} title={BLOCK_LABEL[id]} count={b.count} />;
                const alone = !many || weighted || (id === "detail" && !r.includes("order"));
                const style = weighted ? { flex: `${widths[id] || avg} 1 0%`, minWidth: 0 } : id === "detail" && !alone ? b?.style : undefined;
                // Sozinho na linha, o painel ocupa a largura toda.
                const cls = cn("min-w-0", b && tall && b.className ? b.className : "flex flex-1 flex-col", id === "detail" && alone && "flex min-w-0 flex-1", fits && "min-h-0", fits && !tall && !arranging && "overflow-y-auto");
                return (
                  <Block
                    key={id}
                    id={id}
                    arranging={arranging}
                    moving={dragging === id}
                    onKey={keyMove(id)}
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
    </div>
  );
  if (!arranging) return body;
  return (
    <DndContext
      sensors={sensors}
      autoScroll={false}
      onDragStart={(e) => {
        setDragging(e.active.id);
        const ev = e.activatorEvent;
        const t = ev?.touches?.[0] || ev;
        start.current = { x: t?.clientX ?? 0, y: t?.clientY ?? 0 };
      }}
      onDragMove={onMove}
      onDragEnd={() => endDrag(true)}
      onDragCancel={() => endDrag(false)}
    >
      <ArrangeBar hidden={hidden} custom={custom} presets={presets} onPreset={onPreset} onShow={(bid) => onChange({ rows: [...rows, [bid]], hidden: hidden.filter((x) => x !== bid) })} onReset={onReset} onDone={onDone} />
      {body}
      <DragOverlay dropAnimation={null}>
        {dragging ? (
          <div className="inline-flex cursor-grabbing items-center gap-1 rounded-lg border bg-background px-2 py-1 text-xs font-medium shadow-lg">
            <GripVertical className="size-3.5" /> {BLOCK_LABEL[dragging]}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
