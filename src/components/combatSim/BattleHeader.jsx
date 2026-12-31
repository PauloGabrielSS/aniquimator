import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, CircleCheck, Clock, ChevronLeft, ChevronRight, CloudCheck, Pencil, Save, Swords, Zap } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ClockPie } from "./CombatSimClocks";
import { CombatIcon } from "./CombatLookDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const ago = (date) => {
  if (!date) return null;
  const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 10) return "agora";
  if (s < 60) return `há ${s} s`;
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  return `há ${Math.floor(s / 3600)} h`;
};

/** Relógio sem as seções: pizza contínua. */
// Relógio sem as seções (visão do jogador): só o ícone, sem progresso.
const VaguePie = ({ className }) => <span aria-hidden="true" className={cn("grid shrink-0 place-items-center rounded-full border border-dashed text-muted-foreground", className)}><Clock className="size-3/5" /></span>;

/** Topo do encontro: nome editável, rodada e salvamento. */
export default function BattleHeader({
  encounterName,
  isEditing,
  handleEditClick,
  handleEncounterNameChange,
  handleBlur,
  handleKeyPress,
  handleSaveState,
  round,
  calm,
  handleIncreaseRound,
  handleDecreaseRound,
  isMobile,
  isDifferentUser,
  isAutoSaveEnabled = false,
  lastAutoSaved = null,
  isDirty = false,
  clocks = [],
  onClocks,
  look,
  onLook,
  status = null,
  actions = null,
}) {
  const saved = lastAutoSaved;
  return (
    <div className="tw flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 text-card-foreground shadow-sm">
      {onLook ? (
        <button type="button" onClick={onLook} aria-label="Aparência do combate: ícone e plano de fundo" title="Aparência do combate" className="hidden size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary text-primary-foreground outline-none ring-offset-2 ring-offset-card transition-[box-shadow,scale] duration-150 ease-[var(--aq-ease-out)] hover:ring-2 hover:ring-primary/50 focus-visible:ring-2 focus-visible:ring-ring sm:grid">
          <CombatIcon look={look} />
        </button>
      ) : (
        <span className="hidden size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-primary text-primary-foreground sm:grid">
          <CombatIcon look={look} />
        </span>
      )}
      <div className="min-w-0 flex-1 basis-full sm:basis-0">
        {isEditing ? (
          <Input
            autoFocus
            value={encounterName}
            onChange={handleEncounterNameChange}
            onBlur={handleBlur}
            onKeyDown={handleKeyPress}
            maxLength={200}
            className={cn("h-8 max-w-md font-semibold", !encounterName?.trim() && "border-destructive")}
            aria-label="Nome do encontro"
          />
        ) : (
          <button
            type="button"
            onClick={isDifferentUser ? undefined : handleEditClick}
            className="group flex max-w-full items-center gap-1.5 text-left"
            title={isDifferentUser ? undefined : "Renomear encontro"}
          >
            <h1 className="m-0 break-words text-lg font-semibold leading-tight">{encounterName || "Encontro"}</h1>
            {!isDifferentUser && <Pencil className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />}
          </button>
        )}
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {status ? (
            status
          ) : isDirty ? (
            <span className="text-amber-700 dark:text-amber-400">Alterações não salvas</span>
          ) : saved ? (
            <>
              <CloudCheck className="size-3.5" /> Salvo {ago(saved)}
              {isAutoSaveEnabled && " · salvamento automático"}
            </>
          ) : (
            isAutoSaveEnabled && "Salvamento automático ligado"
          )}
        </p>
      </div>

      {/* Relógios, à esquerda da rodada: as fatias de cada um (os completos com um visto); passar o mouse mostra a lista. */}
      {clocks.length > 0 && (
        <Tooltip delayDuration={150}>
          <TooltipTrigger asChild>
            <button type="button" onClick={onClocks} aria-label={`Relógios: ${clocks.map((c) => (c.done ? `${c.name} completo` : c.vague ? c.name : `${c.name} ${c.filled} de ${c.sections}`)).join(", ")}`} className="flex h-10 items-center gap-1.5 rounded-xl border bg-background px-2 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              {clocks.slice(0, 4).map((c, i) => (
                <span key={i} className="relative shrink-0">
                  {c.vague ? <VaguePie pct={c.pct} className={cn("size-7", c.done && "opacity-60")} /> : <ClockPie sections={c.sections} filled={c.filled} className={cn("size-7", c.done && "opacity-60")} label="" />}
                  {c.done && <CircleCheck className="absolute -bottom-0.5 -right-0.5 size-3.5 rounded-full bg-background text-emerald-600 dark:text-emerald-400" aria-hidden="true" />}
                </span>
              ))}
              {clocks.length > 4 && <span className="text-xs font-semibold tabular-nums text-muted-foreground">+{clocks.length - 4}</span>}
            </button>
          </TooltipTrigger>
          <TooltipContent side="bottom" sideOffset={8} className="w-64 rounded-xl border bg-popover p-3 text-left text-popover-foreground shadow-lg [&>span]:hidden">
            <p className="m-0 mb-1.5 text-xs font-semibold text-muted-foreground">Relógios</p>
            <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
              {clocks.map((c, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  {c.vague ? <VaguePie pct={c.pct} className="size-5" /> : <ClockPie sections={c.sections} filled={c.filled} className="size-5" label="" />}
                  <span className="min-w-0 flex-1 truncate">{c.name}</span>
                  {c.auto && <Zap className="size-3 shrink-0 text-amber-500" aria-label="Avanço automático" />}
                  {c.done ? <span className="shrink-0 text-xs font-medium text-emerald-700 dark:text-emerald-400">Completo</span> : c.vague ? null : <span className="shrink-0 text-xs tabular-nums text-muted-foreground">{c.filled}/{c.sections}</span>}
                </li>
              ))}
            </ul>
          </TooltipContent>
        </Tooltip>
      )}

      {/* Rodada: o cenário sem combate não tem. */}
      {calm ? <span className="mr-auto rounded-xl border bg-background px-3 py-2 text-sm font-medium sm:mr-0">Cenário</span> : <div className="mr-auto flex items-center rounded-xl border bg-background sm:mr-0">
        {!isDifferentUser && (
          <Button variant="ghost" size="icon-sm" onClick={handleDecreaseRound} disabled={round <= 1} aria-label="Rodada anterior">
            <ChevronLeft />
          </Button>
        )}
        <div className="min-w-24 px-1 text-center">
          <p className="text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground">Rodada</p>
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.p
              key={round}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              className="text-xl font-bold leading-none tabular-nums"
            >
              {round}
            </motion.p>
          </AnimatePresence>
        </div>
        {!isDifferentUser && (
          <Button variant="ghost" size="icon-sm" onClick={handleIncreaseRound} disabled={isDifferentUser} aria-label="Próxima rodada">
          <ChevronRight />
        </Button>
        )}
      </div>}

      {actions}
      {!isDifferentUser && !isAutoSaveEnabled && (
        <Button data-ripple onClick={handleSaveState} variant={isDirty ? "default" : "outline"} size={isMobile ? "sm" : "default"}>
          {isDirty ? <Save /> : <Check />} {isDirty ? "Salvar" : "Salvo"}
        </Button>
      )}
    </div>
  );
}
