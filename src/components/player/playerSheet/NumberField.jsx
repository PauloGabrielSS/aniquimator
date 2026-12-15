import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/** Soma e subtrai uma conta simples ("12-2", "30+5-8"). Começando com + ou −, parte do valor atual. */
export function evalAmount(text, current = 0) {
  const t = String(text || "").replace(/\s+/g, "").replace(/−/g, "-");
  if (!t || !/^[+-]?\d+([+-]\d+)*$/.test(t)) return null;
  const parts = t.match(/[+-]?\d+/g) || [];
  const sum = parts.reduce((s, p) => s + Number(p), 0);
  return /^[+-]/.test(t) ? (Number(current) || 0) + sum : sum;
}

/**
 * Campo numérico editável no lugar. Aceita o valor, uma conta ("12-2", "20+5")
 * ou uma mudança relativa ("-12", "+5"). Mostra o resultado enquanto digita;
 * confirma ao sair do campo ou com Enter; Esc desfaz.
 */
export default function NumberField({ value, max, min = 0, onCommit, ariaLabel, className }) {
  const [draft, setDraft] = useState(String(value ?? 0));
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!editing) setDraft(String(value ?? 0));
  }, [value, editing]);

  const reset = () => setDraft(String(value ?? 0));
  const top = Number.isFinite(max) && max !== null ? max : 99999999;
  const clamp = (n) => Math.max(min, Math.min(top, Math.round(n)));
  const raw = evalAmount(draft, value);
  const isExpr = editing && raw !== null && !/^\d+$/.test(draft.trim());

  const commit = () => {
    setEditing(false);
    if (raw === null) return reset();
    const next = clamp(raw);
    setDraft(String(next));
    if (next !== value) onCommit(next);
  };

  return (
    <span className="relative inline-flex">
      <input
        data-slot="number-field"
        value={draft}
        inputMode="text"
        aria-label={ariaLabel}
        title="Digite o valor, uma conta (12-2, 20+5) ou -10 / +5 para somar ao atual"
        onFocus={(e) => {
          setEditing(true);
          e.target.select();
        }}
        onChange={(e) => setDraft(e.target.value.replace(/[^\d+\-−\s]/g, "").slice(0, 16))}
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
          "h-9 w-16 rounded-lg border bg-background text-center text-base font-semibold tabular-nums text-foreground outline-none transition-[width,box-shadow] focus:border-primary focus:ring-[3px] focus:ring-ring/25",
          isExpr && "w-24",
          editing && draft.trim() && raw === null && "border-rose-500",
          className,
          isExpr && "w-24"
        )}
      />
      {isExpr && (
        <span className="pointer-events-none absolute left-1/2 top-full z-30 mt-1 -translate-x-1/2 whitespace-nowrap rounded-md bg-foreground px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-background shadow">
          = {clamp(raw)}
          {raw !== clamp(raw) && <span className="opacity-70"> (limite)</span>}
        </span>
      )}
    </span>
  );
}
