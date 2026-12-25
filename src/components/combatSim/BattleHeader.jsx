import React from "react";
import { motion, AnimatePresence } from "motion/react";
import { Check, ChevronLeft, ChevronRight, CloudCheck, Pencil, Save, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LiquidButton } from "@/components/ui/liquid-button";
import { cn } from "@/lib/utils";

const ago = (date) => {
  if (!date) return null;
  const s = Math.max(0, Math.floor((Date.now() - new Date(date).getTime()) / 1000));
  if (s < 10) return "agora";
  if (s < 60) return `há ${s} s`;
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  return `há ${Math.floor(s / 3600)} h`;
};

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
  handleIncreaseRound,
  handleDecreaseRound,
  isMobile,
  isDifferentUser,
  isAutoSaveEnabled = false,
  lastAutoSaved = null,
  isDirty = false,
  actions = null,
}) {
  const saved = lastAutoSaved;
  return (
    <div className="tw flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-3 py-2.5 text-card-foreground shadow-sm">
      <span className="hidden size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground sm:grid">
        <Swords className="size-4" />
      </span>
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
          {isDirty ? (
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

      {/* Rodada */}
      <div className="mr-auto flex items-center rounded-xl border bg-background sm:mr-0">
        <Button variant="ghost" size="icon-sm" onClick={handleDecreaseRound} disabled={round <= 1 || isDifferentUser} aria-label="Rodada anterior">
          <ChevronLeft />
        </Button>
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
        <Button variant="ghost" size="icon-sm" onClick={handleIncreaseRound} disabled={isDifferentUser} aria-label="Próxima rodada">
          <ChevronRight />
        </Button>
      </div>

      {actions}
      {!isDifferentUser && !isAutoSaveEnabled && (
        <LiquidButton onClick={handleSaveState} variant={isDirty ? "default" : "outline"} size={isMobile ? "sm" : "default"}>
          {isDirty ? <Save /> : <Check />} {isDirty ? "Salvar" : "Salvo"}
        </LiquidButton>
      )}
    </div>
  );
}
