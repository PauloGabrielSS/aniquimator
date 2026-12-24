import React from "react";
import { ChevronDown, Columns2, Rows2, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { ORIENTABLE, orientOf, setOrient, toggleCollapsed, useCombatLayout } from "@/lib/combatLayout";

const ORIENTS = [
  ["v", "Na vertical", Rows2],
  ["h", "Na horizontal", Columns2],
];

/** Botões de direção (vertical, horizontal e, onde existe, automático) de um painel. */
export function OrientTools({ id }) {
  const layout = useCombatLayout();
  if (!(id in ORIENTABLE)) return null;
  const now = orientOf(layout, id);
  const list = ORIENTABLE[id] === "auto" ? [...ORIENTS, ["auto", "Automático (pela largura)", Sparkles]] : ORIENTS;
  return (
    <span role="radiogroup" aria-label="Direção do painel" className="inline-flex shrink-0 items-center rounded-lg bg-muted p-0.5">
      {list.map(([o, label, Icon]) => (
        <button
          key={o}
          type="button"
          role="radio"
          aria-checked={now === o}
          aria-label={label}
          title={label}
          onClick={() => setOrient(id, o)}
          className={cn("grid size-7 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", now === o ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}
        >
          <Icon className="size-3.5" />
        </button>
      ))}
    </span>
  );
}

/**
 * Moldura comum dos painéis do combate do mestre: ícone, título, contagem, ações,
 * direção (vertical ou horizontal) e recolher. Recolhido, fica só a barra do título.
 */
export default function CombatPanel({ id, icon: Icon, title, count, tone, actions, collapsible = true, className, bodyClassName, children }) {
  const layout = useCombatLayout();
  const closed = collapsible && layout.collapsed.includes(id);
  const bodyId = `painel-${id}`;
  return (
    <section aria-label={title} className={cn("flex min-h-0 min-w-0 flex-col rounded-2xl border bg-card text-card-foreground", tone, className)}>
      <header className={cn("flex min-h-12 flex-wrap items-center gap-2 px-3 py-1.5", !closed && "border-b")}>
        {collapsible ? (
          <button type="button" onClick={() => toggleCollapsed(id)} aria-expanded={!closed} aria-controls={bodyId} className="-ml-1 flex min-h-9 min-w-0 items-center gap-2 rounded-lg px-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-200", closed && "-rotate-90")} />
            {Icon && <Icon className="size-4 shrink-0 text-primary" />}
            <h2 className="m-0 truncate text-sm font-semibold">{title}</h2>
          </button>
        ) : (
          <span className="flex min-w-0 items-center gap-2">
            {Icon && <Icon className="size-4 shrink-0 text-primary" />}
            <h2 className="m-0 truncate text-sm font-semibold">{title}</h2>
          </span>
        )}
        {count != null && count !== false && <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">{count}</span>}
        <span className="ml-auto flex flex-wrap items-center justify-end gap-1.5">
          {!closed && actions}
          {!closed && <OrientTools id={id} />}
        </span>
      </header>
      {!closed && (
        <div id={bodyId} className={cn("min-h-0 flex-1 p-3", bodyClassName)}>
          {children}
        </div>
      )}
    </section>
  );
}

/** Painel recolhido numa linha com outros: uma faixa estreita, de pé, com o nome. */
export function PanelRail({ id, icon: Icon, title, count }) {
  return (
    <button
      type="button"
      onClick={() => toggleCollapsed(id)}
      aria-expanded={false}
      title={`Abrir: ${title}`}
      className="flex h-full min-h-40 w-11 shrink-0 flex-col items-center gap-2 rounded-2xl border bg-card py-3 text-sm font-semibold text-card-foreground outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
    >
      {Icon && <Icon className="size-4 shrink-0 text-primary" />}
      {count != null && count !== false && <span className="rounded-md bg-muted px-1 text-[0.6875rem] tabular-nums text-muted-foreground">{count}</span>}
      <span className="whitespace-nowrap [writing-mode:vertical-rl]">{title}</span>
    </button>
  );
}
