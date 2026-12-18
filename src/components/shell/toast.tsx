import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CircleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";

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
}

let items: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

/** Mostra um aviso curto no canto da tela. */
export function toast(text: string, kind: Kind = "info", ms = 3500, options: Options = {}) {
  const id = nextId++;
  items = [...items.slice(-2), { id, text, kind, ...options }];
  emit();
  schedule(id, ms);
}

const timers = new Map<number, number>();
function dismiss(id: number) {
  window.clearTimeout(timers.get(id));
  timers.delete(id);
  items = items.filter((t) => t.id !== id);
  emit();
}
function schedule(id: number, ms: number) {
  window.clearTimeout(timers.get(id));
  timers.set(id, window.setTimeout(() => dismiss(id), ms));
}
/** Tira os avisos de uma tela que fechou (o Desfazer deles não valeria mais). */
export const dismissScope = (scope: string) => items.filter((t) => t.scope === scope).forEach((t) => dismiss(t.id));
toast.success = (text: string) => toast(text, "success");
toast.error = (text: string) => toast(text, "error", 6000);

const icons = { info: Info, success: CircleCheck, error: CircleAlert };

export function Toaster() {
  const list = React.useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => items
  );
  return (
    <div
      className="aq-above-dock pointer-events-none fixed left-1/2 z-[1500] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {list.map((t) => {
          const Icon = icons[t.kind];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              data-slot="toast"
              onPointerEnter={t.action ? () => window.clearTimeout(timers.get(t.id)) : undefined}
              onPointerLeave={t.action ? () => schedule(t.id, 3000) : undefined}
              className="pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-popover px-3.5 py-2.5 text-sm text-popover-foreground shadow-lg"
            >
              <Icon
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  t.kind === "success" && "text-primary",
                  t.kind === "error" && "text-destructive",
                  t.kind === "info" && "text-muted-foreground"
                )}
              />
              <span className="min-w-0 flex-1 break-words leading-snug">{t.text}</span>
              {t.action && (
                <button
                  type="button"
                  onClick={() => {
                    dismiss(t.id);
                    t.action!.run();
                  }}
                  className="-my-1 -mr-1.5 min-h-8 shrink-0 rounded-md px-2 font-semibold text-primary outline-none hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {t.action.label}
                </button>
              )}
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
