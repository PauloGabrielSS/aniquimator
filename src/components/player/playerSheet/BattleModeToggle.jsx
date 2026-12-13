import React from "react";
import { motion } from "motion/react";
import { ScrollText, Swords } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: false, label: "Ficha de informações", short: "Informações", hint: "Traços, laços, rituais e notas", icon: ScrollText },
  { value: true, label: "Ficha de combate", short: "Combate", hint: "Controles, equipamento, habilidades e magias", icon: Swords },
];

/** Alternância entre a ficha de informações e a de combate (as duas sempre visíveis). */
export default function BattleModeToggle({ battleMode, setBattleMode }) {
  return (
    <div
      role="tablist"
      aria-label="Tipo de ficha"
      className="tw relative my-2.5 grid grid-cols-2 gap-1 rounded-2xl border bg-muted/60 p-1"
    >
      {OPTIONS.map((o) => {
        const active = !!battleMode === o.value;
        const Icon = o.icon;
        return (
          <button
            key={o.label}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => setBattleMode(o.value)}
            className={cn(
              "relative flex min-w-0 items-center justify-center gap-2.5 rounded-xl px-3 py-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
              active ? "text-foreground" : "text-muted-foreground hover:bg-background/50 hover:text-foreground"
            )}
          >
            {active && (
              <motion.span
                layoutId="battle-mode-pill"
                className="absolute inset-0 rounded-xl border border-primary/40 bg-card shadow-sm"
                transition={{ type: "spring", stiffness: 420, damping: 34 }}
              />
            )}
            <span
              className={cn(
                "relative grid size-8 shrink-0 place-items-center rounded-lg transition-colors",
                active ? "bg-primary text-primary-foreground" : "bg-background/70"
              )}
            >
              <Icon className="size-4" />
            </span>
            <span className="relative min-w-0">
              <span className="block truncate text-sm font-semibold">
                <span className="sm:hidden">{o.short}</span>
                <span className="hidden sm:inline">{o.label}</span>
              </span>
              <span className="hidden truncate text-xs text-muted-foreground md:block">{o.hint}</span>
            </span>
            {active && <span className="relative ml-auto hidden size-2 shrink-0 rounded-full bg-primary lg:block" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}
