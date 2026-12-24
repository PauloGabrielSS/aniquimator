import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { ChevronDown, EyeOff, Info, Lock, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { damageType, detectDamageTypes } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";

export const RANK_LABELS = ["Básico", "Avançado", "Superior"];

/** Texto com negritos do markdown, sem margens de parágrafo. */
export function Md({ children, className }) {
  return (
    <div className={cn("text-sm leading-relaxed [&_p]:m-0 [&_p+p]:mt-2 [&_strong]:text-foreground", className)}>
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}

/** Explicação recolhível ("Como funciona"). */
export function HowItWorks({ children, title = "Como funciona" }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border bg-muted/30">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
        <Info className="size-4 text-primary" /> {title}
        <ChevronDown className={cn("ml-auto size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && <div className="px-4 pb-3 text-muted-foreground">{children}</div>}
    </div>
  );
}

/** Escada de graus (Básico → Avançado → Superior) com o atual destacado. */
export function RankLadder({ rank = 1, onEdit, isEditMode, hidden }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1 rounded-full border bg-muted/40 p-1">
        {RANK_LABELS.map((r, i) => {
          const on = i + 1 <= rank;
          const cur = i + 1 === rank;
          return (
            <span
              key={r}
              className={cn(
                "flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors",
                cur ? "bg-primary text-primary-foreground" : on ? "bg-primary/15 text-primary" : "text-muted-foreground"
              )}
            >
              {!on && <Lock className="size-3" />}
              {r}
            </span>
          );
        })}
      </div>
      {hidden && (
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <EyeOff className="size-3.5" /> Oculto na ficha
        </span>
      )}
      {isEditMode && onEdit && (
        <Button size="sm" variant="outline" className="ml-auto" onClick={onEdit}>
          <Pencil className="size-3.5" /> Mudar grau
        </Button>
      )}
    </div>
  );
}

/** Cabeçalho de seção dentro do card. */
export function PartTitle({ icon: Icon, children, right, locked }) {
  return (
    <div className="flex items-center gap-2">
      {Icon && (
        <span className={cn("grid size-7 place-items-center rounded-lg", locked ? "bg-muted text-muted-foreground" : "bg-primary/15 text-primary")}>
          <Icon className="size-4" />
        </span>
      )}
      <h4 className={cn("text-sm font-bold uppercase tracking-wide", locked && "text-muted-foreground")}>{children}</h4>
      {right && <div className="ml-auto flex items-center gap-2">{right}</div>}
    </div>
  );
}

/** Chips dos tipos de dano citados num texto. */
export function DamageChips({ text, className }) {
  const types = detectDamageTypes(text);
  if (!types.length) return null;
  return (
    <span className={cn("flex flex-wrap gap-1", className)}>
      {types.map((k) => {
        const d = damageType(k);
        return (
          <span
            key={k}
            className="inline-flex items-center gap-1 rounded-full border px-1.5 py-px text-[0.6875rem] font-semibold"
            style={{ borderColor: d.color + "80", color: d.color, background: d.color + "14" }}
          >
            <span className="inline-flex size-3.5 items-center [&_svg]:size-3.5">
              <TypeIcon type={k} />
            </span>
            {d.label}
          </span>
        );
      })}
    </span>
  );
}

/** Cor do primeiro tipo de dano do texto (para bordas). */
export function damageColor(text) {
  const k = detectDamageTypes(text)[0];
  return k ? damageType(k).color : null;
}
