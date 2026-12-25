import React, { useState } from "react";
import { Clock, MessageSquareText, Pencil, Plus, Zap } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { clockAuto, isAutoClock } from "../../libs/combat";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { ProgressClock } from "../player/informations/EditPlayerNotes";

const MAX = 9;

/**
 * Criar, preencher, zerar e anotar relógios (na janela ou na lateral do combate). `narrow`: uma coluna.
 * Como nas anotações: "Novo relógio" embaixo cria um já aberto para dar nome e seções.
 */
export function ClocksBody({ clocks, onSave, onUpdate, onRemove, onReset, onLog, onAuto, onEdit, narrow }) {
  const [editing, setEditing] = useState(null);
  const full = clocks.length >= MAX;
  const add = () => {
    if (full) return;
    onSave({ name: `Relógio ${clocks.length + 1}`, sections: 6, state: Array(6).fill(false) });
    if (onEdit) setEditing(clocks.length);
  };
  return (
    <>
      {clocks.length ? (
        <ul className={cn("m-0 grid grid-cols-1 gap-2.5 p-0", !narrow && "sm:grid-cols-2")}>
          {clocks.map((c, i) => (
            <li key={i} className="flex list-none flex-col gap-1">
              {editing === i && onEdit ? (
                <ClockForm clock={c} onChange={(patch) => onEdit(i, patch)} onDone={() => setEditing(null)} />
              ) : (
                <ProgressClock clock={c} editable onChange={(state) => onUpdate(i, state)} onReset={() => onReset(i)} onRemove={() => onRemove(i)} />
              )}
              <div className="-mt-0.5 flex items-center justify-end gap-0.5">
                {onAuto && <AutoAdvance clock={c} onChange={(auto) => onAuto(i, auto)} />}
                {onLog && <Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label="Anotar no histórico" title="Anotar o estado no histórico" onClick={() => onLog(i)}><MessageSquareText /></Button>}
                {onEdit && editing !== i && <Button size="icon-sm" variant="ghost" className="text-muted-foreground" aria-label={`Editar ${c.name}`} title="Nome e seções" onClick={() => setEditing(i)}><Pencil /></Button>}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
          <Clock className="size-8 text-muted-foreground/60" />
          <p className="m-0 text-sm text-muted-foreground">Use para perigos, fugas, rituais e objetivos da cena.</p>
        </div>
      )}
      <Button variant="outline" disabled={full} onClick={add}><Plus /> {full ? `Limite de ${MAX} relógios` : "Novo relógio"}</Button>
    </>
  );
}

/** Nome e seções de um relógio, no lugar dele na lista. */
function ClockForm({ clock, onChange, onDone }) {
  const n = clock.sections;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
      className="flex flex-col gap-2.5 rounded-xl border border-primary/40 bg-muted/30 p-3"
    >
      <Input autoFocus value={clock.name} maxLength={30} onChange={(e) => onChange({ name: e.target.value })} onFocus={(e) => e.target.select()} aria-label="Nome do relógio" placeholder="Ex.: reforços chegando" />
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Seções</span>
        {[4, 6, 8, 10, 12].map((x) => (
          <button key={x} type="button" aria-pressed={n === x} onClick={() => onChange({ sections: x })} className={cn("size-8 rounded-lg border text-sm font-semibold tabular-nums", n === x ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>{x}</button>
        ))}
        <Stepper className="w-28" value={n} min={2} max={30} label="Seções do relógio" onChange={(x) => onChange({ sections: x })} />
      </div>
      <Button type="submit" size="sm" className="self-end" disabled={!clock.name.trim()}>Pronto</Button>
    </form>
  );
}

/**
 * Avanço automático (Livro Básico, p. 53): pelos testes de Objetivo dos jogadores, contra
 * uma dificuldade, e/ou algumas seções a cada nova rodada.
 */
function AutoAdvance({ clock, onChange }) {
  const a = clockAuto(clock);
  const on = isAutoClock(clock);
  const seg = (value, list, set, label) => (
    <span role="radiogroup" aria-label={label} className="inline-flex rounded-lg bg-muted p-0.5">
      {list.map(([v, t]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => set(v)} className={cn("min-h-7 min-w-8 rounded-md px-1.5 text-xs font-semibold tabular-nums", value === v ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground")}>{t}</button>
      ))}
    </span>
  );
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button size={on ? "sm" : "icon-sm"} variant={on ? "secondary" : "ghost"} className={cn(on ? "h-8 px-2 text-xs" : "text-muted-foreground")} aria-label="Avanço automático" title="Avanço automático">
          <Zap /> {on && [a.checks && `ND ${a.dl}`, a.round && `+${a.round}/rod.`].filter(Boolean).join(" · ")}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="tw flex w-72 flex-col gap-3 p-3 text-sm">
        <p className="m-0 text-xs text-muted-foreground">Livro Básico, p. 53: um teste bem-sucedido enche 1 seção, mais 1 se passar da dificuldade por 3 ou mais, ou mais 2 se passar por 6 ou mais.</p>
        <label className="flex items-start gap-2">
          <input type="checkbox" checked={a.checks} onChange={(e) => onChange({ checks: e.target.checked })} className="mt-0.5 size-4 accent-[var(--primary)]" />
          <span>
            <b className="block text-sm">Pelos testes de Objetivo</b>
            <span className="text-xs text-muted-foreground">O pedido de um jogador para este relógio se resolve sozinho. A oportunidade de um crítico continua com você.</span>
          </span>
        </label>
        {a.checks && <span className="flex items-center gap-2 pl-6 text-xs">ND {seg(a.dl, [7, 10, 13, 16].map((x) => [x, String(x)]), (dl) => onChange({ dl }), "Dificuldade do teste")}</span>}
        <div className="flex flex-col gap-1.5">
          <b className="text-sm">A cada nova rodada</b>
          <span className="text-xs text-muted-foreground">Para o que avança com o tempo: reforços chegando, a ponte cedendo, o ritual.</span>
          {seg(a.round, [[0, "Não"], [1, "+1"], [2, "+2"], [3, "+3"]], (round) => onChange({ round }), "Seções por rodada")}
        </div>
      </PopoverContent>
    </Popover>
  );
}

/** Relógios do combate numa janela. */
export default function CombatSimClocks({ open, onClose, ...props }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Relógios</DialogTitle>
          <DialogDescription>Toque numa fatia para preencher até ela.</DialogDescription>
        </DialogHeader>
        <ClocksBody {...props} />
      </DialogContent>
    </Dialog>
  );
}
