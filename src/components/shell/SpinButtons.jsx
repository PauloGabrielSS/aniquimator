import React from "react";
import { Minus, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { useHoldRepeat } from "@/lib/useHoldRepeat";

/**
 * Par de botões + / − empilhados na vertical, para ficar dentro de um campo.
 * Segurar repete (e acelera). onStep recebe +n ou −n.
 */
export default function SpinButtons({ onStep, disabled, className, label = "valor" }) {
  const up = useHoldRepeat((n) => onStep(n));
  const down = useHoldRepeat((n) => onStep(-n));
  const btn =
    "flex flex-1 items-center justify-center px-1.5 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground active:bg-primary/15 active:text-foreground focus-visible:bg-muted disabled:pointer-events-none disabled:opacity-40 select-none touch-none";
  return (
    <span
      data-slot="spin-buttons"
      className={cn("tw flex w-7 shrink-0 flex-col max-sm:w-[4.5rem] max-sm:flex-row-reverse self-stretch overflow-hidden border-l", className)}
    >
      <button type="button" tabIndex={-1} aria-label={`Aumentar ${label}`} title="Aumentar (segure para repetir)" disabled={disabled} className={cn(btn, "border-b max-sm:border-b-0 max-sm:border-l")} {...up}>
        <Plus className="size-3" strokeWidth={2.5} />
      </button>
      <button type="button" tabIndex={-1} aria-label={`Diminuir ${label}`} title="Diminuir (segure para repetir)" disabled={disabled} className={btn} {...down}>
        <Minus className="size-3" strokeWidth={2.5} />
      </button>
    </span>
  );
}
