import React from "react";
import { Crown, Eye, Pencil } from "lucide-react";
import { cn } from "@/lib/utils";

const MODES = [
  [false, "Visualizar", Eye],
  [true, "Editar", Pencil],
];

/** Faixa do mestre na ficha de um jogador: alterna entre só ver e editar. */
export default function MasterMode({ editing, onChange, owner }) {
  return (
    <div className={cn("tw mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-xl border px-3 py-2 transition-colors", editing ? "border-amber-500/60 bg-amber-500/10" : "bg-card")}>
      <div className="flex min-w-0 flex-1 basis-52 items-center gap-2.5">
        <Crown className={cn("size-4 shrink-0", editing ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")} aria-hidden />
        <p className="m-0 min-w-0 text-sm leading-snug" role="status">
          <b className="font-semibold">{editing ? "Editando como mestre" : "Você é o mestre"}</b>
          <span className="block text-xs text-muted-foreground">
            {editing ? `Cada mudança é salva na ficha de ${owner || "quem joga"}.` : `Ficha de ${owner || "um jogador"}, só para ver.`}
          </span>
        </p>
      </div>
      <div className="flex rounded-lg border bg-muted/60 p-0.5" role="group" aria-label="Modo da ficha">
        {MODES.map(([value, label, Icon]) => (
          <button
            key={label}
            type="button"
            aria-pressed={editing === value}
            onClick={() => onChange(value)}
            className={cn(
              "flex min-h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              editing !== value ? "text-muted-foreground hover:text-foreground" : value ? "bg-amber-500 text-black shadow-sm" : "bg-background text-foreground shadow-sm"
            )}
          >
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>
    </div>
  );
}
