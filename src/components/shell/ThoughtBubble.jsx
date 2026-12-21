import React, { useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motionPref";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MOODS, moodOf } from "@/libs/moods";

/**
 * Balão de pensamento com a emoção, para pôr sobre o canto de um retrato
 * (o pai precisa de `relative`). `size`: "sm" na mesa e na galeria, "md" na ficha.
 */
export function ThoughtBubble({ mood, size = "sm", className }) {
  const reduce = useReducedMotion();
  const m = moodOf(mood);
  if (!m) return null;
  const big = size === "md";
  return (
    <motion.span
      key={m.emoji + m.label}
      role="img"
      aria-label={`Emoção: ${m.label || m.emoji}`}
      title={m.label || undefined}
      initial={reduce ? false : { opacity: 0, scale: 0.6, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      data-slot="thought-bubble"
      className={cn("pointer-events-auto absolute z-20 select-none", big ? "-right-3 -top-4" : "-right-3.5 -top-3.5", className)}
    >
      <span className={cn("relative grid place-items-center rounded-full border bg-card shadow-md", big ? "size-10 text-2xl" : "size-7 text-base")}>
        <span className="leading-none">{m.emoji}</span>
      </span>
      {/* Bolinhas do pensamento, descendo até o retrato */}
      <span className={cn("absolute rounded-full border bg-card shadow-sm", big ? "-bottom-1 left-0.5 size-2.5" : "-bottom-1 left-0 size-2")} />
      <span className={cn("absolute rounded-full border bg-card", big ? "-bottom-2.5 -left-1 size-1.5" : "-bottom-2 -left-1 size-1")} />
    </motion.span>
  );
}

/** Botão que abre a escolha de emoção (lista pronta e uma escrita pela pessoa). */
export function MoodPicker({ mood, onChange, className, label = "Emoção" }) {
  const [open, setOpen] = useState(false);
  const m = moodOf(mood);
  const [custom, setCustom] = useState("");
  const pick = (v) => {
    onChange(v);
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={(o) => (setOpen(o), o && setCustom(""))}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn("inline-flex items-center gap-1 rounded-full border bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-primary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", className)}
          aria-label={m ? `${label}: ${m.label || m.emoji}. Mudar` : `Escolher ${label.toLowerCase()}`}
        >
          <span className="text-sm leading-none">{m ? m.emoji : "💭"}</span>
          {m ? m.label || label : label}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-72 p-2">
        <p className="mb-1.5 px-0.5 text-[11px] font-semibold text-muted-foreground">Como está agora? Aparece num balão no retrato.</p>
        <div className="grid grid-cols-4 gap-1">
          {MOODS.map((x) => (
            <button
              key={x.label}
              type="button"
              onClick={() => pick(x)}
              aria-pressed={m?.label === x.label}
              className={cn("flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-[10px] font-medium leading-tight", m?.label === x.label ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted")}
            >
              <span className="text-lg leading-none">{x.emoji}</span>
              {x.label}
            </button>
          ))}
        </div>
        <form
          className="mt-2 flex gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            const l = custom.trim();
            if (l) pick({ emoji: m?.emoji || "💭", label: l.slice(0, 30) });
          }}
        >
          <input value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={30} placeholder="Outra emoção…" aria-label="Escrever outra emoção" className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
          <button type="submit" disabled={!custom.trim()} className="h-8 rounded-md bg-primary px-2.5 text-xs font-semibold text-primary-foreground disabled:opacity-40">Usar</button>
        </form>
        {m && (
          <button type="button" onClick={() => pick(null)} className="mt-1.5 flex w-full items-center justify-center gap-1 rounded-md py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground">
            <X className="size-3" /> Tirar a emoção
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
