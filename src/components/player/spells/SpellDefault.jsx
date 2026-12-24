import React, { useState } from "react";
import { ChevronDown, Clock, Cog, Crosshair, Droplet, EyeOff, Pencil, Swords, Target, Zap } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import attributes from "../../../libs/attributes";
import { spellTargets } from "../../../libs/skillTargets";
import TargetBadges from "../TargetBadges";
import { limitFromText } from "../../../libs/skillLimits";
import { useTranslate } from "../../../translation/translate";
import { Markdown } from "../../shell/MarkdownField";
import { SpellIcon } from "../../../libs/spellIcons";
import { damageType, spellDamageTypes } from "../../../libs/damageTypes";
import { TypeIcon } from "../stats/types";

function Meta({ icon: Icon, label, children, className }) {
  return (
    <span className={cn("inline-flex min-w-0 max-w-full items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-[0.6875rem]", className)}>
      <Icon className="size-3 shrink-0 text-muted-foreground" />
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 font-semibold text-foreground">{children}</span>
    </span>
  );
}

/** Um feitiço comum: nome, custo, alvo, duração, descrição e teste mágico (se ofensivo). */
export default function SpellDefault({
  spellName,
  mp,
  maxTargets,
  targetDesc,
  duration,
  description,
  onEdit,
  isOffensive,
  attr1,
  attr2,
  showInPlayerSheet,
  isMagisphere,
  isEditMode,
  spell,
  icon,
  action,
  collapsible = false,
  footer,
  crisis = false, // personagem em Crise: mostra o custo de Crise, se o feitiço tiver
}) {
  const { t } = useTranslate();
  const [open, setOpen] = useState(!collapsible);
  const a1 = attributes[attr1]?.shortcaps;
  const a2 = attributes[attr2]?.shortcaps;
  const name = spellName === "New Spell" ? "Novo feitiço" : spellName;
  const crisisMp = spell?.crisisMp === "" || spell?.crisisMp == null ? null : Number(spell.crisisMp);
  const reduced = crisis && crisisMp != null;
  const shownMp = reduced ? crisisMp : mp ?? 0;
  const dmg = spell?.damage === "" || spell?.damage == null ? null : Number(spell.damage);
  const damageKeys = spellDamageTypes({
    damageType: spell?.damageType,
    description: spell?.description ?? description,
  }).filter((k) => damageType(k));
  const iconSpell = {
    name: spell?.name ?? (typeof spellName === "string" ? spellName : ""),
    description: spell?.description ?? description,
    isOffensive: spell?.isOffensive ?? isOffensive,
    icon: icon !== undefined ? icon : spell?.icon,
  };

  return (
    <article
      className={cn(
        "tw relative isolate mb-2 rounded-xl border bg-background/40 px-3 py-2.5 text-left",
        isOffensive && "border-l-[3px] border-l-red-600",
        !showInPlayerSheet && "opacity-75"
      )}
    >
      <div className={cn("flex items-start gap-2.5", action && "flex-wrap sm:flex-nowrap")}>
        <span
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-xl shadow-sm ring-1 ring-inset ring-white/15",
            isOffensive
              ? "bg-gradient-to-br from-red-500 to-red-800 text-white"
              : "bg-gradient-to-br from-primary to-primary/70 text-primary-foreground"
          )}
        >
          <SpellIcon spell={iconSpell} className="size-6 drop-shadow-[0_1px_1px_rgb(0_0_0/0.3)]" />
        </span>
        {/* No celular, custo e botões descem para uma linha própria. */}
        <div className={cn("min-w-0 flex-1", action && "basis-[calc(100%-3.5rem)] sm:basis-0")}>
          <div className="flex flex-wrap items-center gap-1.5">
            {isOffensive && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Zap tabIndex={0} className="size-3.5 shrink-0 fill-red-500 text-red-600" aria-label="Ofensivo" />
                </TooltipTrigger>
                <TooltipContent>Feitiço ofensivo: exige Teste Mágico</TooltipContent>
              </Tooltip>
            )}
            <h4 className="text-sm font-semibold">{name}</h4>
            <TargetBadges targets={spellTargets({ name: spellName || name, targetDesc, isOffensive }, t)} limit={limitFromText(description)} />
            {isMagisphere && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-sky-500/15 px-1.5 py-px text-[0.625rem] font-semibold text-sky-700 dark:text-sky-300">
                <Cog className="size-3" /> Magisfera
              </span>
            )}
            {!showInPlayerSheet && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <EyeOff tabIndex={0} className="size-3.5 text-muted-foreground" aria-label="Oculto na ficha" />
                </TooltipTrigger>
                <TooltipContent>Não aparece na ficha de combate</TooltipContent>
              </Tooltip>
            )}
          </div>
          <div className="mt-1.5 flex flex-wrap gap-1">
            {damageKeys.map((k) => {
              const dt = damageType(k);
              return (
                <span
                  key={k}
                  className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.6875rem] font-semibold"
                  style={{
                    background: `color-mix(in oklab, ${dt.color} 18%, transparent)`,
                    borderColor: `color-mix(in oklab, ${dt.color} 55%, transparent)`,
                  }}
                  title={`Dano de ${dt.label.toLowerCase()}`}
                >
                  <span className="flex scale-[0.8]">
                    <TypeIcon type={k} />
                  </span>
                  {dt.label}
                </span>
              );
            })}
            {targetDesc && (
              <Meta icon={Target} label="Alvo">
                {targetDesc}
              </Meta>
            )}
            {duration && (
              <Meta icon={Clock} label="Duração">
                {typeof duration === "string" ? t(duration) : duration}
              </Meta>
            )}
            {isOffensive && a1 && a2 && (
              <Meta icon={Crosshair} label="Teste" className="bg-red-500/10">
                【{t(a1)} + {t(a2)}】
              </Meta>
            )}
            {dmg != null && isOffensive && (
              <Meta icon={Swords} label="Dano" className="bg-red-500/10">
                【RA + {dmg}】
              </Meta>
            )}
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              tabIndex={0}
              className={cn("ml-auto flex shrink-0 cursor-help flex-col items-center justify-center rounded-lg bg-sky-500/12 px-2.5 py-1 text-sky-700 dark:text-sky-300", reduced && "bg-rose-500/12 text-rose-700 ring-1 ring-rose-500/40 dark:text-rose-300")}
            >
              <span className="flex items-baseline gap-0.5 text-lg font-bold leading-none tabular-nums">
                {reduced && <s className="mr-0.5 text-xs font-semibold opacity-60">{mp ?? 0}</s>}
                {shownMp}
                {maxTargets !== 1 && <span className="text-xs font-semibold">×A</span>}
              </span>
              <span className="mt-0.5 flex items-center gap-0.5 text-[0.625rem] font-semibold uppercase tracking-wide opacity-80">
                <Droplet className="size-2.5" /> PM
              </span>
              {crisisMp != null && !reduced && <span className="mt-0.5 text-[0.5625rem] font-semibold leading-none text-rose-700 dark:text-rose-400">Crise: {crisisMp}</span>}
              {reduced && <span className="mt-0.5 text-[0.5625rem] font-bold uppercase leading-none">Em Crise</span>}
            </span>
          </TooltipTrigger>
          <TooltipContent>
            {maxTargets !== 1 ? `${shownMp} PM por alvo${maxTargets > 1 ? ` (até ${maxTargets} alvos)` : ""}` : `Custa ${shownMp} PM`}
            {crisisMp != null && (reduced ? ` (custo em Crise; fora dela, ${mp ?? 0})` : `. Em Crise: ${crisisMp} PM`)}
          </TooltipContent>
        </Tooltip>
        {action}
        {collapsible && description?.trim() && (
          <button
            type="button"
            aria-label={open ? "Recolher descrição" : "Ver descrição"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
          </button>
        )}
        {isEditMode && (
          <button
            type="button"
            aria-label={`Editar ${name}`}
            onClick={onEdit}
            className="grid size-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <Pencil className="size-4" />
          </button>
        )}
      </div>
      {open && description?.trim() && (
        <div className="mt-2 border-t border-dashed pt-2 text-sm text-foreground/85">
          <Markdown terms={!!showInPlayerSheet}>{description}</Markdown>
        </div>
      )}
      {footer}
    </article>
  );
}
