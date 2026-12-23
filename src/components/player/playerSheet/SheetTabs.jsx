import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import { Backpack, BarChart3, GraduationCap, Info, NotebookPen, ScrollText, Sparkles, Swords, UserRound } from "lucide-react";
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

/** Os dois modos da aba Ficha. O texto de cada um aparece ao passar o mouse. */
export const SHEET_MODES = [
  { value: false, label: "Personagem", hint: "Traços, laços, rituais e notas", icon: UserRound },
  { value: true, label: "Combate", hint: "Controles, equipamento, habilidades e magias", icon: Swords },
];

/** Barra de abas da ficha: fica presa no topo ao rolar e marca a aba ativa com um destaque que desliza. */
export function SheetTabs({ value, onChange, below, badge, mode, onMode, menu }) {
  const listRef = useRef(null);

  // No celular a barra rola de lado: mantém a aba ativa visível.
  useEffect(() => {
    const el = listRef.current?.querySelector('[aria-selected="true"]');
    el?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [value]);

  const sheet = SHEET_TABS[0];
  const config = SHEET_TABS.slice(1);
  const sheetActive = value === sheet.value;
  const SheetIcon = sheet.icon;

  return (
    <div className="tw sticky top-[60px] z-[1000] mb-4">
      <div className="flex items-stretch gap-1.5">
      <nav
        ref={listRef}
        role="tablist"
        aria-label="Seções da ficha"
        className="flex min-w-0 flex-1 items-stretch gap-1.5 overflow-x-auto rounded-2xl border bg-card/90 p-1.5 shadow-sm backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* Ficha: a aba principal. Com onMode, vira o seletor Personagem | Combate
            (seletor segmentado, como a Apple recomenda para duas visões da mesma tela). */}
        {onMode ? (
          <div
            className={cn(
              "flex shrink-0 items-stretch gap-0.5 rounded-xl border p-0.5",
              sheetActive ? "border-transparent bg-muted/70" : "border-primary/50 bg-primary/10"
            )}
          >
            {SHEET_MODES.map((o) => {
              const on = sheetActive && !!mode === o.value;
              const Icon = o.icon;
              return (
                <button
                  key={o.label}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  title={`${o.hint} (${o.value ? "→" : "←"})`}
                  {...(!!mode === o.value && { "data-shortcut": "1", "aria-keyshortcuts": "1" })}
                  {...(sheetActive && !!mode !== o.value && { "data-shortcut": o.value ? "arrowright" : "arrowleft" })}
                  onClick={(e) => onMode(e, o.value)}
                  className={cn(
                    "relative flex items-center gap-1.5 rounded-[10px] px-3 py-1.5 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:px-3.5",
                    on ? "text-primary-foreground" : sheetActive ? "text-foreground hover:bg-background/70" : "text-primary hover:bg-primary/15"
                  )}
                >
                  {on && (
                    <motion.span
                      layoutId="sheet-tab-main"
                      layoutDependency={`${value}${!!mode}`}
                      className="absolute inset-0 rounded-[10px] bg-primary shadow-md shadow-primary/20"
                      transition={{ type: "spring", stiffness: 900, damping: 51 }}
                    />
                  )}
                  <Icon className="relative size-4" />
                  <span className="relative whitespace-nowrap">{o.label}</span>
                </button>
              );
            })}
          </div>
        ) : (
        <button
          type="button"
          role="tab"
          aria-selected={sheetActive}
          data-shortcut="1"
          aria-keyshortcuts="1"
          onClick={(e) => onChange(e, sheet.value)}
          className={cn(
            "relative flex shrink-0 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring sm:px-5",
            sheetActive
              ? "border-transparent text-primary-foreground"
              : "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
          )}
        >
          {sheetActive && (
            <motion.span
              layoutId="sheet-tab-main"
              layoutDependency={value}
              className="absolute inset-0 rounded-xl bg-primary shadow-md shadow-primary/20"
              transition={{ type: "spring", stiffness: 900, damping: 51 }}
            />
          )}
          <SheetIcon className="relative size-[18px]" />
          <span className="relative whitespace-nowrap">Ficha do personagem</span>
        </button>
        )}

        <span aria-hidden="true" className="mx-0.5 w-px shrink-0 self-center bg-border py-3" />

        {/* Demais abas: configurações, mais discretas */}
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          <span className="hidden shrink-0 px-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70 xl:block">
            Editar
          </span>
          {config.map((tab) => {
            const active = tab.value === value;
            const Icon = tab.icon;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                data-shortcut={String(tab.value + 1)}
                aria-keyshortcuts={String(tab.value + 1)}
                onClick={(e) => onChange(e, tab.value)}
                className={cn(
                  "group relative flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sheet-tab-config"
                    layoutDependency={value}
                    className="absolute inset-0 rounded-lg border bg-background shadow-sm"
                    transition={{ type: "spring", stiffness: 900, damping: 51 }}
                  />
                )}
                <Icon className={cn("relative size-3.5 shrink-0", active && "text-primary")} />
                <span className="relative whitespace-nowrap">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      {/* Menu "⋯" (ferramentas e momentos): fora da faixa que rola, sempre à vista. */}
      {menu && <div className="flex shrink-0 rounded-2xl border bg-card/90 p-1.5 shadow-sm backdrop-blur-md">{menu}</div>}
      </div>
      {/* Selo na borda: aparece e some sem empurrar a página */}
      {badge && <div className="absolute -top-3 right-3 z-10">{badge}</div>}
      {below}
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
    // Sem o filtro no fim, o painel não fica num contexto de empilhamento próprio.
    center: { opacity: 1, x: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } },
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
        transition={{ duration: 0.154, ease: [0.22, 1, 0.36, 1] }}
        onAnimationComplete={(def) => {
          if (def === "center") window.dispatchEvent(new Event("resize"));
        }}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}
