import React, { useState } from "react";
import { Clock, MessageSquareText, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { ProgressClock } from "../player/informations/EditPlayerNotes";

const MAX = 9;

/** Criar, preencher, zerar e anotar relógios (na janela ou na lateral do combate). `narrow`: uma coluna. */
export function ClocksBody({ clocks, onSave, onUpdate, onRemove, onReset, onLog, narrow }) {
  const [name, setName] = useState("");
  const [n, setN] = useState(6);
  const full = clocks.length >= MAX;
  const add = (e) => {
    e.preventDefault();
    if (!name.trim() || full) return;
    onSave({ name: name.trim(), sections: n, state: Array(n).fill(false) });
    setName("");
  };
  return (
      <>
        <form onSubmit={add} className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3">
          <div className="flex flex-wrap gap-2">
            <Input value={name} maxLength={30} disabled={full} onChange={(e) => setName(e.target.value)} aria-label="Nome do relógio" placeholder={full ? `Limite de ${MAX} relógios` : "Ex.: reforços chegando"} className="min-w-40 flex-1" />
            <Button type="submit" disabled={!name.trim() || full}><Plus /> Criar</Button>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="text-xs text-muted-foreground">Seções</span>
            {[4, 6, 8, 10, 12].map((x) => (
              <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(x)} className={cn("size-8 rounded-lg border text-sm font-semibold tabular-nums", n === x ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>{x}</button>
            ))}
            <Stepper className="w-28" value={n} min={2} max={30} label="Seções do relógio" onChange={setN} />
          </div>
        </form>
        {clocks.length ? (
          <ul className={cn("m-0 grid grid-cols-1 gap-2", !narrow && "sm:grid-cols-2")}>
            {clocks.map((c, i) => (
              <li key={i} className="flex flex-col gap-1">
                <ProgressClock clock={c} editable onChange={(state) => onUpdate(i, state)} onReset={() => onReset(i)} onRemove={() => onRemove(i)} />
                {onLog && <Button size="sm" variant="ghost" className="self-end text-muted-foreground" onClick={() => onLog(i)}><MessageSquareText /> Anotar no registro</Button>}
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-8 text-center">
            <Clock className="size-8 text-muted-foreground/60" />
            <p className="m-0 text-sm text-muted-foreground">Nenhum relógio. Use para perigos, fugas, rituais e objetivos da cena.</p>
          </div>
        )}
      </>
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
