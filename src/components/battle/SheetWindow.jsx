// A ficha do jogador numa janela no meio do combate: arrasta pelo título, minimiza, maximiza,
// muda de tamanho pelas bordas, fecha ou vai para o lado do mapa. Minimizada, a ficha continua montada, no ponto em que estava.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Maximize2, Minimize2, Minus, PanelRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const SIZE_KEY = "aniq.battleSheetSize";
const MIN = { w: 320, h: 300 };
const GAP = 4; // nunca encosta na borda da tela
const savedSize = () => {
  try {
    const v = JSON.parse(localStorage.getItem(SIZE_KEY) || "null");
    return v?.w > 0 && v?.h > 0 ? v : null;
  } catch {
    return null;
  }
};
// [nome, para que lado puxa em x e y, onde fica e o cursor]
const EDGES = [
  ["n", 0, -1, "inset-x-4 top-0 h-1.5 cursor-ns-resize"],
  ["s", 0, 1, "inset-x-4 bottom-0 h-2 cursor-ns-resize"],
  ["w", -1, 0, "inset-y-4 left-0 w-2 cursor-ew-resize"],
  ["e", 1, 0, "inset-y-4 right-0 w-2 cursor-ew-resize"],
  ["nw", -1, -1, "left-0 top-0 size-4 cursor-nwse-resize"],
  ["ne", 1, -1, "right-0 top-0 size-3 cursor-nesw-resize"],
  ["sw", -1, 1, "bottom-0 left-0 size-5 cursor-nesw-resize"],
];

export default function SheetWindow({ title, isMobile, full, onFull, onClose, onSide, children }) {
  const [state, setState] = useState(isMobile ? "max" : "normal"); // "normal" | "max" | "min"
  const back = useRef(state); // para onde volta ao restaurar
  const box = useRef(null);
  const at = useRef({ x: 0, y: 0 }); // quanto saiu do centro
  const [size, setSize] = useState(savedSize); // null: o tamanho padrão
  const min = state === "min";
  const max = state === "max";
  useEffect(() => {
    if (min) return undefined;
    const esc = (e) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[role="dialog"]:not([data-sheet-window]), [role="menu"]') && (e.preventDefault(), onClose());
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [min, onClose]);
  const place = () => {
    if (box.current) box.current.style.transform = max || min ? "" : `translate(${at.current.x}px, ${at.current.y}px)`;
  };
  useEffect(place);
  const drag = (e) => {
    if (max || e.button > 0 || e.target.closest("button")) return;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    const from = { ...at.current, px: e.clientX, py: e.clientY };
    // Não deixa o título sair da tela: sem ele, a janela não volta.
    const room = { x: window.innerWidth / 2 - 40, y: window.innerHeight / 2 - 24 };
    const h = box.current.offsetHeight / 2;
    const move = (m) => {
      at.current = { x: Math.max(-room.x, Math.min(room.x, from.x + m.clientX - from.px)), y: Math.max(h - window.innerHeight / 2 + 4, Math.min(room.y + h - 24, from.y + m.clientY - from.py)) };
      place();
    };
    const stop = () => ["pointermove", "pointerup", "pointercancel"].forEach((n, i) => el.removeEventListener(n, i ? stop : move));
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const keep = (next) => {
    setSize(next);
    try {
      localStorage.setItem(SIZE_KEY, JSON.stringify(next));
    } catch {
      /* vale só nesta janela */
    }
  };
  /** Puxa a borda ou o canto (dx, dy). A janela é centralizada, então metade do que cresce vai para o deslocamento. */
  const grow = (dx, dy, r, x, y) => {
    const w = dx ? Math.max(MIN.w, Math.min(dx > 0 ? window.innerWidth - r.left - GAP : r.right - GAP, r.width + dx * x)) : r.width;
    const h = dy ? Math.max(MIN.h, Math.min(dy > 0 ? window.innerHeight - r.top - GAP : r.bottom - GAP, r.height + dy * y)) : r.height;
    at.current = { x: r.at.x + (dx * (w - r.width)) / 2, y: r.at.y + (dy * (h - r.height)) / 2 };
    Object.assign(box.current.style, { width: `${w}px`, height: `${h}px` });
    place();
    return { w: Math.round(w), h: Math.round(h) };
  };
  const start = () => {
    const { left, right, top, bottom, width, height } = box.current.getBoundingClientRect();
    return { left, right, top, bottom, width, height, at: { ...at.current } };
  };
  const resize = (dx, dy) => (e) => {
    if (e.button > 0) return;
    e.preventDefault();
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    const r = start();
    const [px, py] = [e.clientX, e.clientY];
    let last = null;
    const move = (m) => (last = grow(dx, dy, r, m.clientX - px, m.clientY - py));
    const stop = () => {
      ["pointermove", "pointerup", "pointercancel"].forEach((n, i) => el.removeEventListener(n, i ? stop : move));
      if (last) keep(last);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const resizeKey = (e) => {
    const by = { ArrowRight: [24, 0], ArrowLeft: [-24, 0], ArrowDown: [0, 24], ArrowUp: [0, -24] }[e.key];
    if (!by) return;
    e.preventDefault();
    keep(grow(1, 1, start(), ...by));
  };
  const go = (next) => {
    if (next === "min") back.current = state;
    setState(next);
  };
  return createPortal(
    <>
      <section
        ref={box}
        role="dialog"
        data-sheet-window=""
        aria-label={title}
        hidden={min}
        style={size && !max && !min ? { width: size.w, height: size.h } : { width: undefined, height: undefined }}
        className={cn("tw fixed z-[1130] m-auto flex-col overflow-hidden border bg-card text-card-foreground shadow-2xl", min ? "hidden" : "flex", max ? "inset-0 rounded-none sm:inset-3 sm:rounded-2xl" : "inset-0 h-[min(80dvh,48rem)] max-h-[calc(100dvh-8px)] w-[min(94vw,40rem)] max-w-[calc(100vw-8px)] rounded-2xl")}
      >
        <header onPointerDown={drag} onDoubleClick={() => go(max ? "normal" : "max")} className={cn("flex shrink-0 select-none items-center gap-1 border-b bg-muted/50 py-1.5 pl-3 pr-1.5", !max && "cursor-move touch-none")}>
          <FileText className="size-4 shrink-0 text-primary" />
          <h2 className="m-0 min-w-0 flex-1 truncate text-sm font-semibold">{title}</h2>
          <Button size="sm" variant="ghost" onClick={() => onFull(!full)} title={full ? "Só o essencial para o combate" : "Todas as abas da ficha"}>{full ? "Compacta" : "Completa"}</Button>
          {onSide && <Button size="icon-sm" variant="ghost" onClick={onSide} aria-label="Pôr ao lado do mapa" title="Pôr ao lado do mapa"><PanelRight /></Button>}
          <Button size="icon-sm" variant="ghost" onClick={() => go("min")} aria-label="Minimizar" title="Minimizar"><Minus /></Button>
          <Button size="icon-sm" variant="ghost" onClick={() => go(max ? "normal" : "max")} aria-label={max ? "Restaurar o tamanho" : "Maximizar"} title={max ? "Restaurar o tamanho" : "Maximizar"}>{max ? <Minimize2 /> : <Maximize2 />}</Button>
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Fechar a ficha" title="Fechar"><X /></Button>
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        {!max && EDGES.map(([n, dx, dy, cls]) => <span key={n} data-edge={n} aria-hidden="true" onPointerDown={resize(dx, dy)} className={cn("absolute z-10 touch-none", cls)} />)}
        {!max && (
          <button type="button" data-edge="se" aria-label="Mudar o tamanho da janela (arraste ou use as setas)" title="Arraste para mudar o tamanho" onPointerDown={resize(1, 1)} onKeyDown={resizeKey} className="absolute bottom-0 right-0 z-10 grid size-6 cursor-nwse-resize touch-none place-items-end rounded-br-2xl p-1 text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-9">
            <svg viewBox="0 0 10 10" className="size-2.5" aria-hidden="true"><path d="M9 1 1 9M9 5 5 9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" fill="none" /></svg>
          </button>
        )}
      </section>
      {min && (
        <div className="tw fixed bottom-4 left-3 z-[1130] flex items-center rounded-xl border bg-card text-card-foreground shadow-lg">
          <button type="button" onClick={() => go(back.current)} aria-label={`Voltar à ficha de ${title}`} className="flex min-h-11 max-w-56 items-center gap-2 rounded-xl px-3 text-sm font-semibold outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring" title="Voltar à ficha">
            <FileText className="size-4 shrink-0 text-primary" /> <span className="truncate max-sm:hidden">{title}</span>
          </button>
          <Button size="icon-sm" variant="ghost" className="mr-1 max-sm:hidden" onClick={onClose} aria-label="Fechar a ficha"><X /></Button>
        </div>
      )}
    </>,
    document.body
  );
}
