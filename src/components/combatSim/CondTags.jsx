import React from "react";
import { cn } from "@/lib/utils";
import { statusName } from "../../libs/combat";
import { CONDITION_GLYPH, STATUS_ICON } from "../../libs/statusIcons";
import { attrShort } from "../../libs/combat";

/** Aumentos de dado de um NPC ({ insight: 1 }) no formato das etiquetas. */
export const npcBoosts = (npc) => Object.entries(npc?.combatStats?.dice || {}).filter(([, n]) => n).map(([k, n]) => ({ k, n, short: attrShort(k) }));

/**
 * Condições de um personagem na ordem do combate, conforme a configuração do painel:
 * "full" (ícone e nome), "icon" (só o ícone, nome ao passar o mouse) ou "none".
 */
const BOOST_SHORT = { dexUp: "DES", insUp: "AST", migUp: "VIG", wlpUp: "VON" };
/** Aumentos e diminuições vindos do resumo da mesa ({ dexUp: 1 }) no formato dos `boosts`. */
export const boostsOfState = (b) => Object.entries(b || {}).filter(([k, n]) => BOOST_SHORT[k] && n).map(([k, n]) => ({ k, n, short: BOOST_SHORT[k] }));

export default function CondTags({ list: all = [], boosts: given = [], bonus, mode = "full", className }) {
  // As chaves dexUp etc. não são condições: aparecem como "DES +1" junto dos aumentos.
  const list = all.filter((c) => !BOOST_SHORT[c]);
  const boosts = given.length ? given : boostsOfState(bonus);
  if (mode === "none" || (!list.length && !boosts.length)) return null;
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
      {/* Aumentos e diminuições de dado de atributo (ex.: AST +1) também contam como status. */}
      {boosts.map((b) => {
        const Icon = b.n > 0 ? STATUS_ICON.up : STATUS_ICON.down;
        const label = `${b.short} ${b.n > 0 ? "+" : "−"}${Math.abs(b.n)}`;
        return (
          <span key={b.k} className={cn("inline-flex items-center gap-0.5", b.n > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400")} title={`${label}: dado de ${b.short} ${b.n > 0 ? "aumentado" : "diminuído"}`} aria-label={mode === "icon" ? label : undefined} role={mode === "icon" ? "img" : undefined}>
            <Icon className="size-3.5 shrink-0" aria-hidden="true" />
            {mode === "full" ? <span>{label}</span> : <span className="text-[0.625rem] font-bold">{b.short}</span>}
          </span>
        );
      })}
    </span>
  );
}
