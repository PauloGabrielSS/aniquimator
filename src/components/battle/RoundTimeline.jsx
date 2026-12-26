import React from "react";
import { cn } from "@/lib/utils";

/**
 * Quem já agiu nesta rodada, na ordem. Muda a cada turno, então não anima:
 * só uma fila de retratos pequenos com o número da vez.
 * items = [{ key, name, img, skip?, side: "pc" | "npc" }]
 */
export default function RoundTimeline({ items = [], className }) {
  if (!items.length) return null;
  return (
    <ol aria-label="Ordem desta rodada" className={cn("m-0 flex min-w-0 list-none items-center gap-1.5 overflow-x-auto p-0 text-xs", className)}>
      <li className="shrink-0 pr-1 font-medium text-muted-foreground">Nesta rodada</li>
      {items.map((x, i) => (
        <li key={`${x.key}-${i}`} title={`${i + 1}. ${x.name}${x.skip ? " (pulou)" : ""}`} className={cn("flex shrink-0 items-center gap-1 rounded-full border bg-background/70 py-0.5 pl-0.5 pr-2", x.skip && "opacity-60", x.side === "npc" ? "border-rose-500/30" : "border-sky-500/30")}>
          <span className="relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-full bg-muted text-[0.625rem] font-semibold">
            {x.img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${x.img}")` }} /> : (x.name || "?").slice(0, 1)}
          </span>
          <span className="max-w-[7rem] truncate">{x.name}</span>
          {x.skip && <span className="text-muted-foreground">pulou</span>}
        </li>
      ))}
    </ol>
  );
}
