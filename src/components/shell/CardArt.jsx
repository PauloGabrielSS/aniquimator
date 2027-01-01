import React, { createContext, use, useMemo } from "react";
import { cn } from "@/lib/utils";

/**
 * Topo dos cards com o desenho ao fundo (páginas da ficha no PC). Quem monta a página põe o `CardArt`; os topos
 * perguntam com `useCardArt(Icon)` e, fora dele, recebem null e ficam com a faixa de sempre.
 * `art`: o desenho de cada ícone de card (Map); o que não está ali usa o da aba.
 */
const Ctx = createContext(null);
/** Dentro dos botões do topo: { mp, ip, hp } da ficha ({ current, max }), para os frascos do SpendToggle. */
const Pools = createContext(null);
export const usePools = () => use(Pools);

export function CardArt({ icon, color, art, pools, children }) {
  const value = useMemo(() => ({ icon, color, art, pools }), [icon, color, art, pools]);
  return <Ctx value={value}>{children}</Ctx>;
}

/** { head, style, title, text, actions(node), back(meter) }: classes e enfeites do topo. `meter`: { value, max, color, label }. */
export function useCardArt(Icon) {
  const ctx = use(Ctx);
  if (!ctx) return null;
  const Art = ctx.art?.get(Icon) || ctx.icon;
  return {
    head: "relative isolate min-h-[4.5rem] overflow-hidden bg-[linear-gradient(95deg,color-mix(in_oklab,var(--cc)_26%,var(--card)),var(--card)_62%)] dark:bg-[linear-gradient(95deg,color-mix(in_oklab,var(--cc)_38%,var(--card)),var(--card)_62%)]",
    style: { "--cc": ctx.color || "var(--primary)" },
    title: "text-xl",
    text: "pl-[4.5rem]",
    actions: (node) => <Pools value={ctx.pools || null}>{node}</Pools>,
    back: (meter) => (
      <>
        <span aria-hidden="true" className="pointer-events-none absolute -left-4 top-1/2 -z-10 -translate-y-1/2 text-[color-mix(in_oklab,var(--cc)_80%,black)] opacity-25 dark:text-[color-mix(in_oklab,var(--cc)_60%,white)]">
          <Art className="!size-[7.5rem]" />
        </span>
        {meter?.max > 0 && <Meter {...meter} />}
      </>
    ),
  };
}

/** Linha fina no pé do topo que enche com o recurso da página (PM, níveis, símbolos ativos). */
function Meter({ value, max, color = "var(--cc)" }) {
  const part = Math.min(1, Math.max(0, value / max));
  return (
    <span aria-hidden="true" data-meter={Math.round(part * 100)} className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px]" style={{ background: `color-mix(in oklab, ${color} 20%, transparent)` }}>
      <span className={cn("block h-full origin-left rounded-r-full transition-transform duration-500 ease-out motion-reduce:transition-none")} style={{ background: color, transform: `scaleX(${part})` }} />
    </span>
  );
}
