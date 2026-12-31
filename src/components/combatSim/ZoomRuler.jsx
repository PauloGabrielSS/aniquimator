// Régua do zoom do mapa: mostra a % enquanto a pessoa aproxima ou afasta e some depois; com o mouse em cima, volta.
// Arrastar (ou as setas do teclado) muda o zoom. No toque ela só mostra: o zoom é com dois dedos.
import React from "react";
import { cn } from "@/lib/utils";

const MARKS = [0.25, 0.5, 1, 1.5, 2, 3, 4];

export default function ZoomRuler({ k, min, max, show, onZoom }) {
  const at = (v) => (1 - Math.log(v / min) / Math.log(max / min)) * 100; // escala logarítmica: dobrar ocupa sempre o mesmo espaço
  const pct = Math.round(k * 100);
  const drag = (e) => {
    e.stopPropagation();
    if (e.button > 0) return;
    const el = e.currentTarget;
    el.setPointerCapture?.(e.pointerId);
    const go = (m) => {
      const r = el.getBoundingClientRect();
      const t = Math.max(0, Math.min(1, (m.clientY - r.top) / r.height));
      onZoom(min * (max / min) ** (1 - t));
    };
    const stop = () => ["pointermove", "pointerup", "pointercancel"].forEach((n, i) => el.removeEventListener(n, i ? stop : go));
    go(e);
    el.addEventListener("pointermove", go);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  const key = (e) => {
    const by = { ArrowUp: 1.1, ArrowRight: 1.1, ArrowDown: 1 / 1.1, ArrowLeft: 1 / 1.1 }[e.key];
    if (!by) return;
    e.preventDefault();
    onZoom(k * by);
  };
  return (
    <div
      data-show={show || undefined}
      className="absolute right-13 top-3 z-20 pointer-coarse:right-16 rounded-xl border bg-background/90 px-1 py-3.5 text-foreground opacity-0 shadow-lg backdrop-blur-sm transition-opacity duration-200 focus-within:opacity-100 hover:opacity-100 data-show:opacity-100 motion-reduce:transition-none pointer-coarse:pointer-events-none"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => e.stopPropagation()}
    >
      <div
        role="slider"
        tabIndex={0}
        aria-label="Zoom do mapa"
        aria-orientation="vertical"
        aria-valuemin={Math.round(min * 100)}
        aria-valuemax={Math.round(max * 100)}
        aria-valuenow={pct}
        aria-valuetext={`${pct}%`}
        onPointerDown={drag}
        onKeyDown={key}
        className="relative h-36 w-14 cursor-ns-resize touch-none rounded outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {MARKS.filter((m) => m >= min && m <= max).map((m) => (
          <span key={m} className="absolute left-1 flex -translate-y-1/2 items-center gap-1 text-[0.625rem] leading-none tabular-nums text-muted-foreground" style={{ top: `${at(m)}%` }}>
            <span className={cn("h-px bg-current", m === 1 ? "w-3" : "w-2")} /> {Math.abs(Math.log(k / m)) > 0.16 && `${m * 100}%`}
          </span>
        ))}
        <span className="absolute left-0 flex w-full -translate-y-1/2 items-center" style={{ top: `${at(Math.max(min, Math.min(max, k)))}%` }}>
          <span className="h-0.5 w-3 rounded bg-primary" />
          <span className="rounded-md bg-primary px-1.5 py-0.5 text-[0.6875rem] font-bold leading-none tabular-nums text-primary-foreground">{pct}%</span>
        </span>
      </div>
    </div>
  );
}
