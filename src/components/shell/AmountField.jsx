import React from "react";
import SpinButtons from "./SpinButtons";
import { SumResult, useSumField } from "@/lib/sumField";
import { cn } from "@/lib/utils";

/**
 * Quantidade de dano, cura ou PM: setas que repetem ao segurar e conta no campo
 * ("12-3"; "+5" soma ao que já está). `value` e `onChange` usam texto, "" = vazio.
 */
export default function AmountField({ value, onChange, label = "Valor", autoFocus, className, inputClassName }) {
  const now = Math.max(0, parseInt(value, 10) || 0);
  const set = (n) => onChange(n ? String(n) : "");
  const { input, result } = useSumField({ value: now, onChange: set, min: 0, max: 9999, format: (n) => (n ? String(n) : "") });
  return (
    <span className={cn("relative flex overflow-visible rounded-lg border bg-background transition-shadow focus-within:border-primary focus-within:ring-[3px] focus-within:ring-ring/25", className)}>
      <input {...input} autoFocus={autoFocus} aria-label={label} placeholder="0" className={cn("w-full min-w-0 flex-1 bg-transparent px-1 text-center font-bold tabular-nums outline-none placeholder:text-muted-foreground/50", inputClassName)} />
      <SpinButtons className="rounded-r-[7px]" label={label.toLowerCase()} onStep={(n) => set(Math.max(0, Math.min(9999, now + n)))} />
      <SumResult value={result} />
    </span>
  );
}
