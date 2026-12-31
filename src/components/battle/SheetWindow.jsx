// A ficha do jogador numa janela no meio do combate: arrasta pelo título, minimiza, maximiza,
// fecha ou vai para o lado do mapa. Minimizada, a ficha continua montada, no ponto em que estava.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, Maximize2, Minimize2, Minus, PanelRight, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SheetWindow({ title, isMobile, full, onFull, onClose, onSide, children }) {
  const [state, setState] = useState(isMobile ? "max" : "normal"); // "normal" | "max" | "min"
  const back = useRef(state); // para onde volta ao restaurar
  const box = useRef(null);
  const at = useRef({ x: 0, y: 0 }); // quanto saiu do centro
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
        className={cn("tw fixed z-[1130] m-auto flex-col overflow-hidden border bg-card text-card-foreground shadow-2xl", min ? "hidden" : "flex", max ? "inset-0 rounded-none sm:inset-3 sm:rounded-2xl" : "inset-0 h-[min(80dvh,48rem)] w-[min(94vw,40rem)] rounded-2xl")}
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
