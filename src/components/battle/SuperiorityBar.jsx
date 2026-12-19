import React from "react";
import { Minus, Plus, Scale } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { superiorityGain } from "../../libs/combat";

/** Marcador da regra opcional Superioridade: -5 (adversários) a 5 (jogadores). Sem `onChange`, só mostra. */
export default function SuperiorityBar({ value = 0, onChange, className }) {
  const side = (who, name) => {
    const mine = who === "pc" ? Math.max(0, value) : Math.max(0, -value);
    return (
      <span className={cn("flex items-center gap-1 text-xs", who === "npc" && "flex-row-reverse")}>
        <b className={cn(who === "pc" ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300")}>{name}</b>
        {onChange && (
          <>
            <Button size="icon-sm" variant="ghost" aria-label={`${name}: ganhar 1 Ponto de Superioridade`} title="Ganhar 1" onClick={() => onChange(superiorityGain(value, who))}><Plus /></Button>
            <Button size="icon-sm" variant="ghost" disabled={!mine} aria-label={`${name}: gastar 1 Ponto de Superioridade`} title="Gastar 1 em uma ação extra (um por turno)" onClick={() => onChange(superiorityGain(value, who, -1))}><Minus /></Button>
          </>
        )}
      </span>
    );
  };
  const text = value ? `${value > 0 ? "Jogadores" : "Adversários"} com ${Math.abs(value)}` : "Empate";
  return (
    <section aria-label="Superioridade" className={cn("flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border bg-card px-3 py-1.5 text-card-foreground", className)}>
      <span className="flex basis-full items-center justify-center gap-1.5 text-sm font-semibold sm:basis-auto"><Scale className="size-4 text-primary" /> Superioridade</span>
      {side("pc", "Jogadores")}
      <span role="img" aria-label={text} title={text} className="flex items-center gap-0.5">
        {[5, 4, 3, 2, 1, 0, -1, -2, -3, -4, -5].map((n) => {
          const on = n > 0 ? value >= n : n < 0 ? value <= n : value === 0;
          return <span key={n} className={cn("rounded-full border transition-colors", n ? "size-3" : "size-2", on ? (n > 0 ? "border-emerald-600 bg-emerald-600" : n < 0 ? "border-rose-600 bg-rose-600" : "border-primary bg-primary") : "bg-muted")} />;
        })}
      </span>
      {side("npc", "Adversários")}
    </section>
  );
}
