import React from "react";
import { motion } from "motion/react";
import { ArrowLeftRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { SHEET_MODES } from "./BattleModeToggle";

/**
 * Versão discreta do seletor de ficha, para quando ele já saiu da tela:
 * diz em qual ficha você está e troca para a outra.
 */
export default function SheetModePill({ battleMode, onSwitch, className }) {
  const now = SHEET_MODES.find((o) => o.value === !!battleMode);
  const other = SHEET_MODES.find((o) => o.value === !battleMode);
  const Icon = now.icon;
  return (
    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className={cn("pointer-events-none mt-1.5 flex justify-center", className)}>
      <div className="pointer-events-auto flex items-center rounded-full border bg-card/85 text-xs shadow-sm backdrop-blur-md">
        <span className="flex items-center gap-1.5 py-1 pl-2.5 pr-2 font-semibold text-primary" role="status">
          <Icon className="size-3.5" /> {now.label}
        </span>
        <button
          type="button"
          onClick={onSwitch}
          aria-label={`Ir para a ${other.label.toLowerCase()}`}
          title={`Ir para a ${other.label.toLowerCase()}`}
          className="flex min-h-8 items-center gap-1.5 rounded-r-full border-l py-1 pl-2 pr-3 text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring sm:min-h-7"
        >
          <ArrowLeftRight className="size-3" /> {other.short}
        </button>
      </div>
    </motion.div>
  );
}
