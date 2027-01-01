import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "motion/react";
import { CalendarClock, ChevronUp, HeartCrack, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SPRING } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useIslands, usePrepOpen } from "@/lib/islands";
import { CelEdge, CelPool } from "@/components/shell/CelFx";
import { toast } from "@/components/shell/toast";
import { useMyBattle } from "@local-db/battles";
import AffTag from "../../battle/AffTag";
import IslandShell, { Num } from "./IslandShell";
import { StatusStrip } from "./StatusIsland";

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
export function useBottomBars(open) {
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

const TONE = { PV: "text-rose-700 dark:text-rose-400", PM: "text-[#0284c7] dark:text-sky-400", PI: "text-[#059669] dark:text-emerald-400" };
/** Custo simples na ilha: "2 PI → 4", ou quanto falta. */
export function IslandCost({ unit = "PI", cost, have, on = true }) {
  if (!on) return <span className="text-muted-foreground">Sem gastar {unit}</span>;
  if (have < cost) return <span className="font-semibold text-red-600 dark:text-red-400">Faltam {cost - have} {unit}</span>;
  return <span className={TONE[unit]}><b><Num value={cost} /> {unit}</b> <span className="sr-only">Restam </span>→ <Num value={have - cost} /></span>;
}

/** Alvo marcado: foto e nome; tocar tira. */
function Target({ target: x, onRemove, dmgType, pierce }) {
  const face = (
    <>
      {x.img ? <img src={x.img} alt="" className="size-6 rounded-full object-cover" /> : <span aria-hidden="true" className="grid size-6 place-items-center rounded-full bg-muted text-[0.625rem] font-bold">{x.name.slice(0, 1)}</span>}
      <span className="max-w-24 truncate text-foreground">{x.name}</span>
      <AffTag affs={x.affs} type={dmgType} pierce={pierce} />
    </>
  );
  const cls = "flex min-h-8 shrink-0 items-center gap-1 overflow-hidden rounded-full border bg-background/60 py-0.5 pl-0.5 pr-2";
  // Entra crescendo; ao sair, fecha o próprio espaço e os vizinhos encostam.
  const move = {
    initial: { opacity: 0, scale: 0.6 },
    animate: { opacity: 1, scale: 1 },
    exit: { opacity: 0, scale: 0.6, width: 0, paddingLeft: 0, paddingRight: 0, marginRight: -4 },
    transition: SPRING,
  };
  if (!onRemove) return <motion.span {...move} className={cls}>{face}</motion.span>;
  return (
    <motion.button {...move} type="button" onClick={() => onRemove(x.id)} aria-label={`Tirar ${x.name} dos alvos`} title={`Tirar ${x.name}`} className={cn(cls, "outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring")}>
      {face}
      <X className="size-3 text-muted-foreground" aria-hidden="true" />
    </motion.button>
  );
}

/**
 * Ilha do feitiço em preparo: fica embaixo da tela com os alvos, o custo e o
 * botão de lançar (`children`). `anchor` é o painel que a abriu: dentro de uma
 * janela (ou de um `data-island-host`), a ilha fica no pé dela. Em crise, ela leva também o aviso
 * dos PV (veja lib/islands.js). `preview` é o efeito previsto, `onRemove(id)` tira
 * um alvo pela foto (com o aviso de afinidade a `dmgType`, se já revelada), `top` é uma faixa acima do título (cartas, dados) e `result` troca o preparo pelo que aconteceu.
 * Encolhe numa pílula (`pill`) pela alça; `restAfter` encolhe o resultado sozinho.
 * `fx` é o elemento que sai da borda de cima durante o preparo (`CelEdge`).
 * Com `player` em combate aberto e fora da vez, oferece "Na minha vez".
 */
export default function CastIsland({ open, anchor, color, title, targets = [], count, cost, preview, result, top, onRemove, onCancel, player, dmgType, pierce, pill, restAfter, fx, children }) {
  const [host, setHost] = useState(null);
  const bars = useBottomBars(open);
  const { crisis } = useIslands();
  usePrepOpen(open);
  const controls = useDragControls();
  const dragged = useRef(false); // o clique que termina um arraste não conta como toque na alça
  const [small, setSmall] = useState(false);
  const [held, setHeld] = useState(false); // guardado para a minha vez
  const hasResult = !!result;
  const face = small ? "pill" : hasResult ? "result" : "prep";
  useEffect(() => {
    setSmall(false);
    setHeld(false);
  }, [open, hasResult]);
  // Resultado que não some: depois de um tempo, encolhe.
  useEffect(() => {
    if (!open || !hasResult || !restAfter) return undefined;
    const id = setTimeout(() => setSmall(true), restAfter);
    return () => clearTimeout(id);
  }, [open, hasResult, restAfter]);
  const fight = useMyBattle(open ? player?.id : null, player?.groups);
  const myTurn = !!fight && fight.battle.turn?.pc === player.id;
  const canHold = !!fight && !fight.battle.init && !myTurn && !hasResult;
  useEffect(() => {
    if (!held || !myTurn) return;
    setHeld(false);
    setSmall(false);
    toast(`Sua vez! ${title} está no ponto.`, "success");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [held, myTurn]);
  // Depois da montagem: o painel que abriu a ilha pode ser o pai dela, e o `ref` dele só existe aqui.
  useEffect(() => setHost(anchor.current?.closest('[data-island-host], [role="dialog"]') || document.body), [anchor]);
  if (!host) return null;
  const inDialog = host !== document.body;
  const edge = crisis ? { borderColor: "rgb(239 68 68 / .7)", boxShadow: "0 6px 24px rgba(220,38,38,.45)" } : { borderColor: `color-mix(in oklab, ${color || "var(--primary)"} 60%, transparent)` };
  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          key="island"
          className={cn("tw pointer-events-none z-[1150] flex justify-center px-3", inDialog ? "sticky bottom-2" : "aq-prep-floor fixed inset-x-0")}
          style={inDialog ? undefined : { "--bars": bars ? `${bars + 8}px` : "calc(0.75rem + env(safe-area-inset-bottom))" }}
        >
          <IslandShell
            floor="prep"
            fromPress={!inDialog}
            face={face}
            wide={!small}
            crown={fx && !inDialog && face === "prep" ? (width) => <CelEdge kind={fx} color={color} width={width} /> : undefined}
            inside={fx === "fire" && face === "prep" ? (width) => <CelPool width={width} className="-left-0.5 -top-0.5 hidden lg:block" /> : undefined}
            role="region"
            aria-label={result ? `Resultado de ${title}` : `Preparando ${title}`}
            drag={small ? false : "y"}
            dragListener={false}
            dragControls={controls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.6 }}
            onDragStart={() => (dragged.current = true)}
            onDragEnd={(_, info) => (info.offset.y > 48 || info.velocity.y > 500) && setSmall(true)}
            className="bg-card/95 text-foreground"
            style={edge}
          >
            {small ? (
              <button type="button" onClick={() => setSmall(false)} aria-expanded={false} aria-label={`Abrir ${title}`} className="flex min-h-11 max-w-full items-center gap-2 px-4 text-sm text-foreground outline-none focus-visible:underline">
                {held && <CalendarClock className="size-4 shrink-0 text-primary" aria-label="Guardado para a sua vez" />}
                {crisis && <span className="flex shrink-0 items-center gap-1 text-xs font-bold tabular-nums text-red-700 dark:text-red-400"><HeartCrack className="size-4" /> {crisis.cur}/{crisis.max}</span>}
                <b className="min-w-0 truncate">{title}</b>
                {pill && <span className="min-w-0 truncate text-xs tabular-nums text-muted-foreground">{pill}</span>}
                <ChevronUp className="size-4 shrink-0 text-muted-foreground" />
              </button>
            ) : (
            <>
            <StatusStrip />
            <button
              type="button"
              onPointerDown={(e) => {
                dragged.current = false;
                controls.start(e);
              }}
              onClick={() => !dragged.current && setSmall(true)}
              aria-label="Encolher"
              title="Toque ou arraste para baixo para encolher"
              className="group -mb-2 flex h-5 w-full touch-none cursor-grab items-center justify-center outline-none active:cursor-grabbing"
            >
              <span className="h-1 w-10 rounded-full bg-muted-foreground/35 transition-colors group-hover:bg-muted-foreground/60 group-focus-visible:bg-ring" />
            </button>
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
                <AnimatePresence initial={false}>
                {targets.map((x) => <Target key={x.id} target={x} onRemove={onRemove} dmgType={dmgType} pierce={pierce} />)}
                </AnimatePresence>
                {count && <span className="shrink-0 whitespace-nowrap">{count}</span>}
              </div>
            </div>
            <div className="shrink-0 text-xs tabular-nums">{cost}</div>
            <div className="ml-auto flex shrink-0 items-center gap-1">
              <Button size="icon" variant="ghost" className="rounded-full" onClick={onCancel} aria-label="Cancelar o preparo" title="Cancelar"><X /></Button>
              {canHold && (
                <Button variant="outline" className="rounded-full max-sm:size-9 max-sm:p-0" onClick={() => (setHeld(true), setSmall(true))} title="Guarda com os alvos e avisa quando chegar a sua vez">
                  <CalendarClock className="size-4" /> <span className="max-sm:sr-only">Na minha vez</span>
                </Button>
              )}
              {children}
            </div>
            </div>
            )}
            </>
            )}
          </IslandShell>
        </div>
      )}
    </AnimatePresence>,
    host
  );
}
