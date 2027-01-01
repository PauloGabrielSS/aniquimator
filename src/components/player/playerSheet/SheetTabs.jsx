import { IS_EMBED } from "@/lib/desktopNotify";
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "@/components/shell/toast";
import { AnimatePresence, animate, motion, useMotionValue } from "motion/react";
import { useReducedMotion } from "@/lib/motionPref";
import { Backpack, BarChart3, GraduationCap, Info, Lock, LockOpen, NotebookPen, PencilLine, ScrollText, Search, Sparkles, Swords, UserRound } from "lucide-react";
import { GiCrossedSwords, GiKnapsack, GiQuillInk, GiScrollUnfurled, GiSpellBook, GiVisoredHelm } from "react-icons/gi";
import { CardArt } from "@/components/shell/CardArt";
import { CARD_ART } from "@/libs/cardArt";
import { cn } from "@/lib/utils";
import { useLuxo } from "@/lib/look";
import { SPRING } from "@/lib/motion";
import { fullOrder, moveTab, readTabOrder, saveTabOrder } from "@/libs/tabOrder";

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
    <div className={cn("tw sticky z-[1000] mb-4", IS_EMBED ? "top-1" : "top-[60px]")}>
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
                      transition={{ ...SPRING }}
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
              transition={{ ...SPRING }}
            />
          )}
          <SheetIcon className="relative size-[18px]" />
          <span className="relative whitespace-nowrap">Ficha do personagem</span>
        </button>
        )}

        <span aria-hidden="true" className="mx-0.5 w-px shrink-0 self-center bg-border py-3" />

        {/* Demais abas: configurações, mais discretas */}
        <div className="flex min-w-0 flex-1 items-center gap-0.5">
          <span className="hidden shrink-0 px-1.5 text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground/70 xl:block">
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
                  "group relative flex min-w-fit flex-1 items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[0.8125rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
                  active ? "text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {active && (
                  <motion.span
                    layoutId="sheet-tab-config"
                    layoutDependency={value}
                    className="absolute inset-0 rounded-lg border bg-background shadow-sm"
                    transition={{ ...SPRING }}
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

/**
 * PROTÓTIPO da navegação nova: Personagem, Combate, Equipamento e Notas como lugares;
 * Evoluir (Informações, Estatísticas, Classes, Feitiços) à parte; cadeado de jogo/edição.
 * No celular os quatro lugares vão para uma barra embaixo.
 */
export const PLACES = [
  { key: "main", slug: "principal", label: "Principal", short: "Principal", icon: GiVisoredHelm },
  { key: "skills", slug: "habilidades", label: "Habilidades", short: "Habilid.", icon: GiCrossedSwords },
  { key: "spells", slug: "feiticos", label: "Feitiços", short: "Feitiços", icon: GiSpellBook, art: "var(--aq-mp, #0284c7)" },
  { key: "gear", slug: "equipamentos", label: "Equipamentos", short: "Equip.", icon: GiKnapsack },
  { key: "info", slug: "informacoes", label: "Informações", short: "Infos", icon: GiScrollUnfurled },
  { key: "notes", slug: "notas", label: "Notas", short: "Notas", icon: GiQuillInk },
];

const HOLD_MS = 600;

/**
 * Cadeado da ficha: segurar abre a edição (para não destravar sem querer no meio do jogo); um clique fecha.
 * O fundo enche enquanto a pessoa segura, e um toque curto explica o gesto.
 */
export function LockButton({ locked, onLock }) {
  const [holding, setHolding] = useState(false);
  const timer = useRef(0);
  const justOpened = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  const start = () => {
    justOpened.current = false;
    if (!locked || timer.current) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      timer.current = 0;
      justOpened.current = true;
      setHolding(false);
      onLock();
    }, HOLD_MS);
  };
  // `short`: soltou antes da hora (sair com o dedo ou o mouse só cancela).
  const stop = (short) => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = 0;
    setHolding(false);
    if (short) toast("Segure o cadeado para editar a ficha.", "info");
  };
  const isKey = (e) => e.key === "Enter" || e.key === " ";
  return (
    <button
      type="button"
      aria-pressed={!locked}
      aria-label={locked ? "Segure para abrir a edição" : "Fechar a edição"}
      title={locked ? "Segure para editar" : "Fechar a edição"}
      onPointerDown={(e) => e.button === 0 && start()}
      onPointerUp={() => stop(true)}
      onPointerLeave={() => stop(false)}
      onPointerCancel={() => stop(false)}
      onKeyDown={(e) => isKey(e) && !e.repeat && start()}
      onKeyUp={(e) => isKey(e) && stop(true)}
      onBlur={() => stop(false)}
      onContextMenu={(e) => e.preventDefault()}
      // O clique que vem ao soltar, logo depois de abrir, não pode fechar de novo.
      onClick={() => (justOpened.current ? (justOpened.current = false) : !locked && onLock())}
      className={cn("relative grid size-9 shrink-0 touch-manipulation select-none place-items-center overflow-hidden rounded-lg border outline-none [-webkit-touch-callout:none] focus-visible:ring-2 focus-visible:ring-ring", locked ? "text-muted-foreground hover:text-foreground" : "border-amber-500/50 bg-amber-500/15 text-amber-700 dark:text-amber-300")}
    >
      <span aria-hidden="true" className="absolute inset-0 origin-bottom bg-amber-500/35" style={{ transform: `scaleY(${holding ? 1 : 0})`, transition: holding ? `transform ${HOLD_MS}ms linear` : "transform 160ms ease-out" }} />
      {locked ? <Lock className="relative size-4" /> : <LockOpen className="relative size-4" />}
    </button>
  );
}

/** Aba da barra de baixo do celular. As liberadas vêm na cor da classe. */
function PlaceTab({ o, on, fresh, wide, onPlace }) {
  const Icon = o.icon;
  return (
    <button type="button" role="tab" aria-selected={on} aria-label={fresh ? `${o.label} (nova)` : o.label} onClick={() => onPlace(o.key)} style={{ "--cc": o.color || "var(--primary)" }}
      className={cn("relative flex min-h-14 min-w-0 flex-1 touch-manipulation select-none flex-col items-center justify-center gap-0.5 px-0.5 text-[0.6875rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", wide && "min-w-[4.25rem] shrink-0", on ? "text-[color-mix(in_oklab,var(--cc)_88%,black)] dark:text-[color-mix(in_oklab,var(--cc)_60%,white)]" : "text-muted-foreground")}>
      {on && <motion.span layoutId="sheet-nav-over" aria-hidden="true" className="absolute inset-x-2 top-0 h-[3px] rounded-b-full bg-(--cc)" transition={{ ...SPRING }} />}
      <Icon className={cn("size-5", !on && o.color && "text-[color-mix(in_oklab,var(--cc)_75%,var(--foreground))]")} />
      <span className="max-w-full truncate whitespace-nowrap">{o.short || o.label}</span>
      {fresh && <span aria-hidden="true" className="absolute right-2 top-1.5 size-1.5 rounded-full bg-amber-500" />}
    </button>
  );
}

/** Distância do alto da janela em que a faixa de abas e a lateral grudam, logo abaixo da barra do alto. */
export const STICK_TOP = "top-[calc(72px+var(--aniq-sheet-head,140px))]";

const SEEN = "aniq.seenTabs.";
/** Abas liberadas que a pessoa ainda não abriu nesta ficha. Na primeira visita, as que já existem contam como vistas. */
function useNewTabs(sheetId, places, place) {
  const keys = places.filter((o) => o.color).map((o) => o.key).join();
  const [seen, setSeen] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(SEEN + sheetId)) || keys.split(",");
    } catch {
      return keys.split(",");
    }
  });
  useEffect(() => {
    setSeen((v) => (v.includes(place) ? v : [...v, place]));
  }, [place]);
  useEffect(() => {
    try {
      localStorage.setItem(SEEN + sheetId, JSON.stringify(seen));
    } catch {
      /* só nesta visita */
    }
  }, [sheetId, seen]);
  return (o) => !!o.color && !seen.includes(o.key);
}

/** Cor do papel da página aberta: a aba atual e o painel do conteúdo usam a mesma. */
const PAPER = "color-mix(in oklab, var(--card) 62%, var(--background))";
/** Nas abas liberadas, o papel e a borda da página puxam para a cor da classe. */
const paperOf = (color) => (color ? `color-mix(in oklab, ${color} 15%, ${PAPER})` : PAPER);
const edgeOf = (color) => (color ? `color-mix(in oklab, ${color} 65%, var(--border))` : "var(--border)");

/** Curva que liga o pé da aba aberta à borda da página (12 px, para fora). */
function Flare({ side, color }) {
  const at = side === "left" ? "0 0" : "100% 0";
  return <span aria-hidden="true" className={cn("absolute bottom-0 size-3", side === "left" ? "-left-3" : "-right-3")} style={{ background: `radial-gradient(circle at ${at}, transparent 11px, ${edgeOf(color)} 11.5px, ${edgeOf(color)} 12px, ${paperOf(color)} 12.5px)` }} />;
}

const LIFT_MS = 350;

/**
 * Mover as abas: segurar solta a aba, que acompanha o ponteiro enquanto as outras abrem espaço; soltar grava.
 * Durante o gesto só muda o `order` do CSS (`live`): mexer no DOM no meio cortaria o toque.
 */
function useTabDrag(sheetId, places) {
  const reduce = useReducedMotion();
  const [saved, setSaved] = useState(() => readTabOrder(sheetId));
  const [lifted, setLifted] = useState(null);
  const [live, setLive] = useState(null);
  const x = useMotionValue(0);
  const g = useRef(null); // gesto: { key, el, nav, grab, px, py, order, up }
  const moved = useRef(false); // o clique que vem ao soltar não troca de aba
  const order = fullOrder(saved, places.map((o) => o.key));
  const at = (k) => order.indexOf(k);
  const sorted = [...places].sort((a, b) => at(a.key) - at(b.key));

  const commit = (next) => {
    setSaved(next);
    saveTabOrder(sheetId, next);
  };
  // offsetLeft não conta as animações: dá o lugar certo mesmo com tudo deslizando.
  const follow = () => {
    const d = g.current;
    if (d?.up) x.set(d.px - d.nav.getBoundingClientRect().left - d.grab - d.el.offsetLeft);
  };
  useLayoutEffect(follow, [live]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = () => {
    const d = g.current;
    if (!d) return;
    clearTimeout(d.timer);
    d.off();
    g.current = null;
    if (!d.up) return;
    const end = () => {
      if (d.order !== d.start) commit(d.order);
      setLifted(null);
      setLive(null);
    };
    if (reduce) (x.set(0), end());
    else animate(x, 0, { type: "spring", duration: 0.3, bounce: 0.1 }).then(end);
  };
  useEffect(() => () => (clearTimeout(g.current?.timer), g.current?.off()), []);

  const onMove = (e) => {
    const d = g.current;
    if (!d || e.pointerId !== d.id) return;
    d.px = e.clientX;
    d.py = e.clientY;
    if (!d.up) {
      // Mexeu antes da hora: era um clique escorregado ou a rolagem da página.
      if (Math.hypot(d.px - d.x0, d.py - d.y0) > 8) stop();
      return;
    }
    follow();
    const box = d.nav.getBoundingClientRect();
    let best = null;
    for (const el of d.nav.querySelectorAll("[data-tab]")) {
      if (el === d.el) continue;
      const cx = box.left + el.offsetLeft + el.offsetWidth / 2;
      const cy = box.top + el.offsetTop + el.offsetHeight / 2;
      const far = Math.abs(d.px - cx) - el.offsetWidth / 2 + Math.abs(d.py - cy) * 2;
      if (!best || far < best.far) best = { far, key: el.dataset.tab, after: d.px > cx };
    }
    const next = best ? moveTab(d.order, d.key, best.key, best.after) : d.order;
    if (next !== d.order) setLive((d.order = next));
  };

  const onDown = (e, key) => {
    moved.current = false;
    if (e.button !== 0 || lifted || g.current) return;
    const el = e.currentTarget;
    const nav = el.parentElement;
    const d = { key, el, nav, id: e.pointerId, x0: e.clientX, y0: e.clientY, px: e.clientX, py: e.clientY, order, start: order };
    const up = (ev) => ev.pointerId === d.id && stop();
    window.addEventListener("pointermove", onMoveRef.current);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    const move = onMoveRef.current;
    d.off = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
    d.timer = setTimeout(() => {
      d.up = true;
      d.grab = d.px - nav.getBoundingClientRect().left - el.offsetLeft;
      moved.current = true;
      navigator.vibrate?.(12);
      x.set(0);
      setLive(order);
      setLifted(key);
    }, LIFT_MS);
    g.current = d;
  };
  const onMoveRef = useRef(onMove);

  /** Pelo teclado: Shift + setas. */
  const onKeyDown = (e, key) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!e.shiftKey || !dir || lifted) return;
    const to = sorted[sorted.findIndex((o) => o.key === key) + dir];
    if (!to) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    commit(moveTab(order, key, to.key, dir > 0));
    requestAnimationFrame(() => el.focus());
  };

  return {
    sorted,
    lifted,
    x,
    /** Lugar da aba enquanto alguma está solta. */
    place: (k) => live?.indexOf(k),
    clicked: () => !moved.current,
    bind: (key) => ({ "data-tab": key, onPointerDown: (e) => onDown(e, key), onKeyDown: (e) => onKeyDown(e, key), onContextMenu: (e) => g.current && e.preventDefault(), "aria-keyshortcuts": "Shift+ArrowLeft Shift+ArrowRight" }),
  };
}

/**
 * Visual em abas no PC: marcadores de fichário presos no alto da página do conteúdo (`SheetPage`), embaixo do
 * card do perfil; grudam no alto ao rolar. A aba aberta se funde à página, e as outras são botões soltos. As abas liberadas (com `color`, libs/unlockedTabs.jsx) vêm na cor
 * da classe. Sem espaço para todos os nomes, encolhem para o ícone: primeiro as liberadas, depois as fixas.
 * Segurar uma aba solta ela para mudar de lugar (`useTabDrag`).
 */
export function SheetPlaces({ place, onPlace, places: all, sheetId, onSearch, ref }) {
  const drag = useTabDrag(sheetId, all);
  const places = drag.sorted;
  const color = places.find((o) => o.key === place)?.color;
  const box = useRef(null);
  const [width, setWidth] = useState(0);
  const isNew = useNewTabs(sheetId, places, place);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Conta pela quantidade de letras, sem medir: nada pisca ao trocar de aba. Encolhe só o necessário, da última
  // para a primeira.
  const fresh = new Set();
  const kept = useRef(fresh);
  // Com uma aba solta, os tamanhos não mudam.
  const shorts = drag.lifted ? kept.current : fresh;
  const tight = () => places.reduce((n, o) => n + 6 + (shorts.has(o.key) ? 38 : 46 + o.label.length * 7.8), onSearch ? 92 : 56) > width;
  for (const o of [...places.filter((x) => x.color).reverse(), ...places.filter((x) => !x.color).reverse()]) {
    if (drag.lifted || !width || !tight()) break;
    if (o.key !== place) shorts.add(o.key);
  }
  // Nem só com ícones cabe: vão duas fileiras, e a aberta fica na de baixo, ligada à página.
  const twoRows = !!width && tight();
  kept.current = shorts;
  return (
    <div ref={box} className={cn("sticky z-[900] before:absolute before:inset-x-0 before:-top-3 before:-bottom-[15px] before:-z-10 before:bg-background", STICK_TOP)}>
      <nav ref={ref} role="tablist" aria-label="Abas da ficha" className={cn("relative z-[1] flex flex-wrap-reverse items-start gap-x-1.5 pl-7", onSearch ? "pr-16" : "pr-7")}>
        <AnimatePresence initial={false}>
          {places.map((o) => {
            const on = place === o.key;
            const small = shorts.has(o.key);
            const up = drag.lifted === o.key;
            const Icon = o.icon;
            return (
              <motion.button
                key={o.key}
                {...drag.bind(o.key)}
                layout={drag.lifted && !up ? "position" : false}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={isNew(o) ? `${o.label} (nova)` : o.label}
                title={drag.lifted ? undefined : `${small ? `${o.label} · ` : ""}Segure para mover`}
                onClick={() => drag.clicked() && onPlace(o.key)}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 14 }}
                transition={{ ...SPRING }}
                style={{ "--cc": o.color || "var(--primary)", order: on && twoRows ? -1 : drag.place(o.key), ...(up && { x: drag.x }), ...(on && { background: paperOf(color), borderLeftColor: edgeOf(color), borderRightColor: edgeOf(color), borderTopColor: "var(--cc)" }) }}
                className={cn(
                  "relative flex touch-pan-y select-none items-center gap-2 whitespace-nowrap text-sm outline-none transition-[background-color,color,translate,scale,box-shadow] duration-200 [-webkit-touch-callout:none] focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring",
                  up && cn("!z-20 cursor-grabbing", !on && "!-translate-y-0.5 scale-105 !shadow-lg"),
                  small ? "px-2.5" : "px-3",
                  on
                    ? "z-[1] rounded-t-xl border border-b-0 border-t-[3px] pt-2.5 pb-3 font-semibold text-foreground"
                    : cn(
                        "mb-2 h-9 rounded-full font-medium shadow-sm hover:-translate-y-0.5 active:translate-y-0",
                        o.color
                          ? "bg-[color-mix(in_oklab,var(--cc)_16%,var(--card))] text-[color-mix(in_oklab,var(--cc)_88%,black)] dark:bg-[color-mix(in_oklab,var(--cc)_44%,black)] dark:text-[color-mix(in_oklab,var(--cc)_50%,white)]"
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      )
                )}
              >
                {on && <Flare side="left" color={color} />}
                {on && <Flare side="right" color={color} />}
                <Icon className={cn("size-4 shrink-0", on && "text-[color-mix(in_oklab,var(--cc)_88%,black)] dark:text-[color-mix(in_oklab,var(--cc)_55%,white)]")} />
                {!small && <span>{o.label}</span>}
                {isNew(o) && <span aria-hidden="true" className="absolute right-1 top-1 size-1.5 rounded-full bg-amber-500" />}
              </motion.button>
            );
          })}
        </AnimatePresence>
      </nav>
      {onSearch && (
        <button type="button" onClick={onSearch} data-shortcut="/" aria-keyshortcuts="/" aria-label="Buscar na ficha" title="Buscar na ficha ( / )" className="absolute bottom-2 right-4 z-[2] grid size-9 place-items-center rounded-full bg-muted text-muted-foreground shadow-sm outline-none transition-[color,translate] duration-200 hover:-translate-y-0.5 hover:text-foreground active:translate-y-0 focus-visible:ring-2 focus-visible:ring-ring">
          <Search className="size-[18px]" />
        </button>
      )}
      {/* Tampa da página: repete a borda de cima e os cantos dela, para o desenho continuar inteiro ao rolar. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[calc(100%-1px)] h-4 rounded-t-2xl border border-b-0 transition-[background-color,border-color] duration-200" style={{ background: paperOf(color), borderColor: edgeOf(color) }} />
    </div>
  );
}

/** A página do fichário: o painel em que o conteúdo da aba fica, colado nos marcadores. `tab`: a aba aberta, que dá a cor do papel
 * (nas liberadas) e o desenho do topo dos cards (`art` troca só a cor do desenho). `pools`: PM, PI e PV, para os frascos. */
/** `flat`: sem marcadores em cima (celular). */
export function SheetPage({ children, tab, pools, flat = false, ref }) {
  const color = tab?.color;
  return (
    <div ref={ref} className={cn("min-w-0 rounded-2xl border transition-[background-color,border-color] duration-200", flat ? "p-2" : "-mt-[17px] p-4")} style={{ background: paperOf(color), borderColor: edgeOf(color) }}>
      <CardArt icon={tab?.icon} color={tab?.art || color} art={CARD_ART} pools={pools}>{children}</CardArt>
    </div>
  );
}

/**
 * Cabeçalho fixo da ficha Moderna. `header(tools)` desenha os números; `tools` traz busca (no celular), cadeado e ⋯.
 * `phone`: as abas vão para uma barra embaixo, que rola de lado quando há abas liberadas; senão, quem mostra é o `SheetPlaces`.
 */
export function SheetNav({ place, onPlace, menu, locked, onLock, canLock, header, badge, places = PLACES, phone = false, sheetId, onSearch }) {
  // Altura do cabeçalho fixo: as ações rápidas grudam logo abaixo dele.
  const headRef = useRef(null);
  const bar = useRef(null);
  const luxo = useLuxo();
  const isNew = useNewTabs(sheetId, places, place);
  useEffect(() => {
    const el = headRef.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--aniq-sheet-head", `${Math.round(el.getBoundingClientRect().height)}px`));
    ro.observe(el);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty("--aniq-sheet-head"); };
  }, []);
  // Avisos do rodapé (crise, toasts) sobem acima da barra de abas do celular.
  useEffect(() => {
    document.documentElement.style.setProperty("--aniq-sheet-nav-h", "64px");
    return () => document.documentElement.style.removeProperty("--aniq-sheet-nav-h");
  }, []);
  // A aba aberta fica à vista na barra que rola.
  useEffect(() => {
    const on = bar.current?.querySelector('[aria-selected="true"]');
    if (on) bar.current.scrollTo({ left: on.offsetLeft - (bar.current.clientWidth - on.offsetWidth) / 2, behavior: "smooth" });
  }, [place, phone]);
  const tools = (
    <>
      {phone && onSearch && <button type="button" onClick={onSearch} aria-label="Buscar na ficha" className="grid size-9 shrink-0 place-items-center rounded-lg border text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><Search className="size-4" /></button>}
      {canLock && <LockButton locked={locked} onLock={onLock} />}
      {menu && <div className="flex shrink-0">{menu}</div>}
    </>
  );
  return (
    <div className={cn("tw sticky z-[1000] mb-4 max-md:mb-3", IS_EMBED ? "top-1" : "top-[60px]")}>
      <div ref={headRef} data-luxo="nav" className={cn("rounded-2xl border bg-card/95 shadow-sm backdrop-blur-md", luxo && "dark")}>
        {phone && header ? header(tools) : (
          <div className={cn("flex items-center gap-2 pr-3", !header && "justify-end py-2")}>
            {header && <div className="min-w-0 flex-1 self-stretch">{header(null)}</div>}
            {tools}
          </div>
        )}
        {!locked && (
          <div className="flex items-center gap-2 rounded-b-2xl border-t border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs text-amber-800 dark:text-amber-200">
            <PencilLine className="size-3.5 shrink-0" /> Modo edição: itens, textos e cartões podem ser mudados ou removidos.
          </div>
        )}
      </div>
      {badge && <div className="absolute -top-3 right-3 z-10">{badge}</div>}
      {phone && (
        <nav ref={bar} data-bottom-bar data-luxo="nav" role="tablist" aria-label="Abas da ficha" className={cn("fixed inset-x-0 bottom-0 z-[1100] flex overflow-x-auto overscroll-x-contain border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md [scrollbar-width:none]", luxo && "dark")}>
          {places.map((o) => <PlaceTab key={o.key} o={o} on={place === o.key} fresh={isNew(o)} wide={places.length > 6} onPlace={onPlace} />)}
        </nav>
      )}
    </div>
  );
}

/**
 * Deslizar para o lado troca de aba no celular. Ignora gestos que começam em campos,
 * controles deslizantes e listas que rolam para o lado.
 */
export function useSwipeTabs(places, place, onPlace) {
  const start = useRef(null);
  const onTouchStart = (e) => {
    if (window.innerWidth >= 768 || e.touches.length !== 1) return (start.current = null);
    const el = e.target;
    if (el.closest?.("input, textarea, select, [role=slider], [data-no-swipe], [contenteditable=true]")) return (start.current = null);
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.scrollWidth > n.clientWidth + 4 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return (start.current = null);
    }
    start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() };
  };
  const onTouchEnd = (e) => {
    const s0 = start.current;
    start.current = null;
    if (!s0) return;
    const dx = e.changedTouches[0].clientX - s0.x;
    const dy = e.changedTouches[0].clientY - s0.y;
    const fast = Math.abs(dx) / Math.max(1, Date.now() - s0.t) > 0.5;
    if (Math.abs(dx) < (fast ? 40 : 80) || Math.abs(dy) > Math.abs(dx) * 0.6) return;
    const i = places.findIndex((o) => o.key === place);
    const next = places[i + (dx < 0 ? 1 : -1)];
    if (next) onPlace(next.key);
  };
  return { onTouchStart, onTouchEnd };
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
