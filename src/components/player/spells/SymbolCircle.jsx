import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SPRING } from "@/lib/motion";
import { symbolMeta } from "../../../libs/symbolSigils";
import SymbolSigil from "./SymbolSigil";
import { SymbolDescription, symbolChoiceLabel } from "./SpellSymbolistSymbolsModal";

const R = 196; // raio em que ficam os encaixes
const NODE = 80; // tamanho de um encaixe
const INNER = 142; // raio do disco do meio
const H = 2 * R + NODE + 120; // sobra para os nomes de cima e de baixo
const W = 2 * R + NODE;
const SHADE = (c, pct, base = "var(--card)") => `color-mix(in oklab, ${c} ${pct}%, ${base})`;
const pos = (i, n) => {
  const a = (i / n) * 2 * Math.PI;
  return [R * Math.sin(a), -R * Math.cos(a)];
};
/** Polígono das linhas do fundo, ligando `n` pontos do anel. */
const lines = (n, turn = 0) =>
  `M${Array.from({ length: n }, (_, i) => {
    const [x, y] = pos(i + turn, n);
    return `${(W / 2 + x).toFixed(1)} ${(W / 2 + y).toFixed(1)}`;
  }).join("L")}Z`;

/**
 * Grande círculo: os símbolos ativos em volta de um anel ritual, e o escolhido aberto no meio (efeito, portador e
 * destruir). O primeiro encaixe vazio prepara outro. `portrait(a)` devolve { name, img } de quem carrega;
 * `bearer(cur)`, o campo do portador.
 */
export default function SymbolCircle({ active, limit, editable, portrait, bearer, onDestroy, onNew }) {
  const [picked, setPicked] = useState(null);
  const [born, setBorn] = useState(null); // recém-criado: solta uma onda, uma vez
  const cur = active.find((a) => a.id === picked) || active[0];
  const meta = cur && symbolMeta(cur);
  const tint = meta?.color || "var(--primary)";
  const n = Math.max(limit, active.length);
  const choice = cur && symbolChoiceLabel(cur);
  const beam = cur && pos(active.indexOf(cur), n);
  // Um símbolo recém-criado já abre no meio.
  const known = useRef(new Set(active.map((a) => a.id)));
  useEffect(() => {
    const made = active.find((a) => !known.current.has(a.id));
    known.current = new Set(active.map((a) => a.id));
    if (made) (setPicked(made.id), setBorn(made.id));
  }, [active]);
  return (
    <div className="relative mx-auto w-full" style={{ height: H }}>
      <svg aria-hidden="true" viewBox={`0 0 ${W} ${W}`} width={W} height={W} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 overflow-visible" fill="none">
        <g className="aq-rite-turn" style={{ stroke: SHADE(tint, 30, "var(--border)") }}>
          <path d={lines(3)} />
          <path d={lines(3, 0.5)} />
          {Array.from({ length: 48 }, (_, i) => {
            const a = (i / 48) * 2 * Math.PI;
            const at = (r) => `${(W / 2 + r * Math.sin(a)).toFixed(1)} ${(W / 2 - r * Math.cos(a)).toFixed(1)}`;
            return <path key={i} d={`M${at(R + 4)}L${at(R + (i % 4 ? 8 : 12))}`} />;
          })}
        </g>
        <circle cx={W / 2} cy={W / 2} r={R} style={{ stroke: SHADE(tint, 38, "var(--border)") }} strokeWidth="1.5" />
        <circle cx={W / 2} cy={W / 2} r={R + 16} style={{ stroke: SHADE(tint, 46, "var(--border)") }} strokeWidth="2" />
        {beam && <path d={`M${W / 2} ${W / 2}l${beam[0].toFixed(1)} ${beam[1].toFixed(1)}`} style={{ stroke: tint }} strokeWidth="2.5" />}
        <circle cx={W / 2} cy={W / 2} r={INNER} style={{ fill: SHADE(tint, 11), stroke: SHADE(tint, 55, "var(--border)") }} strokeWidth="1.5" />
      </svg>

      <section aria-label={cur ? `${meta.prefix} ${meta.title}` : "Nenhum símbolo ativo"} className="absolute left-1/2 top-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center text-center" style={{ width: INNER * 2 - 48, height: INNER * 2 - 20, "--sigil": tint }}>
        {cur ? (
          <motion.div key={cur.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.18 }} className="flex max-h-full w-full flex-col items-center gap-2">
            <h4 className="m-0 max-w-[10.5rem] leading-tight">
              <span className="aq-sigil-title block text-lg">{meta.title}</span>
              {choice && <span className="block text-xs font-semibold text-foreground/80">{choice}</span>}
            </h4>
            <SymbolDescription sym={cur} className="max-h-36 min-h-0 overflow-y-auto !text-center !text-[0.8125rem] !leading-snug !text-foreground/85 [scrollbar-width:thin]" />
            {bearer(cur)}
            {editable && (
              <Button size="sm" variant="ghost" className="h-7 text-muted-foreground hover:text-red-600" onClick={() => onDestroy(cur)}>
                <Trash2 /> Destruir
              </Button>
            )}
          </motion.div>
        ) : (
          <p className="m-0 max-w-44 text-sm text-muted-foreground">{onNew && editable ? "Nenhum símbolo ativo. Prepare o primeiro no encaixe de cima." : "Nenhum símbolo ativo."}</p>
        )}
      </section>

      <ul aria-label="Encaixes" className="m-0 list-none p-0">
        <AnimatePresence initial={false}>
          {Array.from({ length: n }, (_, i) => {
            const a = active[i];
            const [x, y] = pos(i, n);
            const m = a && symbolMeta(a);
            const who = a && portrait(a);
            const on = a && a === cur;
            const add = !a && i === active.length && editable && onNew;
            const side = Math.abs(x) < 24 ? (y < 0 ? "top" : "bottom") : x > 0 ? "right" : "left";
            const over = i >= limit && limit > 0;
            const label = a && symbolChoiceLabel(a);
            return (
              <motion.li key={a?.id || `v${i}`} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }} transition={{ ...SPRING }} className="absolute" style={{ width: NODE, height: NODE, left: `calc(50% + ${x - NODE / 2}px)`, top: `calc(50% + ${y - NODE / 2}px)` }}>
                {a ? (
                  <button
                    type="button"
                    aria-pressed={on}
                    aria-label={`${m.prefix} ${m.title}${label ? ` (${label})` : ""}, em ${who.name}: ver no meio`}
                    onClick={() => setPicked(a.id)}
                    style={{ "--sigil": m.color, "--i": i }}
                    className="group/slot relative block size-full rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-card"
                  >
                    {on && (
                      <svg aria-hidden="true" viewBox="0 0 104 104" width={NODE + 24} height={NODE + 24} fill="none" className="pointer-events-none absolute -left-3 -top-3 max-w-none">
                        <circle className="aq-seal-ring" cx="52" cy="52" r="49" pathLength="100" strokeDasharray="21 4" strokeWidth="4" style={{ stroke: m.color }} />
                      </svg>
                    )}
                    {born === a.id && <span aria-hidden="true" className="aq-seal-wave" onAnimationEnd={() => setBorn(null)} />}
                    <span className={cn("aq-sigil-disc block size-full rounded-full transition-transform duration-200 group-hover/slot:scale-105 group-active/slot:scale-95", on && "scale-105", over && "ring-2 ring-red-500")}>
                      <SymbolSigil meta={m} choice={a.choice ?? null} size={NODE} spin />
                    </span>
                    <span
                      className={cn(
                        "absolute block w-36",
                        side === "right" && "left-[calc(100%+1.25rem)] top-1/2 -translate-y-1/2 text-left",
                        side === "left" && "right-[calc(100%+1.25rem)] top-1/2 -translate-y-1/2 text-right",
                        side === "top" && "bottom-[calc(100%+1rem)] left-1/2 -translate-x-1/2 text-center",
                        side === "bottom" && "left-1/2 top-[calc(100%+1rem)] -translate-x-1/2 text-center"
                      )}
                    >
                      <span className="aq-sigil-title block truncate text-sm leading-tight">{m.title}</span>
                      <span className={cn("mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground", side === "left" && "justify-end", (side === "top" || side === "bottom") && "justify-center")}>
                        {who.img && <img src={who.img} alt="" className="size-5 shrink-0 rounded-full object-cover" />}
                        <span className="truncate">{who.name}</span>
                      </span>
                    </span>
                  </button>
                ) : add ? (
                  <button type="button" onClick={() => onNew()} aria-label="Preparar símbolo" title="Preparar símbolo" className="grid size-full place-items-center rounded-full border-2 border-dashed border-primary/60 bg-card text-primary outline-none transition-[background-color,scale] hover:bg-[color-mix(in_oklab,var(--primary)_15%,var(--card))] focus-visible:ring-2 focus-visible:ring-ring active:scale-95">
                    <Plus className="size-7" />
                  </button>
                ) : (
                  <span aria-hidden="true" className="block size-full rounded-full border-2 border-dashed border-border bg-card" />
                )}
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>
    </div>
  );
}

/** Aprendidos: cada um na cor dele, com o efeito (clicar mostra o texto todo) e o botão de preparar. */
export function LearnedSymbols({ symbols, active, onPrepare }) {
  const [open, setOpen] = useState(null);
  return (
    <section aria-label="Símbolos aprendidos">
      <h4 className="m-0 mb-2 text-sm font-semibold">
        Aprendidos <span className="font-normal tabular-nums text-muted-foreground">{symbols.length}</span>
      </h4>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,19rem),1fr))] gap-2 p-0">
        {symbols.map((s, i) => {
          const m = symbolMeta(s);
          const holders = active.filter((a) => a.name === s.name && (a.customName || "") === (s.customName || "")).map((a) => a.target);
          return (
            <li key={i} className="flex items-start gap-1 rounded-xl pr-2" style={{ "--sigil": m.color, background: SHADE(m.color, 13) }}>
              <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-w-0 flex-1 items-start gap-3 rounded-xl p-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <SymbolSigil meta={m} size={38} className="mt-0.5 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-sm font-semibold">{m.title}</span>
                    {holders.length > 0 && <span className="aq-sigil-title !font-sans text-xs font-medium">em {holders.join(", ")}</span>}
                  </span>
                  <SymbolDescription sym={s} className={cn("mt-0.5 !text-foreground/75", open !== i && "line-clamp-2")} />
                </span>
              </button>
              {onPrepare && (
                <button type="button" onClick={() => onPrepare(s)} aria-label={`Preparar ${m.title}`} title={`Preparar ${m.title}`} className="aq-sigil-title mt-2.5 grid size-9 shrink-0 place-items-center rounded-lg outline-none transition-colors hover:bg-[color-mix(in_oklab,var(--sigil)_22%,transparent)] focus-visible:ring-2 focus-visible:ring-ring">
                  <Plus className="size-5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
