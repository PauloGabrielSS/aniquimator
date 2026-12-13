import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Campo numérico editável no lugar. Aceita digitar o valor ou uma conta
 * relativa ("-12", "+5"). Confirma ao sair do campo ou com Enter; Esc desfaz.
 */
export default function NumberField({ value, max, min = 0, onCommit, ariaLabel, className }) {
  const [draft, setDraft] = useState(String(value ?? 0));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(String(value ?? 0));
  }, [value, editing]);

  const reset = () => setDraft(String(value ?? 0));

  const commit = () => {
    setEditing(false);
    const text = draft.trim();
    let next;
    if (/^[+-]\d+$/.test(text)) next = (Number(value) || 0) + Number(text);
    else if (/^\d+$/.test(text)) next = Number(text);
    else return reset();
    const top = Number.isFinite(max) && max !== null ? max : 99999999;
    next = Math.max(min, Math.min(top, Math.round(next)));
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  return (
    <input
      data-slot="number-field"
      value={draft}
      inputMode="numeric"
      aria-label={ariaLabel}
      title="Digite o valor, ou -10 / +5 para somar"
      onFocus={(e) => {
        setEditing(true);
        e.target.select();
      }}
      onChange={(e) => setDraft(e.target.value.replace(/[^\d+-]/g, "").slice(0, 9))}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        if (e.key === "Escape") {
          reset();
          setEditing(false);
          e.currentTarget.blur();
        }
      }}
      className={cn(
        "h-9 w-16 rounded-lg border bg-background text-center text-base font-semibold tabular-nums text-foreground outline-none transition-shadow focus:border-primary focus:ring-[3px] focus:ring-ring/25",
        className
      )}
    />
  );
}
