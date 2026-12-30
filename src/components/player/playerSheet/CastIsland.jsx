import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useIslands, usePrepOpen } from "@/lib/islands";
import { CrisisLabel } from "./CrisisOverlay";

const EVENT = "aniq:prepare";
/** Só um feitiço em preparo por vez: começar outro fecha o anterior. */
export function useOnlyOne(active, onOther) {
  const [id] = useState(() => crypto.randomUUID());
  const latest = useRef(onOther);
  useEffect(() => { latest.current = onOther; });
  useEffect(() => {
    if (!active) return undefined;
    const other = (e) => e.detail !== id && latest.current();
    window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
    window.addEventListener(EVENT, other);
    return () => window.removeEventListener(EVENT, other);
  }, [active, id]);
}

/** Resultado que some sozinho da ilha. */
export function useBriefly(ms = 8000) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!on) return undefined;
    const id = setTimeout(() => setOn(false), ms);
    return () => clearTimeout(id);
  }, [on, ms]);
  return [on, setOn];
}

/** Altura ocupada pelas barras fixas de baixo (abas no celular, turnos do combate). */
function useBottomBars(open) {
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    if (!open) return undefined;
    const measure = () =>
      setHeight(
        [...document.querySelectorAll("[data-bottom-bar]")].reduce((h, el) => {
          const r = el.getBoundingClientRect();
          return r.height ? Math.max(h, window.innerHeight - r.top) : h;
        }, 0)
      );
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [open]);
  return height;
}

const TONE = { PM: "text-[#0284c7] dark:text-sky-400", PI: "text-[#059669] dark:text-emerald-400" };
/** Custo simples na ilha: "2 PI → 4", ou quanto falta. */
export function IslandCost({ unit = "PI", cost, have, on = true }) {
  if (!on) return <span className="text-muted-foreground">Sem gastar {unit}</span>;
  if (have < cost) return <span className="font-semibold text-red-600 dark:text-red-400">Faltam {cost - have} {unit}</span>;
  return <span className={TONE[unit]}><b>{cost} {unit}</b> <span className="sr-only">Restam </span>→ {have - cost}</span>;
}

/** Alvo marcado: foto e nome; tocar tira. */
function Target({ target: x, onRemove }) {
  const face = (
    <>
      {x.img ? <img src={x.img} alt="" className="size-6 rounded-full object-cover" /> : <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-muted text-[0.625rem] font-bold">{x.name.slice(0, 1)}</span>}
      <span className="max-w-24 truncate text-foreground">{x.name}</span>
    </>
  );
  const cls = "flex min-h-8 shrink-0 items-center gap-1 rounded-full border bg-background/60 py-0.5 pl-0.5 pr-2";
  if (!onRemove) return <span className={cls}>{face}</span>;
  return (
    <button type="button" onClick={() => onRemove(x.id)} aria-label={`Tirar ${x.name} dos alvos`} title={`Tirar ${x.name}`} className={cn(cls, "outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring")}>
      {face}
      <X className="size-3 text-muted-foreground" aria-hidden="true" />
    </button>
  );
}

/**
 * Ilha do feitiço em preparo: fica embaixo da tela com os alvos, o custo e o
 * botão de lançar (`children`). `anchor` é o painel que a abriu: dentro de uma
 * janela, a ilha fica no pé da própria janela. Em crise, ela leva também o aviso
 * dos PV (veja lib/islands.js). `preview` é o efeito previsto, `onRemove(id)` tira
 * um alvo pela foto, `top` é uma faixa acima do título (cartas, dados) e `result` troca o preparo pelo que aconteceu.
 */
export default function CastIsland({ open, anchor, color, title, targets = [], count, cost, preview, result, top, onRemove, onCancel, children }) {
  const [host, setHost] = useState(null);
  const bars = useBottomBars(open);
  const { crisis } = useIslands();
  usePrepOpen(open);
  useLayoutEffect(() => setHost(anchor.current?.closest('[role="dialog"]') || document.body), [anchor]);
  if (!host) return null;
  const inDialog = host !== document.body;
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="island"
          className={cn("tw pointer-events-none z-[1150] flex justify-center px-3", inDialog ? "sticky bottom-2" : "fixed inset-x-0")}
          style={inDialog ? undefined : { bottom: bars ? bars + 8 : "calc(0.75rem + env(safe-area-inset-bottom))" }}
        >
          <motion.section
            role="region"
            aria-label={result ? `Resultado de ${title}` : `Preparando ${title}`}
            initial={{ opacity: 0, y: 24, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.95 }}
            transition={SPRING}
            className="pointer-events-auto w-full max-w-xl overflow-hidden rounded-3xl border-2 bg-card/95 text-foreground shadow-xl backdrop-blur-md"
            style={crisis ? { borderColor: "rgb(239 68 68 / .7)", boxShadow: "0 6px 24px rgba(220,38,38,.45)" } : { borderColor: `color-mix(in oklab, ${color || "var(--primary)"} 60%, transparent)` }}
          >
            {crisis && (
              <div className="flex items-center justify-center gap-2 bg-red-950 px-4 py-1 text-xs font-bold uppercase tracking-wider text-red-100">
                <CrisisLabel {...crisis} />
              </div>
            )}
            {!result && top}
            {result ? (
              <div className="flex items-center gap-2 py-2 pl-4 pr-2">
                <div className="min-w-0 flex-1" role="status">
                  <p className="m-0 truncate text-xs font-bold text-muted-foreground">{title}</p>
                  {result}
                </div>
                <Button size="icon" variant="ghost" className="shrink-0 rounded-full" onClick={onCancel} aria-label="Fechar o resultado" title="Fechar"><X /></Button>
              </div>
            ) : (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2 pl-4 pr-2">
            <div className="min-w-0 flex-[1_1_9rem]">
              <p className="m-0 flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                <b className="min-w-0 truncate">{title}</b>
                {preview && <span className="shrink-0 text-xs font-semibold tabular-nums">{preview}</span>}
              </p>
              <div aria-live="polite" className="mt-1 flex min-w-0 items-center gap-1 overflow-x-auto text-xs text-muted-foreground [scrollbar-width:none]">
                {targets.map((x) => <Target key={x.id} target={x} onRemove={onRemove} />)}
                {count && <span className="shrink-0 whitespace-nowrap">{count}</span>}
              </div>
            </div>
            <div className="shrink-0 text-xs tabular-nums">{cost}</div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <Button size="icon" variant="ghost" className="rounded-full" onClick={onCancel} aria-label="Cancelar o preparo" title="Cancelar"><X /></Button>
              {children}
            </div>
            </div>
            )}
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    host
  );
}
