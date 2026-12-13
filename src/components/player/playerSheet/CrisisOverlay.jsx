import React from "react";
import { HeartCrack } from "lucide-react";

/**
 * Detalhe de crise em todas as abas da ficha: uma moldura vermelha pulsando
 * nas bordas da tela e um aviso fixo com os PV, enquanto PV ≤ metade do máximo.
 */
export default function CrisisOverlay({ player }) {
  const hp = player?.stats?.hp || {};
  const max = Number(hp.max) || 0;
  const cur = Number(hp.current) || 0;
  if (!max || cur > max / 2) return null;
  const down = cur <= 0;
  return (
    <>
      <div aria-hidden className="aq-crisis-vignette pointer-events-none fixed inset-0 z-[30]" />
      <div className="tw pointer-events-none fixed left-1/2 z-[31] -translate-x-1/2" style={{ bottom: "calc(1rem + var(--aniq-dock-h, 0px))" }}>
        <div className="flex items-center gap-2 rounded-full border border-red-500/60 bg-red-950/85 px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider text-red-100 shadow-[0_6px_24px_rgba(220,38,38,.45)] backdrop-blur">
          <HeartCrack className="size-4 animate-pulse text-red-400" />
          {down ? "Sem PV" : "Em crise"}
          <span className="rounded-full bg-red-500/25 px-2 py-0.5 font-black tabular-nums normal-case tracking-normal">
            {cur}/{max} PV
          </span>
        </div>
      </div>
    </>
  );
}
