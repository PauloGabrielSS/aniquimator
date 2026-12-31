import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ChevronUp, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const KEY = "aniq.combatDock";
const readOpen = () => {
  try {
    return localStorage.getItem(KEY) || null;
  } catch {
    return null;
  }
};

/** Qual aba da lateral está aberta (só uma por vez). Fica salvo neste aparelho. */
export function useCombatDock() {
  const [open, setOpen] = useState(readOpen);
  useEffect(() => {
    try {
      if (open) localStorage.setItem(KEY, open);
      else localStorage.removeItem(KEY);
    } catch {
      /* só nesta página */
    }
  }, [open]);
  /** Abre a aba; se já estiver aberta, fecha. `force` abre sem alternar. */
  const toggle = (id, force) => setOpen((cur) => (cur === id && !force ? null : id));
  return [open, toggle, setOpen];
}

/**
 * Lateral do combate do mestre: uma fileira de abas de pé (NPCs, Zonas, Jogadores,
 * Relógios, Histórico). Abrir uma fecha a que estava aberta; tocar de novo fecha.
 * No celular as abas ficam numa fileira deitada e o conteúdo abre embaixo.
 * `tabs`: [{ id, label, icon, count, width, body }].
 */
export default function CombatDock({ tabs, open, onToggle, isMobile, bottomGap = 0, menu, menuOnMobile = false, autoHide }) {
  // "Aparece ao passar o mouse": a lateral fica escondida na borda e desliza por cima do quadro.
  const [over, setShown] = useState(false);
  const hideTimer = useRef(null);
  const navRef = useRef(null);
  const show = () => {
    clearTimeout(hideTimer.current);
    setShown(true);
  };
  const hideLater = () => {
    clearTimeout(hideTimer.current);
    // Com um menu aberto (o "⋯", que abre em outra camada), a lateral espera ele fechar.
    hideTimer.current = setTimeout(() => (navRef.current?.querySelector('[aria-expanded="true"]') ? hideLater() : setShown(false)), 350);
  };
  useEffect(() => () => clearTimeout(hideTimer.current), []);
  // "^" recolhe os nomes das abas: só o ícone, com o nome ao passar o mouse ou na aba aberta.
  const [compact, setCompact] = useState(() => {
    try {
      return localStorage.getItem("aniq.combatDockCompact") === "1";
    } catch {
      return false;
    }
  });
  const toggleCompact = () =>
    setCompact((c) => {
      try {
        localStorage.setItem("aniq.combatDockCompact", c ? "0" : "1");
      } catch {
        /* só nesta página */
      }
      return !c;
    });
  const list = tabs.filter(Boolean);
  const cur = list.find((t) => t.id === open);
  // Mesma altura do quadro do combate: do topo dela até o fim da janela (menos a barra de baixo).
  const ref = useRef(null);
  const [h, setH] = useState(null);
  useLayoutEffect(() => {
    if (isMobile) return;
    const calc = () => ref.current && setH(Math.max(360, Math.floor(window.innerHeight - ref.current.getBoundingClientRect().top - window.scrollY - 12 - bottomGap)));
    calc();
    window.addEventListener("resize", calc);
    return () => window.removeEventListener("resize", calc);
  }, [isMobile, bottomGap]);
  if (!list.length) return null;
  if (isMobile)
    return (
      <div className="tw flex flex-col gap-2">
        <div className="flex items-center gap-1.5">
        <div role="tablist" aria-label="Lateral do combate" className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-0.5">
          {list.map((t) => (
            <React.Fragment key={t.id}>
              <Tab tab={t} on={cur?.id === t.id} onClick={() => onToggle(t.id)} flat />
              {t.divider && <span aria-hidden="true" className="my-1.5 w-px shrink-0 bg-border" />}
            </React.Fragment>
          ))}
        </div>
        {menuOnMobile && menu}
        </div>
        {cur && <Panel tab={cur} onClose={() => onToggle(cur.id)} className="max-h-[70vh] w-full" />}
      </div>
    );
  const body = (
    <>
      <div className={cn("flex w-11 shrink-0 flex-col gap-1.5 rounded-2xl border bg-card p-1 text-card-foreground", autoHide && "shadow-lg")}>
      <div role="tablist" aria-label="Lateral do combate" aria-orientation="vertical" className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto">
        {list.map((t) => (
          <React.Fragment key={t.id}>
            <Tab tab={t} on={cur?.id === t.id} onClick={() => onToggle(t.id)} compact={compact} />
            {t.divider && <span aria-hidden="true" className="mx-1.5 h-px shrink-0 bg-border" />}
          </React.Fragment>
        ))}
      </div>
      <div className="flex shrink-0 flex-col gap-1 border-t pt-1.5">
        {menu}
        <button type="button" onClick={toggleCompact} aria-pressed={compact} aria-label={compact ? "Mostrar os nomes das abas" : "Recolher os nomes das abas"} title={compact ? "Mostrar os nomes" : "Recolher os nomes"} className="grid h-8 place-items-center rounded-xl text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <ChevronUp className={cn("size-4 transition-transform", compact && "rotate-180")} />
        </button>
      </div>
      </div>
      {cur && <Panel tab={cur} onClose={() => onToggle(cur.id)} style={{ width: cur.width || "20rem" }} className={autoHide ? "shadow-lg" : undefined} />}
    </>
  );
  // "Ao passar o mouse" (como uma sidebar): a fileira fica só com os ícones e, com o mouse
  // em cima, abre por cima do quadro mostrando os nomes. O painel aberto fica ao lado, como sempre.
  // Com um painel aberto fica só nos ícones: aberta, ela cobriria o painel e pegaria o clique e o arrasto dele.
  const shown = over && !cur;
  if (autoHide)
    return (
      <div ref={ref} className="tw flex min-h-0 shrink-0 gap-2" style={h ? { height: h } : undefined}>
        <div className="relative w-12 shrink-0" onMouseEnter={show} onMouseLeave={hideLater} onFocusCapture={(e) => e.target.matches?.(":focus-visible") && show()} onBlurCapture={hideLater}>
          <nav ref={navRef} aria-label="Lateral do combate" className={cn("absolute left-0 top-0 z-40 flex h-full flex-col gap-1.5 overflow-hidden rounded-2xl border bg-card p-1 text-card-foreground transition-[width,box-shadow] duration-200 ease-[var(--aq-ease-out)] motion-reduce:transition-none", shown ? "w-56 shadow-xl" : "w-12")}>
            <div role="tablist" aria-orientation="vertical" className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden">
              {list.map((t) => (
                <React.Fragment key={t.id}>
                  <RowTab tab={t} on={cur?.id === t.id} open={shown} onClick={() => onToggle(t.id)} />
                  {t.divider && <span aria-hidden="true" className="mx-1.5 my-0.5 h-px shrink-0 bg-border" />}
                </React.Fragment>
              ))}
            </div>
            {menu && <div className="flex shrink-0 flex-col gap-1 border-t pt-1.5">{menu}</div>}
          </nav>
        </div>
        {cur && <Panel tab={cur} onClose={() => onToggle(cur.id)} style={{ width: cur.width || "20rem" }} />}
      </div>
    );
  return (
    <div ref={ref} className="tw flex min-h-0 shrink-0 gap-2" style={h ? { height: h } : undefined}>
      {body}
    </div>
  );
}

/** Aba da sidebar: ícone sempre; o nome (e a contagem) aparecem quando ela abre. */
function RowTab({ tab: t, on, open, onClick }) {
  const Icon = t.icon;
  const count = t.count != null && t.count !== false && t.count !== 0 ? t.count : null;
  return (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      aria-controls={`lateral-${t.id}`}
      aria-label={t.ping ? t.pingLabel || `${t.label}: ${count ?? ""} novo${count === 1 ? "" : "s"}` : t.label}
      title={open ? undefined : t.label}
      onClick={onClick}
      className={cn("relative flex min-h-10 shrink-0 items-center gap-3 rounded-xl px-2.5 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
    >
      <span className="relative shrink-0">
        {Icon && <Icon className="size-[1.125rem]" />}
        {t.ping && (
          <span className="absolute -right-1.5 -top-1.5 flex size-2.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-75 motion-reduce:hidden" />
            <span className="relative inline-flex size-2.5 rounded-full bg-amber-500 ring-2 ring-card" />
          </span>
        )}
      </span>
      <span className={cn("min-w-0 flex-1 truncate whitespace-nowrap text-left transition-opacity duration-150", open ? "opacity-100" : "opacity-0")}>{t.label}</span>
      {count != null && <span className={cn("shrink-0 rounded-md px-1.5 text-[0.6875rem] tabular-nums transition-opacity", on ? "bg-primary-foreground/20" : "bg-muted", open ? "opacity-100" : "opacity-0")}>{count}</span>}
    </button>
  );
}

function Tab({ tab: t, on, onClick, flat, compact }) {
  const Icon = t.icon;
  const count = t.count != null && t.count !== false && t.count !== 0 ? t.count : null;
  const btn = (
    <button
      type="button"
      role="tab"
      aria-selected={on}
      aria-controls={`lateral-${t.id}`}
      onClick={onClick}
      title={compact && !on && !flat ? undefined : on ? `Fechar: ${t.label}` : t.label}
      aria-label={t.ping ? t.pingLabel || `${t.label}: ${count ?? ""} novo${count === 1 ? "" : "s"}` : t.label}
      className={cn(
        "relative flex shrink-0 items-center rounded-xl text-xs font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
        flat ? "min-h-10 gap-1.5 border px-3" : "flex-col gap-1 px-1 py-2 text-[0.6875rem]",
        on ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"
      )}
    >
      {Icon && (
        <span className="relative">
          <Icon className="size-4 shrink-0" />
          {/* Aviso de coisa nova (pedidos): ponto que pulsa no canto do ícone. Sem animação, fica só o ponto. */}
          {t.ping && (
            <span className="absolute -right-1.5 -top-1.5 flex size-2.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-75 motion-reduce:hidden" />
              <span className="relative inline-flex size-2.5 rounded-full bg-amber-500 ring-2 ring-card" />
            </span>
          )}
        </span>
      )}
      {(flat || !compact || on) && <span className={cn("whitespace-nowrap", !flat && "[writing-mode:vertical-rl]")}>{t.label}</span>}
      {count != null && (flat || t.ping) && <span className={cn("rounded-md px-1 text-[0.625rem] tabular-nums", on ? "bg-primary-foreground/20" : "bg-muted")}>{count}</span>}
    </button>
  );
  if (!compact || flat || on) return btn;
  return (
    <Tooltip delayDuration={100}>
      <TooltipTrigger asChild>{btn}</TooltipTrigger>
      <TooltipContent side="right">{t.label}{t.count ? ` · ${t.count}` : ""}</TooltipContent>
    </Tooltip>
  );
}


function Panel({ tab: t, onClose, className, style }) {
  const Icon = t.icon;
  return (
    <section id={`lateral-${t.id}`} role="tabpanel" aria-label={t.label} style={style} className={cn("flex min-h-0 min-w-0 shrink-0 flex-col rounded-2xl border bg-card text-card-foreground", className)}>
      <header className="flex min-h-11 items-center gap-2 border-b py-1.5 pl-3 pr-1.5">
        {Icon && <Icon className="size-4 shrink-0 text-primary" />}
        <h2 className="m-0 min-w-0 flex-1 truncate text-sm font-semibold">{t.title || t.label}</h2>
        {t.actions}
        <button type="button" onClick={onClose} aria-label={`Fechar ${t.label}`} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          <X className="size-4" />
        </button>
      </header>
      <div className={cn("flex min-h-0 flex-1 flex-col gap-2.5", t.flush ? "p-0" : "p-3", !t.noScroll && !t.flush && "overflow-y-auto")}>{t.body}</div>
    </section>
  );
}
