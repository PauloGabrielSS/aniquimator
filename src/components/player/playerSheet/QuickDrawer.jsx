import React, { useEffect, useRef } from "react";
import { X, Zap } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Lateral de ações rápidas nas telas em que ela não cabe ao lado da ficha: uma gaveta na borda direita.
 * `handle`: a puxadeira presa à borda (celular); no tablet, quem abre é a coluna de ícones.
 * O conteúdo fica sempre montado: preparar um ataque fecha a gaveta, e a barra de rolagem que nasce dele continua.
 */
export default function QuickDrawer({ open, onOpenChange, handle = false, highlight = false, children }) {
  const box = useRef(null);
  const from = useRef(null);
  const puller = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const back = document.activeElement;
    box.current?.focus({ preventScroll: true });
    // Uma janela aberta por cima trata o próprio Esc.
    const esc = (e) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[role="dialog"][data-state="open"]') && onOpenChange(false);
    window.addEventListener("keydown", esc);
    return () => {
      window.removeEventListener("keydown", esc);
      (back?.isConnected && back !== document.body ? back : puller.current)?.focus?.({ preventScroll: true });
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  // Arrastar para a direita fecha. Um toque numa janela aberta daqui chega pelo React, mas não é da gaveta.
  const inside = (e) => box.current?.contains(e.target);
  const start = (e) => (from.current = inside(e) && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null);
  const end = (e) => {
    const s = from.current;
    from.current = null;
    if (!s) return;
    const dx = e.changedTouches[0].clientX - s.x;
    if (dx > 60 && Math.abs(e.changedTouches[0].clientY - s.y) < dx * 0.6) onOpenChange(false);
  };
  return (
    <div className="tw">
      {handle && (
        <button
          ref={puller}
          type="button"
          aria-expanded={open}
          onClick={() => onOpenChange(true)}
          className={cn(
            "fixed right-0 top-1/2 z-[1050] flex h-24 w-6 -translate-y-1/2 touch-manipulation select-none flex-col items-center justify-center gap-1.5 rounded-l-xl bg-primary text-primary-foreground shadow-lg outline-none transition-[translate,opacity] duration-200 before:absolute before:inset-y-0 before:-left-4 before:right-0 focus-visible:ring-2 focus-visible:ring-ring",
            open && "pointer-events-none translate-x-full opacity-0",
            highlight && "ring-2 ring-amber-400"
          )}
        >
          <Zap className="size-3.5" />
          <span className="rotate-180 text-xs font-semibold [writing-mode:vertical-rl]">Ações</span>
        </button>
      )}
      <div aria-hidden="true" onClick={() => onOpenChange(false)} className={cn("fixed inset-0 z-[1150] bg-black/40 transition-opacity duration-200", !open && "pointer-events-none opacity-0")} />
      <aside
        ref={box}
        tabIndex={-1}
        aria-label="Ações rápidas"
        inert={!open}
        onTouchStart={start}
        onTouchEnd={end}
        className={cn(
          "fixed inset-y-0 right-0 z-[1160] flex w-[min(21rem,88vw)] flex-col gap-3 overflow-y-auto overscroll-contain border-l bg-background p-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-xl outline-none transition-[translate,visibility] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none",
          !open && "invisible translate-x-full"
        )}
      >
        <button type="button" onClick={() => onOpenChange(false)} className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border bg-card text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
          <X className="size-4" /> Fechar
        </button>
        {children}
      </aside>
    </div>
  );
}
