import React from "react";
import { cn } from "@/lib/utils";
import { statusName } from "../../libs/combat";
import { CONDITION_GLYPH } from "../../libs/statusIcons";

/**
 * Condições de um personagem na ordem do combate, conforme a configuração do painel:
 * "full" (ícone e nome), "icon" (só o ícone, nome ao passar o mouse) ou "none".
 */
export default function CondTags({ list = [], mode = "full", className }) {
  if (mode === "none" || !list.length) return null;
  return (
    <span className={cn("inline-flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-amber-700 dark:text-amber-400", className)}>
      {list.map((c) => {
        const Icon = CONDITION_GLYPH[String(c).toLowerCase()];
        const name = statusName(c);
        return (
          <span key={c} className="inline-flex items-center gap-0.5" title={name} aria-label={mode === "icon" ? name : undefined} role={mode === "icon" ? "img" : undefined}>
            {Icon && <Icon className="size-3.5 shrink-0" aria-hidden="true" />}
            {(mode === "full" || !Icon) && <span>{name}</span>}
          </span>
        );
      })}
    </span>
  );
}
