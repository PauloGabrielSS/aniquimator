import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ChevronDown, Eye, EyeOff, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { skillChange } from "../../libs/skillChange";
import { SkillBar, fmtSP, useNpcSkillData } from "./NpcSkillMeter";

const KEY = "aniq.npcSkillIsland"; // "open" | "min" | "dim", só neste aparelho
const readMode = () => {
  try {
    const v = localStorage.getItem(KEY);
    if (["open", "min", "dim"].includes(v)) return v;
  } catch {
    /* sem armazenamento */
  }
  return window.innerWidth < 640 ? "min" : "open";
};
const iconBtn = "grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground outline-none transition-[background-color,color,transform] duration-150 hover:bg-accent hover:text-foreground active:scale-95 focus-visible:ring-2 focus-visible:ring-ring/50 [&_svg]:size-4";

/**
 * Pontos de habilidade numa ilha no rodapé do editor de NPC. Aberta, recolhida (só o número) ou
 * discreta (quase transparente até passar o mouse). Quando um gasto muda, avisa por um instante o quê.
 */
export default function NpcSkillIsland({ npc }) {
  const data = useNpcSkillData(npc);
  const [mode, setMode] = useState(readMode);
  const [note, setNote] = useState(null); // { id, delta, label }
  const prev = useRef(data);
  const still = useReducedMotion();
  const left = data.avail - data.used;

  useEffect(() => {
    const change = skillChange(prev.current, data);
    prev.current = data;
    if (change) setNote({ ...change, id: Date.now() });
  }, [data]);
  useEffect(() => {
    if (!note) return undefined;
    const t = setTimeout(() => setNote(null), 2400);
    return () => clearTimeout(t);
  }, [note]);

  const change = (m) => {
    setMode(m);
    try {
      localStorage.setItem(KEY, m);
    } catch {
      /* vale só nesta visita */
    }
  };
  const tone = left < 0 ? "text-rose-700 dark:text-rose-400" : left === 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground";
  const word = left < 0 ? "acima do limite" : left > 0 && left <= 1 ? "livre" : "livres";
  const count = (
    <span className={cn("flex items-baseline gap-1.5 whitespace-nowrap", tone)}>
      <b className="text-xl font-bold tabular-nums">{fmtSP(Math.abs(left))}</b>
      <span className="text-xs font-medium">{word}</span>
    </span>
  );
  const shell = cn("pointer-events-auto border bg-popover text-popover-foreground shadow-xl shadow-black/30", left < 0 && "border-rose-500/60");
  const enter = still ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 };

  return createPortal(
    <div className="tw pointer-events-none fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-40 flex flex-col items-center gap-1.5 px-3" role="region" aria-label="Pontos de habilidade do NPC">
      {/* O que acabou de mudar */}
      <div aria-live="polite">
        <AnimatePresence mode="popLayout">
          {note && (
            <motion.p
              key={note.id}
              initial={enter}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.15 } }}
              transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
              className="m-0 flex items-center gap-2 rounded-full border bg-popover py-1 pl-1 pr-3 text-xs font-medium text-popover-foreground shadow-lg shadow-black/25"
            >
              <span className={cn("rounded-full px-2 py-0.5 font-bold tabular-nums", note.delta < 0 ? "bg-rose-500/15 text-rose-700 dark:text-rose-300" : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300")}>
                {note.delta < 0 ? "−" : "+"}{fmtSP(Math.abs(note.delta))}
              </span>
              {note.label}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {mode === "min" ? (
        <motion.button key="min" type="button" initial={enter} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} onClick={() => change("open")} aria-label={`${fmtSP(Math.abs(left))} ${word}. Abrir os pontos de habilidade`} className={cn(shell, "flex min-h-10 items-center gap-2 rounded-full px-4 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/50")}>
          <Star className="size-3.5 text-primary" /> {count}
        </motion.button>
      ) : (
        <motion.div key="open" initial={enter} animate={{ opacity: 1, y: 0, scale: 1 }} transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }} className="max-w-full">
          <div className={cn(shell, "flex max-w-full items-center gap-3 rounded-3xl py-1.5 pl-4 pr-1.5 transition-opacity duration-200 sm:gap-4", mode === "dim" && !note && "opacity-30 hover:opacity-100 focus-within:opacity-100")}>
            {count}
            <SkillBar data={data} legend className="w-72 min-w-0 shrink py-1 sm:w-80" />
            <span className="flex shrink-0">
              <button type="button" aria-pressed={mode === "dim"} aria-label={mode === "dim" ? "Deixar sempre visível" : "Deixar discreta"} title={mode === "dim" ? "Deixar sempre visível" : "Deixar discreta"} onClick={(e) => (change(mode === "dim" ? "open" : "dim"), e.currentTarget.blur())} className={iconBtn}>
                {mode === "dim" ? <EyeOff /> : <Eye />}
              </button>
              <button type="button" aria-label="Recolher" title="Recolher" onClick={() => change("min")} className={iconBtn}>
                <ChevronDown />
              </button>
            </span>
          </div>
        </motion.div>
      )}
    </div>,
    document.body
  );
}
