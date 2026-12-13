import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Backpack, BarChart3, GraduationCap, Info, NotebookPen, ScrollText, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

export const SHEET_TABS = [
  { value: 0, label: "Ficha", icon: ScrollText },
  { value: 1, label: "Informações", icon: Info },
  { value: 2, label: "Estatísticas", icon: BarChart3 },
  { value: 3, label: "Classes", icon: GraduationCap },
  { value: 4, label: "Feitiços", icon: Sparkles },
  { value: 5, label: "Equipamento", icon: Backpack },
  { value: 6, label: "Notas", icon: NotebookPen },
];

/** Barra de abas da ficha: fica presa no topo ao rolar e marca a aba ativa com um destaque que desliza. */
export function SheetTabs({ value, onChange }) {
  const listRef = useRef(null);

  // No celular a barra rola de lado: mantém a aba ativa visível.
  useEffect(() => {
    const el = listRef.current?.querySelector('[aria-selected="true"]');
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);

  return (
    <div className="tw sticky top-[60px] z-[1000] mb-4">
      <nav
        ref={listRef}
        role="tablist"
        aria-label="Seções da ficha"
        className="flex gap-1 overflow-x-auto rounded-2xl border bg-card/90 p-1.5 shadow-sm backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SHEET_TABS.map((tab, i) => {
          const active = tab.value === value;
          const Icon = tab.icon;
          return (
            <React.Fragment key={tab.value}>
              {i === 1 && <span aria-hidden="true" className="mx-0.5 my-2 w-px shrink-0 bg-border" />}
              <button
                type="button"
                role="tab"
                aria-selected={active}
                onClick={(e) => onChange(e, tab.value)}
                className={cn(
                  "group relative flex min-w-fit flex-1 items-center justify-center gap-2 rounded-xl px-3 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sheet-tab-pill"
                    className="absolute inset-0 rounded-xl bg-primary shadow-sm"
                    transition={{ type: "spring", stiffness: 450, damping: 36 }}
                  />
                )}
                <Icon className={cn("relative size-4 shrink-0 transition-transform", !active && "group-hover:-translate-y-px")} />
                <span className="relative whitespace-nowrap">{tab.label}</span>
              </button>
            </React.Fragment>
          );
        })}
      </nav>
    </div>
  );
}

/** Conteúdo da aba com transição: desliza na direção da aba escolhida. */
export function SheetTabPanels({ value, children }) {
  const reduce = useReducedMotion();
  const prev = useRef(value);
  const dir = value === prev.current ? 0 : value > prev.current ? 1 : -1;
  useEffect(() => {
    prev.current = value;
  }, [value]);

  const variants = {
    enter: (d) => ({ opacity: 0, x: reduce ? 0 : d * 28, filter: reduce ? "none" : "blur(3px)" }),
    center: { opacity: 1, x: 0, filter: "blur(0px)" },
    exit: (d) => ({ opacity: 0, x: reduce ? 0 : d * -20, filter: reduce ? "none" : "blur(2px)" }),
  };

  return (
    <AnimatePresence mode="wait" initial={false} custom={dir}>
      <motion.div
        key={value}
        role="tabpanel"
        custom={dir}
        variants={variants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={(def) => {
          if (def === "center") window.dispatchEvent(new Event("resize"));
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
