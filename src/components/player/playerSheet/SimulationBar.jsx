import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { FlaskConical, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

/** Faixa presa no topo enquanto a ficha está em modo simulação. */
export default function SimulationBar({ onReset, onExit, show = true }) {
  const reduce = useReducedMotion();
  const hidden = reduce ? { opacity: 0 } : { opacity: 0, height: 0, y: -12, scale: 0.97 };
  const shown = reduce ? { opacity: 1 } : { opacity: 1, height: "auto", y: 0, scale: 1 };
  return (
    <AnimatePresence initial>
      {show && (
        <motion.div
          key="sim-bar"
          initial={hidden}
          animate={shown}
          exit={hidden}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          style={{ overflow: "hidden" }}
        >
          <section aria-label="Modo simulação" className="tw my-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border-2 border-dashed border-violet-500 bg-popover px-3 py-1.5 text-popover-foreground shadow-sm">
            <FlaskConical className="size-4 shrink-0 text-violet-700 dark:text-violet-300" />
            <p className="m-0 min-w-0 flex-1 text-sm" role="status"><b>Modo simulação</b> <span className="text-xs text-muted-foreground">Nada é salvo<span className="max-sm:hidden"> nem vai para a mesa</span>.</span></p>
            <span className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={onReset} title="Voltar à ficha salva e continuar simulando"><RotateCcw /> <span className="max-sm:sr-only">Recomeçar</span></Button>
              <Button size="sm" variant="outline" onClick={onExit}><X /> Sair</Button>
            </span>
          </section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Aparência do modo simulação na tela toda. Só visual: não recebe cliques. */
export function SimulationOverlay() {
  return (
    <div aria-hidden className="pointer-events-none">
      <div className="aq-sim-tint fixed inset-0 z-[29]" />
      <div className="aq-sim-frame fixed inset-0 z-[30]" />
      <div className="aq-sim-sweep fixed inset-x-0 top-0 z-[31]" />
    </div>
  );
}
