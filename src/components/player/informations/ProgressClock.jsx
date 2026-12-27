// Relógio de progresso (Fabula Ultima) clicável. Arquivo próprio para que a mesa e as notas
// usem o relógio sem carregar o editor de notas inteiro.
import React, { useEffect, useRef } from "react";
import { RotateCcw, X } from "lucide-react";
import CastFlash from "../spells/CastFlash";
import useTurnedOn from "../../../hooks/useTurnedOn";
import { cn } from "@/lib/utils";
import { playSfx } from "@/lib/sfx";

/** Relógio de progresso clicável (cada fatia marca/desmarca). */
export function ProgressClock({ clock, onChange, onRemove, onReset, editable, actions, lead }) {
  const n = Math.max(2, clock.sections || 4);
  const state = clock.state?.length === n ? clock.state : Array.from({ length: n }, (_, i) => !!clock.state?.[i]);
  const filled = state.filter(Boolean).length;
  const R = 40;
  const slice = (i) => {
    const a0 = (i / n) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => `${50 + R * Math.cos(a)} ${50 + R * Math.sin(a)}`;
    return `M50 50 L${p(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
  };
  // Clicar numa fatia preenche até ela (ou esvazia a partir dela, se já estava cheia).
  const click = (i) => {
    if (!onChange) return;
    const next = state.map((_, j) => (state[i] ? j < i : j <= i));
    onChange(next);
  };
  const done = filled === n;
  const completed = useTurnedOn(done);
  useEffect(() => void (completed && playSfx("quest")), [completed]);
  // De quantas fatias a animação parte: as novas entram uma depois da outra.
  const from = useRef(filled);
  useEffect(() => {
    from.current = filled;
  }, [filled]);
  return (
    <div className={cn("group relative isolate flex items-center gap-3 rounded-xl border bg-background/60 p-2.5", done && "border-primary/60 bg-primary/5")}>
      {completed && <CastFlash kind="arcane" strong />}
      {lead}
      <svg viewBox="0 0 100 100" className={cn("size-16 shrink-0", completed && "aq-clock-done")}>
        {state.map((on, i) => (
          <path
            key={i}
            d={slice(i)}
            onClick={() => click(i)}
            className={cn("stroke-background transition-colors", onChange && "cursor-pointer", "fill-muted", !on && "hover:fill-primary/30")}
            strokeWidth="2.5"
          />
        ))}
        {state.map((on, i) => (
          <path key={`f${i}`} d={slice(i)} className="aq-clock-slice" data-on={on ? "" : undefined} strokeWidth="2.5" style={{ transitionDelay: `${(on ? Math.max(0, i - from.current) : Math.max(0, from.current - 1 - i)) * 80}ms` }} />
        ))}
        <circle cx="50" cy="50" r={R} fill="none" className="stroke-border" strokeWidth="2" />
      </svg>
      <div className="min-w-0 flex-1">
        <p className="break-words sm:truncate text-sm font-semibold">{clock.name}</p>
        <p className={cn("text-xs tabular-nums", done ? "font-semibold text-primary" : "text-muted-foreground")}>
          {filled}/{n} {done ? "· completo!" : ""}
        </p>
        {/* Com ações extras, zerar e remover entram na mesma fileira, que quebra linha se faltar espaço. */}
        {actions && (
          <div className="-ml-1.5 mt-0.5 flex flex-wrap items-center gap-0.5">
            {actions}
            {editable && (
              <>
                <button type="button" onClick={onReset} title="Zerar" aria-label="Zerar relógio" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                  <RotateCcw className="size-3.5" />
                </button>
                <button type="button" onClick={onRemove} title="Remover" aria-label="Remover relógio" className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-red-500">
                  <X className="size-3.5" />
                </button>
              </>
            )}
          </div>
        )}
      </div>
      {editable && !actions && (
        <div className="flex flex-col gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
          <button type="button" onClick={onReset} title="Zerar" aria-label="Zerar relógio" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
            <RotateCcw className="size-3.5" />
          </button>
          <button type="button" onClick={onRemove} title="Remover" aria-label="Remover relógio" className="grid size-6 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-red-500">
            <X className="size-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
