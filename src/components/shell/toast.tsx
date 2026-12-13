import * as React from "react";
import { AnimatePresence, motion } from "motion/react";
import { CircleCheck, CircleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type Kind = "info" | "success" | "error";
interface Toast {
  id: number;
  text: string;
  kind: Kind;
}

let items: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((fn) => fn());

/** Mostra um aviso curto no canto da tela. */
export function toast(text: string, kind: Kind = "info", ms = 3500) {
  const id = nextId++;
  items = [...items.slice(-2), { id, text, kind }];
  emit();
  window.setTimeout(() => {
    items = items.filter((t) => t.id !== id);
    emit();
  }, ms);
}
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
      style={{ bottom: "calc(1rem + var(--aniq-dock-h, 0px))" }}
      className="pointer-events-none fixed left-1/2 z-[1500] flex w-[min(92vw,380px)] -translate-x-1/2 flex-col gap-2"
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
              <span className="leading-snug">{t.text}</span>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
