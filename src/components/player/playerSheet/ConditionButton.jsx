import React from "react";
import useLongPress from "@/lib/useLongPress";
import { cn } from "@/lib/utils";

/**
 * Botão de condição: toque aplica ou tira; segurar (ou Shift + clique) deixa imune, e repetir volta ao normal.
 * `className` vem da tela; aqui só entram o progresso de segurar e os gestos.
 */
export default function ConditionButton({ editable, immune, onToggle, onImmune, className, children, ...rest }) {
  const { handlers, holding } = useLongPress(
    () => editable && onImmune(),
    () => editable && !immune && onToggle()
  );
  // Junta os gestos com os da dica (Tooltip) que envolve o botão, sem apagar os dela.
  const merged = { ...rest };
  if (editable) for (const [k, fn] of Object.entries(handlers)) merged[k] = rest[k] ? (e) => (rest[k](e), fn(e)) : fn;
  return (
    <button
      type="button"
      {...merged}
      aria-disabled={!editable || immune}
      aria-description={editable ? (immune ? "Segure para deixar de ser imune." : "Segure para ficar imune.") : undefined}
      className={cn("relative touch-manipulation select-none overflow-hidden [-webkit-touch-callout:none]", className)}
    >
      {holding && <span aria-hidden="true" className="aq-hold pointer-events-none absolute inset-y-0 left-0 bg-primary/15" />}
      {children}
    </button>
  );
}

/** Imunidade ligada ou desligada; ao ficar imune, a condição ativa sai. */
export const toggleImmunity = (setPlayer, key) =>
  setPlayer((p) => {
    const immune = !p.immunities?.[key];
    return {
      ...p,
      immunities: { ...(p.immunities || {}), [key]: immune },
      ...(immune && p.statuses?.[key] ? { statuses: { ...p.statuses, [key]: false } } : {}),
    };
  });
