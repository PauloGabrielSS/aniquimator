import React from "react";
import { AnimatePresence, motion } from "motion/react";
import { HeartCrack } from "lucide-react";
import { SPRING } from "@/lib/motion";
import { useCrisisNotice, useIslands } from "@/lib/islands";

/** "Em crise 12/50 PV": no aviso solto e dentro da ilha de preparo. */
export function CrisisLabel({ down, cur, max }) {
  return (
    <>
      <HeartCrack className="size-4 animate-pulse text-red-400" />
      {down ? "Sem PV" : "Em crise"}
      <span className="rounded-full bg-red-500/25 px-2 py-0.5 font-black tabular-nums normal-case tracking-normal">
        {cur}/{max} PV
      </span>
    </>
  );
}

/**
 * Detalhe de crise em todas as abas da ficha: uma moldura vermelha pulsando
 * nas bordas da tela e um aviso fixo com os PV, enquanto PV ≤ metade do máximo.
 * Com um feitiço, símbolo ou invenção em preparo, o aviso passa para a ilha.
 */
export default function CrisisOverlay({ player }) {
  const hp = player?.stats?.hp || {};
  const max = Number(hp.max) || 0;
  const cur = Number(hp.current) || 0;
  const on = !!max && cur <= max / 2;
  const down = cur <= 0;
  useCrisisNotice(on, down, cur, max);
  const { prep } = useIslands();
  if (!on) return null;
  return (
    <>
      <div aria-hidden className="aq-crisis-vignette pointer-events-none fixed inset-0 z-[30]" />
      <div className="tw aq-above-dock pointer-events-none fixed left-1/2 z-[31] -translate-x-1/2">
        <AnimatePresence initial={false}>
          {!prep && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92 }}
              transition={SPRING}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border border-red-500/60 bg-red-950/85 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-red-100 shadow-[0_6px_24px_rgba(220,38,38,.45)] backdrop-blur"
            >
              <CrisisLabel down={down} cur={cur} max={max} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
