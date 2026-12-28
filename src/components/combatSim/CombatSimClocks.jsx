import React, { useState } from "react";
import { Clock, GripVertical, MessageSquareText, Pencil, Plus, X, Zap, Eye, EyeOff, ScanEye } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { clockAuto, isAutoClock } from "../../libs/combat";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { ProgressClock } from "../player/informations/EditPlayerNotes";

export const MAX = 9;
export const newId = () => `clk${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;

/**
 * Criar, preencher, zerar e anotar relógios (na janela ou na lateral do combate). `narrow`: uma coluna.
 * Como nas anotações: "Novo relógio" embaixo cria um já aberto para dar nome e seções.
 * A alça à esquerda muda a ordem (arrastando, ou com as setas ↑ ↓ do teclado).
 */
export function ClocksBody({ clocks, onSave, onUpdate, onRemove, onReset, onLog, onAuto, onEdit, onDiscard, onMove, onPublic, hidden = [], narrow }) {
  const [editing, setEditing] = useState(null); // { i, isNew, before }
  const full = clocks.length >= MAX;
  const add = () => {
    if (full) return;
    onSave({ id: newId(), name: `Relógio ${clocks.length + 1}`, sections: 6, state: Array(6).fill(false) });
    if (onEdit) setEditing({ i: clocks.length, isNew: true });
  };
  const cancel = () => {
    const { i, isNew, before } = editing;
    if (isNew) onDiscard?.(i);
    else onEdit(i, { name: before.name, sections: before.sections, state: before.state, onFull: before.onFull || [] });
    setEditing(null);
  };
  // Chave estável para arrastar: o id (relógios antigos sem id usam o nome, e ganham um id ao editar).
  const seen = {};
  const keyed = clocks.map((c, i) => ({ c, i, key: c.id || `${c.name}#${(seen[c.name] = (seen[c.name] || 0) + 1)}` }));
  const move = (from, to) => {
    if (!onMove || to < 0 || to >= clocks.length) return;
    const next = [...clocks];
    next.splice(to, 0, next.splice(from, 1)[0]);
    onMove(next);
  };
  return (
    <>
      {clocks.length ? (
        <Reorder.Group axis="y" values={keyed.map((x) => x.key)} onReorder={(keys) => onMove?.(keys.map((k) => keyed.find((x) => x.key === k).c))} className={cn("m-0 grid grid-cols-1 gap-2 p-0", !narrow && "sm:grid-cols-2")}>
          {keyed.map(({ c, i, key }) => (
            <ClockItem
              key={key}
              value={key}
              clock={c}
              canMove={!!onMove && clocks.length > 1 && !editing}
              onKeyMove={(step) => move(i, i + step)}
            >
              {(handle) =>
                editing?.i === i && onEdit ? (
                  <ClockForm clock={c} onChange={(patch) => onEdit(i, patch)} onDone={() => setEditing(null)} onCancel={cancel} isNew={editing.isNew} hidden={hidden} />
                ) : (
                  <ProgressClock
                    clock={c}
                    editable
                    lead={handle}
                    onChange={(state) => onUpdate(i, state)}
                    onReset={() => onReset(i)}
                    onRemove={() => onRemove(i)}
                    actions={
                      <>
                        {onAuto && <AutoAdvance clock={c} onChange={(auto) => onAuto(i, auto)} />}
                        {onPublic && (
                          <Button size="icon-sm" variant="ghost" className={cn("size-7", c.public ? "text-primary" : "text-muted-foreground")} aria-pressed={!!c.public} aria-label={c.public ? `${c.name}: visível para os jogadores${c.public === "vague" ? ", sem as seções" : ""}. Esconder` : `Mostrar ${c.name} aos jogadores`} title={c.public === "vague" ? "Visível sem as seções (tocar esconde)" : c.public ? "Visível para os jogadores (tocar esconde)" : "Mostrar aos jogadores"} onClick={() => onPublic(i)}>
                            {c.public === "vague" ? <ScanEye /> : c.public ? <Eye /> : <EyeOff />}
                          </Button>
                        )}
                        {onLog && <Button size="icon-sm" variant="ghost" className="size-7 text-muted-foreground" aria-label="Anotar no histórico" title="Anotar o estado no histórico" onClick={() => onLog(i)}><MessageSquareText /></Button>}
                        {onEdit && <Button size="icon-sm" variant="ghost" className="size-7 text-muted-foreground" aria-label={`Editar ${c.name}`} title="Nome e seções" onClick={() => { if (!c.id) onEdit(i, { id: newId() }); setEditing({ i, isNew: false, before: c }); }}><Pencil /></Button>}
                      </>
                    }
                  />
                )
              }
            </ClockItem>
          ))}
        </Reorder.Group>
      ) : (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
          <Clock className="size-8 text-muted-foreground/60" />
          <p className="m-0 text-sm text-muted-foreground">Use para perigos, fugas, rituais e objetivos da cena.</p>
        </div>
      )}
      <Button variant="outline" disabled={full || !!editing} onClick={add}><Plus /> {full ? `Limite de ${MAX} relógios` : "Novo relógio"}</Button>
    </>
  );
}

/** Um relógio da lista, arrastável pela alça. */
function ClockItem({ value, canMove, onKeyMove, children }) {
  const controls = useDragControls();
  const handle = canMove ? (
    <button
      type="button"
      aria-label="Mover o relógio (arraste ou use as setas)"
      title="Arraste para mudar a ordem"
      onPointerDown={(e) => controls.start(e)}
      onKeyDown={(e) => {
        if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          onKeyMove(e.key === "ArrowUp" ? -1 : 1);
        }
      }}
      className="-ml-1 grid h-10 w-5 shrink-0 cursor-grab touch-none place-items-center rounded text-muted-foreground/60 outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
    >
      <GripVertical className="size-4" />
    </button>
  ) : null;
  return (
    <Reorder.Item value={value} dragListener={false} dragControls={controls} className="list-none">
      {children(handle)}
    </Reorder.Item>
  );
}

/** Nome e seções de um relógio, no lugar dele na lista, com a prévia ao lado. X cancela (um novo some). */
function ClockForm({ clock, onChange, onDone, onCancel, isNew, hidden = [] }) {
  const n = clock.sections;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onDone();
      }}
      className="relative flex flex-col gap-2.5 rounded-xl border border-primary/40 bg-muted/30 p-3"
    >
      <button type="button" onClick={onCancel} aria-label={isNew ? "Cancelar o novo relógio" : "Cancelar a edição"} title={isNew ? "Cancelar (o relógio não é criado)" : "Cancelar (volta como estava)"} className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
        <X className="size-4" />
      </button>
      <div className="flex items-center gap-3 pr-7">
        <ClockPie sections={n} filled={(clock.state || []).filter(Boolean).length} />
        <Input autoFocus value={clock.name} maxLength={30} onChange={(e) => onChange({ name: e.target.value })} onFocus={(e) => e.target.select()} aria-label="Nome do relógio" placeholder="Ex.: reforços chegando" className="min-w-0 flex-1" />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Seções</span>
        {[4, 6, 8, 10, 12].map((x) => (
          <button key={x} type="button" aria-pressed={n === x} onClick={() => onChange({ sections: x })} className={cn("size-8 rounded-lg border text-sm font-semibold tabular-nums", n === x ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>{x}</button>
        ))}
        <Stepper className="w-28" value={n} min={2} max={30} label="Seções do relógio" onChange={(x) => onChange({ sections: x })} />
      </div>
      {/* Gatilho: ao encher, oferece revelar estes reforços escondidos. */}
      {hidden.length > 0 && (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1 text-xs text-muted-foreground">Ao encher, revelar</legend>
          <div className="flex flex-wrap gap-1.5">
            {hidden.map((h) => {
              const on = (clock.onFull || []).includes(h.id);
              return (
                <button key={h.id} type="button" aria-pressed={on} onClick={() => onChange({ onFull: on ? (clock.onFull || []).filter((x) => x !== h.id) : [...(clock.onFull || []), h.id] })} className={cn("max-w-[11rem] truncate rounded-lg border px-2 py-1 text-xs font-medium", on ? "border-primary bg-primary/10 text-primary" : "bg-background hover:border-primary/50")}>
                  {h.name}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}
      <Button type="submit" size="sm" className="self-end" disabled={!clock.name.trim()}>{isNew ? "Criar" : "Pronto"}</Button>
    </form>
  );
}

/** Prévia do relógio: as fatias como vão ficar. */
/** `onSlice(i)`: tocar numa fatia. */
export function ClockPie({ sections, filled, className, label, onSlice }) {
  const R = 40;
  const slice = (i) => {
    const a0 = (i / sections) * 2 * Math.PI - Math.PI / 2;
    const a1 = ((i + 1) / sections) * 2 * Math.PI - Math.PI / 2;
    const p = (a) => `${50 + R * Math.cos(a)} ${50 + R * Math.sin(a)}`;
    return `M50 50 L${p(a0)} A${R} ${R} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${p(a1)} Z`;
  };
  return (
    <svg viewBox="0 0 100 100" className={cn("size-12 shrink-0", className)} aria-label={label ?? `Prévia: ${sections} seções`} role="img">
      {Array.from({ length: sections }, (_, i) => (
        <path key={i} d={slice(i)} onClick={onSlice && (() => onSlice(i))} className={cn("stroke-background transition-colors duration-200", i < filled ? "fill-primary" : "fill-muted", onSlice && "cursor-pointer", onSlice && i >= filled && "hover:fill-primary/30")} strokeWidth="2.5" />
      ))}
      <circle cx="50" cy="50" r={R} fill="none" className="stroke-border" strokeWidth="2" />
    </svg>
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
        <Button size={on ? "sm" : "icon-sm"} variant={on ? "secondary" : "ghost"} className={cn(on ? "h-7 px-2 text-xs" : "size-7 text-muted-foreground")} aria-label="Avanço automático" title="Avanço automático">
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
