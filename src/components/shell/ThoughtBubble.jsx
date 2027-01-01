import React, { Suspense, lazy, useState } from "react";
import { motion } from "motion/react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motionPref";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { MOODS, moodOf } from "@/libs/moods";
import { SPRING } from "@/lib/motion";

const EmojiGrid = lazy(() => import("./EmojiGrid"));

/**
 * Balão de pensamento com a emoção (emoji e o nome em letra pequena), acima do retrato:
 * só o canto de baixo e as bolinhas encostam na foto. O pai precisa de `relative`.
 * `size`: "xs" (barra rápida da ficha: só o emoji, no canto), "sm" (mesa, galeria e NPC).
 * Flutua de leve (aq-bubble em tailwind.css), parado com menos animação.
 */
export function ThoughtBubble({ mood, size = "sm", className }) {
  const reduce = useReducedMotion();
  const m = moodOf(mood);
  if (!m) return null;
  const tiny = size === "xs";
  return (
    <motion.span
      key={m.emoji + m.label}
      role="img"
      aria-label={`Emoção: ${m.label || m.emoji}`}
      title={m.label || undefined}
      initial={reduce ? false : { opacity: 0, scale: 0.6, y: 4 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ ...SPRING }}
      data-slot="thought-bubble"
      className={cn("pointer-events-auto absolute z-20 select-none", tiny ? "-right-3 -top-3" : "bottom-[calc(100%-4px)] left-[55%]", className)}
    >
      <span className="aq-bubble block">
        {tiny ? (
          <span className="grid size-5 place-items-center rounded-full border bg-card text-[0.6875rem] shadow-md">
            <span className="leading-none">{m.emoji}</span>
          </span>
        ) : (
          <span className="flex items-center gap-1 whitespace-nowrap rounded-full border bg-card py-0.5 pl-1 pr-1.5 shadow-md">
            <span className="text-sm leading-none">{m.emoji}</span>
            {m.label && <span className="max-w-[7.5rem] truncate text-[0.625rem] font-semibold leading-none text-foreground/80">{m.label}</span>}
          </span>
        )}
        {/* Bolinhas do pensamento, descendo até o retrato */}
        <span className={cn("aq-bubble-dot absolute rounded-full border bg-card", tiny ? "-bottom-0.5 -left-0.5 size-1.5" : "-bottom-1 left-0.5 size-1.5")} />
        {!tiny && <span className="aq-bubble-dot absolute -bottom-2 -left-0.5 size-1 rounded-full border bg-card [animation-delay:.4s]" />}
      </span>
    </motion.span>
  );
}

/**
 * Botão que abre a escolha de emoção: as prontas, ou qualquer emoji (todos, com
 * busca) com um nome escrito pela pessoa. O × ao lado tira a emoção.
 * Sem emoção definida, fica só o balão 💭; o convite para definir abre ao passar o mouse ou com o foco.
 */
export function MoodPicker({ mood, onChange, className, label = "Emoção" }) {
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const m = moodOf(mood);
  const [custom, setCustom] = useState("");
  const pick = (v) => {
    onChange(v);
    setOpen(false);
  };
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-0.5", className)}>
      <Popover open={open} onOpenChange={(o) => (setOpen(o), o && (setCustom(m && !MOODS.some((x) => x.label === m.label) ? m.label : ""), setAll(false)))}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="group/mood inline-flex min-h-6 min-w-0 items-center rounded-full border bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground outline-none transition-colors hover:border-primary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={m ? `${label}: ${m.label || m.emoji}. Mudar` : `Escolher ${label.toLowerCase()}`}
          >
            <span className="shrink-0 text-sm leading-none">{m ? m.emoji : "💭"}</span>
            {/* Definida: uma linha só, rótulo comprido termina em reticências (o texto inteiro fica no title). */}
            {m ? (
              <span className="ml-1 min-w-0 truncate" title={m.label || undefined}>{m.label || label}</span>
            ) : (
              <span className={cn("grid grid-cols-[0fr] transition-[grid-template-columns] duration-200 ease-out group-hover/mood:grid-cols-[1fr] group-focus-visible/mood:grid-cols-[1fr] motion-reduce:transition-none", open && "grid-cols-[1fr]")}>
                <span className="overflow-hidden whitespace-nowrap"><span className="pl-1">Definir {label.toLowerCase()}</span></span>
              </span>
            )}
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="tw w-80 p-2">
          <input
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && custom.trim()) pick({ emoji: m?.emoji || "💭", label: custom.trim().slice(0, 30) });
            }}
            maxLength={30}
            placeholder="Nome da emoção (opcional, ex.: Nervoso)"
            aria-label="Nome da emoção"
            className="mb-2 h-8 w-full rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <div className="mb-2 flex gap-1 rounded-lg bg-muted p-0.5 text-xs font-medium" role="tablist">
            {[[false, "Emoções"], [true, "Todos os emojis"]].map(([v, t]) => (
              <button key={t} type="button" role="tab" aria-selected={all === v} onClick={() => setAll(v)} className={cn("flex-1 rounded-md py-1", all === v ? "bg-background shadow-sm" : "text-muted-foreground")}>
                {t}
              </button>
            ))}
          </div>
          {all ? (
            <Suspense fallback={<p className="grid h-64 place-items-center text-xs text-muted-foreground">Carregando emojis…</p>}>
              <EmojiGrid onPick={(emoji) => pick({ emoji, label: custom.trim().slice(0, 30) })} />
            </Suspense>
          ) : (
            <div className="grid grid-cols-4 gap-1">
              {MOODS.map((x) => (
                <button
                  key={x.label}
                  type="button"
                  onClick={() => pick(custom.trim() ? { emoji: x.emoji, label: custom.trim().slice(0, 30) } : x)}
                  aria-pressed={m?.label === x.label}
                  className={cn("flex flex-col items-center gap-0.5 rounded-lg border px-1 py-1.5 text-[0.625rem] font-medium leading-tight", m?.label === x.label ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted")}
                >
                  <span className="text-lg leading-none">{x.emoji}</span>
                  {x.label}
                </button>
              ))}
            </div>
          )}
          <p className="mt-1.5 px-0.5 text-[0.625rem] text-muted-foreground">Aparece num balão no retrato, nas outras abas, na galeria e na mesa.</p>
        </PopoverContent>
      </Popover>
      {m && (
        <button type="button" onClick={() => onChange(null)} title="Tirar a emoção" aria-label="Tirar a emoção" className="grid size-5 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring">
          <X className="size-3" />
        </button>
      )}
    </span>
  );
}
