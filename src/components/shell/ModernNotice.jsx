import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { getSheetVisual, setSheetVisual } from "@/lib/sheetVisual";
import { a11y } from "@/lib/a11y";

// Convite para o visual Moderno da ficha. Aparece uma única vez por pessoa (a marca vai junto com as
// preferências da conta), só no computador, e sai sozinho depois de um tempo.
export const NOTICE_KEY = "aniq.modernoAviso";
const STAY = 30000;

const pending = () => {
  try {
    return !localStorage.getItem(NOTICE_KEY) && getSheetVisual() !== "tabs" && window.matchMedia("(min-width: 1024px)").matches;
  } catch {
    return false; // sem armazenamento não dá para lembrar: melhor não repetir
  }
};

export default function ModernNotice() {
  const [open, setOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const calm = useReducedMotion();
  const left = useRef(STAY);

  // Espera um pouco: as preferências da conta podem chegar e já trazer o aviso como visto.
  useEffect(() => {
    const t = setTimeout(() => {
      if (!pending()) return;
      localStorage.setItem(NOTICE_KEY, "1");
      setOpen(true);
    }, 2500);
    return () => clearTimeout(t);
  }, []);

  // A contagem para com o ponteiro ou o foco em cima.
  useEffect(() => {
    if (!open || paused || a11y("stickyAlerts")) return undefined;
    const since = Date.now();
    const t = setTimeout(() => setOpen(false), left.current);
    return () => {
      clearTimeout(t);
      left.current -= Date.now() - since;
    };
  }, [open, paused]);

  const tryIt = () => {
    setSheetVisual("tabs");
    setOpen(false);
    toast("Visual Moderno ligado. Para voltar: Configurações > Ficha > Clássico.", "success", 9000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          aria-label="Novo visual da ficha"
          initial={calm ? { opacity: 0 } : { opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={calm ? { opacity: 0 } : { opacity: 0, y: 20 }}
          onPointerEnter={() => setPaused(true)}
          onPointerLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
          className="tw fixed bottom-4 right-4 z-[1400] w-[min(92vw,360px)] overflow-hidden rounded-2xl border bg-popover p-4 text-popover-foreground shadow-xl"
        >
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><Sparkles className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="m-0 text-sm font-semibold">Experimente a ficha Moderna</p>
              <p className="m-0 mt-0.5 text-[0.6875rem] font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">Em modo experimental</p>
            </div>
            <button type="button" aria-label="Fechar aviso" onClick={() => setOpen(false)} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
              <X className="size-4" />
            </button>
          </div>
          <p className="m-0 mt-2 text-sm text-muted-foreground">
            Um novo jeito de ver a sua ficha, com abas e um cadeado para editar. Pode ter falhas. Para voltar ao normal: <b className="text-foreground">Configurações &gt; Ficha &gt; Clássico</b>.
          </p>
          <div className="mt-3 flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Agora não</Button>
            <Button type="button" size="sm" onClick={tryIt}>Experimentar</Button>
          </div>
          <span aria-hidden className="aq-alert-bar absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary" style={{ animationDuration: `${STAY}ms`, animationPlayState: paused ? "paused" : "running" }} />
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
