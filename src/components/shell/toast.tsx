import * as React from "react";
import { project } from "@/lib/motion";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CircleAlert, Info, X } from "lucide-react";
import { playSfx } from "@/lib/sfx";
import { cn } from "@/lib/utils";
import { a11y } from "@/lib/a11y";

type Kind = "info" | "success" | "error";
interface Options {
  /** Botão dentro do aviso (ex.: Desfazer). */
  action?: { label: string; run: () => void };
  /** Tela dona do aviso: some com ela (veja dismissScope). */
  scope?: string;
}
interface Toast extends Options {
  id: number;
  text: string;
  kind: Kind;
  /** Tempo total na tela. */
  ms: number;
  /** Quantas vezes o mesmo aviso chegou enquanto estava na tela. */
  count: number;
  paused: boolean;
}

const MAX = 3;
let items: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());
const patch = (id: number, data: Partial<Toast>) => {
  items = items.map((t) => (t.id === id ? { ...t, ...data } : t));
  emit();
};

// Contagem de cada aviso. `holds`: motivos para ficar parada (ponteiro em cima, foco).
interface Timer {
  left: number;
  since: number;
  timeout?: number;
  holds: Set<string>;
}
const timers = new Map<number, Timer>();
const tabHidden = () => typeof document !== "undefined" && document.hidden;

function sync(id: number) {
  const timer = timers.get(id);
  if (!timer) return;
  // "Avisos ficam na tela" (acessibilidade): só saem quando a pessoa fecha.
  const paused = timer.holds.size > 0 || tabHidden() || a11y("stickyAlerts");
  if (paused && timer.timeout !== undefined) {
    window.clearTimeout(timer.timeout);
    timer.timeout = undefined;
    timer.left -= Date.now() - timer.since;
  } else if (!paused && timer.timeout === undefined) {
    timer.since = Date.now();
    timer.timeout = window.setTimeout(() => dismiss(id), Math.max(0, timer.left));
  }
  if (items.some((t) => t.id === id && t.paused !== paused)) patch(id, { paused });
}
function start(id: number, ms: number) {
  const holds = timers.get(id)?.holds ?? new Set<string>();
  window.clearTimeout(timers.get(id)?.timeout);
  timers.set(id, { left: ms, since: Date.now(), holds });
  sync(id);
}
function hold(id: number, reason: string, on: boolean) {
  const holds = timers.get(id)?.holds;
  if (!holds) return;
  if (on) holds.add(reason);
  else holds.delete(reason);
  sync(id);
}
// Aba escondida: os avisos esperam a pessoa voltar.
if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => timers.forEach((_, id) => sync(id)));

function dismiss(id: number) {
  window.clearTimeout(timers.get(id)?.timeout);
  timers.delete(id);
  items = items.filter((t) => t.id !== id);
  emit();
}

/** Texto comprido fica mais tempo na tela. */
const readingTime = (text: string, min: number) => Math.min(10000, Math.max(min, 1500 + text.length * 55));

/** Mostra um aviso curto no canto da tela. */
export function toast(text: string, kind: Kind = "info", ms = readingTime(text, 3500), options: Options = {}) {
  // O mesmo aviso de novo só recomeça a contagem (cada "Desfazer" é um aviso próprio).
  const same = !options.action && items.find((t) => !t.action && t.text === text && t.kind === kind && t.scope === options.scope);
  if (same) {
    patch(same.id, { count: same.count + 1, ms });
    start(same.id, ms);
    return;
  }
  if (kind !== "info") playSfx(kind === "error" ? "error" : "notice");
  const id = nextId++;
  // Sem espaço, sai primeiro o mais antigo sem botão, para não perder um "Desfazer".
  if (items.length >= MAX) dismiss((items.find((t) => !t.action) ?? items[0]).id);
  items = [...items, { id, text, kind, ms, count: 1, paused: false, ...options }];
  emit();
  start(id, ms);
}

/** Tira os avisos de uma tela que fechou (o Desfazer deles não valeria mais). */
export const dismissScope = (scope: string) => items.filter((t) => t.scope === scope).forEach((t) => dismiss(t.id));
toast.success = (text: string) => toast(text, "success");
toast.error = (text: string) => toast(text, "error", readingTime(text, 6000));

const styles = {
  info: { Icon: Info, badge: "bg-muted text-muted-foreground", bar: "bg-muted-foreground/40" },
  success: { Icon: CircleCheck, badge: "bg-primary/15 text-primary", bar: "bg-primary" },
  error: { Icon: CircleAlert, badge: "bg-destructive/15 text-destructive", bar: "bg-destructive" },
};

export function Toaster() {
  const [swipe, setSwipe] = React.useState<{ id: string; dir: number } | null>(null);
  const list = React.useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => items
  );
  return (
    <div
      className="aq-above-dock pointer-events-none fixed left-1/2 z-[1500] flex w-[min(92vw,400px)] -translate-x-1/2 flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false} mode="popLayout" custom={swipe}>
        {list.map((t) => {
          const { Icon, badge, bar } = styles[t.kind];
          return (
            <motion.div
              key={t.id}
              layout="position"
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              // Sai por onde foi jogado; sem gesto, desce por onde entrou.
              custom={swipe}
              variants={{ out: (c: { id: string; dir: number } | null) => (c?.id === t.id ? { opacity: 0, x: c.dir * 280, transition: { duration: 0.18, ease: "easeOut" } } : { opacity: 0, y: 16, scale: 0.96, transition: { duration: 0.12 } }) }}
              exit="out"
              transition={{ type: "spring", stiffness: 840, damping: 58 }}
              // Arrastar para o lado dispensa.
              drag="x"
              dragSnapToOrigin
              dragElastic={0.6}
              dragConstraints={{ left: 0, right: 0 }}
              onDragEnd={(_, info) => {
                // Um peteleco rápido dispensa mesmo sem arrastar longe: vale onde o gesto pararia.
                const end = info.offset.x + project(info.velocity.x);
                if (Math.abs(end) > 110) {
                  setSwipe({ id: t.id, dir: Math.sign(end) });
                  dismiss(t.id);
                }
              }}
              data-slot="toast"
              role={t.kind === "error" ? "alert" : undefined}
              onPointerEnter={() => hold(t.id, "pointer", true)}
              onPointerLeave={() => hold(t.id, "pointer", false)}
              onFocus={() => hold(t.id, "focus", true)}
              onBlur={() => hold(t.id, "focus", false)}
              className={cn(
                "pointer-events-auto relative flex touch-pan-y items-center gap-2.5 overflow-hidden rounded-xl border bg-popover py-2.5 pl-3 pr-2 text-sm text-popover-foreground shadow-lg",
                t.kind === "error" && "border-destructive/40"
              )}
            >
              <span className={cn("flex size-7 shrink-0 items-center justify-center self-start rounded-full", badge)}>
                <Icon className="size-4" />
              </span>
              <span className="min-w-0 flex-1 break-words leading-snug">
                {t.text}
                {t.count > 1 && <span className="ml-1.5 rounded-full bg-muted px-1.5 text-xs font-semibold tabular-nums text-muted-foreground">×{t.count}</span>}
              </span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(t.id);
                    t.action!.run();
                  }}
                  className="min-h-8 shrink-0 rounded-md px-2 font-semibold text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t.action.label}
                </button>
              )}
              <button
                type="button"
                aria-label="Fechar aviso"
                onClick={() => dismiss(t.id)}
                className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X className="size-4" />
              </button>
              <span
                key={t.count}
                aria-hidden
                className={cn("aq-alert-bar absolute inset-x-0 bottom-0 h-0.5 origin-left", bar)}
                style={{ animationDuration: `${t.ms}ms`, animationPlayState: t.paused ? "paused" : "running" }}
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
