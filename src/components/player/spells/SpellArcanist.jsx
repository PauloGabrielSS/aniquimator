import React, { useState } from "react";
import InlineMd from "../../shell/InlineMd";
import { ChevronDown, EyeOff, Infinity as InfinityIcon, Pencil, Sparkles, Waves, Zap } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { Markdown } from "../../shell/MarkdownField";
import { ARCANA_ICONS } from "../../../libs/arcanaIconData";
import arcanaCatalog, { arcanaBooks } from "../../../libs/arcana";
import { SpellGlyph, suggestSpellIcon, useSpellIcons } from "../../../libs/spellIcons";

/** Ícone do Arcano: o do livro, ou um sugerido pelos domínios (Arcanos criados pela mesa). */
export function ArcanaBadge({ arcana, size = "lg" }) {
  const icons = useSpellIcons();
  const known = ARCANA_ICONS[arcana.name];
  const icon = known ? { vb: known.vb, d: known.d } : suggestSpellIcon(icons, { name: arcana.name, description: `${arcana.domain || ""} ${arcana.description || ""}` });
  const color = known?.color;
  const dims = size === "lg" ? "size-14 rounded-2xl" : "size-9 rounded-xl";
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center text-white shadow-md ring-1 ring-inset ring-white/20", dims, !color && "bg-gradient-to-br from-primary to-primary/70 text-primary-foreground")}
      style={color ? { background: `linear-gradient(145deg, ${color}, color-mix(in oklab, ${color} 60%, black))` } : undefined}
    >
      <SpellGlyph icon={icon} className={cn(size === "lg" ? "size-9" : "size-6", "drop-shadow-[0_1px_1px_rgb(0_0_0/0.35)]")} />
    </span>
  );
}

function Phase({ icon: Icon, label, title, children, tone }) {
  const empty = !children || !String(children).trim();
  // Títulos genéricos ("Fundir", "Dispensar"…) já aparecem no rótulo.
  const generic = !title || /^(fundir|merge|pulsar|pulse|dispensar|dismiss)$/i.test(String(title).trim());
  return (
    <div className={cn("rounded-xl border px-3 py-2.5", tone)}>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="flex items-center gap-1 text-[0.6875rem] font-bold uppercase tracking-wider">
          <Icon className="size-3.5" />
          {label}
        </span>
        {!generic && <span className="text-sm font-semibold">{title}</span>}
      </div>
      <div className="mt-1 text-sm text-foreground/85">{empty ? <span className="text-muted-foreground">—</span> : <Markdown>{children}</Markdown>}</div>
    </div>
  );
}

/** Card de um Arcano: ícone, domínios e as fases Fundir / Pulsar / Dispensar. */
export default function SpellArcanist({ arcana, rework, onEdit, isEditMode, action, banner, defaultOpen = true, className }) {
  const [open, setOpen] = useState(defaultOpen);
  const showInPlayerSheet = arcana.showInPlayerSheet || arcana.showInPlayerSheet === undefined;
  const fromBook = arcanaCatalog.find((a) => a.name === arcana.name);
  const domains = String(arcana.domain || "")
    .split(/[,;]/)
    .map((d) => d.trim())
    .filter(Boolean);
  const name = arcana.name === "New Arcana" ? "Novo Arcano" : arcana.name;
  // A referência do livro já aparece acima do nome: tira o "(Livro, p. X)" do fim da descrição.
  const description = String(arcana.description || "").replace(/\s*\([^()]*,\s*p\.\s*\d+\)\s*$/, "");

  return (
    <article className={cn("tw mb-3 overflow-hidden rounded-2xl border bg-background/40 text-left", !showInPlayerSheet && "opacity-75", className)}>
      {banner}
      {/* Sem espaço (celular estreito), Invocar desce para baixo do nome em vez de espremê-lo letra por letra. */}
      <header className="flex flex-wrap items-start gap-3 border-b bg-gradient-to-r from-primary/10 to-transparent px-3 py-3">
        <ArcanaBadge arcana={arcana} />
        <div className="min-w-[min(9rem,100%)] flex-1">
          {fromBook && (
            <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {arcanaBooks[fromBook.book]} · p. {fromBook.page}
            </p>
          )}
          <div className="flex items-center gap-1.5">
            <h4 className="min-w-0 break-words text-lg font-bold leading-tight">{name}</h4>
            {!showInPlayerSheet && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <EyeOff tabIndex={0} className="size-3.5 shrink-0 text-muted-foreground" aria-label="Oculto na ficha" />
                </TooltipTrigger>
                <TooltipContent>Não aparece na ficha de combate</TooltipContent>
              </Tooltip>
            )}
          </div>
          {description && <p className="mt-0.5 text-sm italic text-muted-foreground"><InlineMd>{description}</InlineMd></p>}
          {domains.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {domains.map((d) => (
                <span key={d} className="rounded-full border border-primary/25 bg-primary/10 px-2 py-px text-[0.6875rem] font-medium text-primary">
                  <InlineMd>{d}</InlineMd>
                </span>
              ))}
            </div>
          )}
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          {action}
          {isEditMode && onEdit && (
            <button type="button" aria-label={`Editar ${name}`} onClick={onEdit} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
              <Pencil className="size-4" />
            </button>
          )}
          <button
            type="button"
            aria-label={open ? "Recolher" : "Expandir"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        </div>
      </header>

      {open && (
        <div className="grid gap-2 p-3 md:grid-cols-2">
          <Phase icon={InfinityIcon} label="Fundir" title={arcana.merge} tone="border-primary/25 bg-primary/5 text-primary [&_.text-sm]:text-foreground">
            {arcana.mergeDesc}
          </Phase>
          {rework && (
            <Phase icon={Waves} label="Pulsar" title={arcana.pulse} tone="border-sky-500/30 bg-sky-500/5 text-sky-700 dark:text-sky-300 [&_.text-sm]:text-foreground">
              {arcana.pulseDesc}
            </Phase>
          )}
          <Phase
            icon={Zap}
            label="Dispensar"
            title={arcana.dismiss}
            tone={cn("border-amber-500/35 bg-amber-500/5 text-amber-700 dark:text-amber-300 [&_.text-sm]:text-foreground", rework && "md:col-span-2")}
          >
            {arcana.dismissDesc}
          </Phase>
        </div>
      )}
      {!open && (
        <p className="flex items-center gap-1 px-3 py-2 text-xs text-muted-foreground">
          <Sparkles className="size-3" /> Fundir{rework ? ", Pulsar" : ""} e Dispensar recolhidos.
        </p>
      )}
    </article>
  );
}
