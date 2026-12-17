import React, { useEffect, useState } from "react";
import { Reorder, useDragControls } from "motion/react";
import { ArrowDown, ArrowUp, Copy, GripVertical, NotebookPen, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";

const COLORS = {
  default: ["Sem cor", "bg-muted-foreground/40", "bg-background/60"],
  red: ["Vermelho", "bg-rose-500", "border-rose-500/40 bg-rose-500/10"],
  yellow: ["Amarelo", "bg-amber-500", "border-amber-500/40 bg-amber-500/10"],
  green: ["Verde", "bg-emerald-500", "border-emerald-500/40 bg-emerald-500/10"],
  blue: ["Azul", "bg-sky-500", "border-sky-500/40 bg-sky-500/10"],
  purple: ["Roxo", "bg-violet-500", "border-violet-500/40 bg-violet-500/10"],
};
const withIds = (notes) => (notes || []).map((n, i) => ({ ...n, id: n.id || `note-${i}-${Date.now()}` }));

function Note({ note, index, total, drag, maxLength, onChange, onRemove, onMove, readOnly }) {
  const controls = useDragControls();
  const left = maxLength ? maxLength - (note.body || "").length : null;
  const icon = "grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30";
  const copy = () => navigator.clipboard?.writeText([note.title, note.body].filter(Boolean).join("\n\n")).then(() => toast.success("Copiado"), () => toast.error("Não foi possível copiar"));
  return (
    <Reorder.Item value={note} dragListener={false} dragControls={controls} className={cn("list-none space-y-2 rounded-xl border p-3", (COLORS[note.color] || COLORS.default)[2])}>
      <div className="flex items-center gap-1">
        {!readOnly && drag && total > 1 && (
          <button type="button" className={cn(icon, "-ml-1 cursor-grab touch-none active:cursor-grabbing")} aria-label="Arrastar anotação" onPointerDown={(e) => controls.start(e)}><GripVertical className="size-4" /></button>
        )}
        <Input value={note.title || ""} readOnly={readOnly} maxLength={100} onChange={(e) => onChange({ title: e.target.value })} placeholder="Título" aria-label="Título da anotação" className="font-semibold" />
        {!readOnly && !drag && (
          <>
            <button type="button" className={icon} disabled={index === 0} aria-label="Subir" onClick={() => onMove(-1)}><ArrowUp className="size-4" /></button>
            <button type="button" className={icon} disabled={index === total - 1} aria-label="Descer" onClick={() => onMove(1)}><ArrowDown className="size-4" /></button>
          </>
        )}
        <button type="button" className={icon} aria-label="Copiar anotação" onClick={copy}><Copy className="size-4" /></button>
        {!readOnly && <button type="button" className={cn(icon, "hover:text-destructive")} aria-label="Excluir anotação" onClick={onRemove}><Trash2 className="size-4" /></button>}
      </div>
      <Textarea value={note.body || ""} readOnly={readOnly} rows={4} maxLength={maxLength || undefined} onChange={(e) => onChange({ body: e.target.value })} placeholder="Táticas, terreno, falas, o que não esquecer…" aria-label="Texto da anotação" />
      {!readOnly && (
        <div className="flex items-center justify-between gap-2">
          <div role="radiogroup" aria-label="Cor" className="flex gap-1">
            {Object.entries(COLORS).map(([k, [name, dot]]) => (
              <button key={k} type="button" role="radio" aria-checked={(note.color || "default") === k} aria-label={name} title={name} onClick={() => onChange({ color: k })} className={cn("grid size-7 place-items-center rounded-full", (note.color || "default") === k && "ring-2 ring-primary")}>
                <span className={cn("size-4 rounded-full", dot)} />
              </button>
            ))}
          </div>
          {left !== null && <span className={cn("text-xs tabular-nums", left < 20 ? "text-destructive" : "text-muted-foreground")}>{left} restantes</span>}
        </div>
      )}
    </Reorder.Item>
  );
}

/** Anotações do encontro. Cada mudança é salva sozinha, como o resto do combate. */
export default function GeneralNotesDialog({ open, onClose, onSave, notes: initial = [], useDragAndDrop = true, maxNotesCount = null, maxNoteLength = null, readOnly }) {
  const [notes, setNotes] = useState(() => withIds(initial));
  useEffect(() => {
    if (open) setNotes(withIds(initial));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const commit = (next) => {
    setNotes(next);
    onSave(next);
  };
  const full = maxNotesCount !== null && notes.length >= maxNotesCount;
  const add = () => commit([...notes, { id: `note-${Date.now()}`, title: "", body: "", color: "default", createdAt: new Date().toISOString() }]);
  const move = (i, step) => {
    const next = [...notes];
    [next[i], next[i + step]] = [next[i + step], next[i]];
    commit(next);
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Anotações do encontro</DialogTitle>
          <DialogDescription>Só você vê. Salvam sozinhas.</DialogDescription>
        </DialogHeader>
        {notes.length > 0 ? (
          <Reorder.Group axis="y" values={notes} onReorder={commit} className="m-0 space-y-2.5 p-0">
            {notes.map((n, i) => (
              <Note key={n.id} note={n} index={i} total={notes.length} drag={useDragAndDrop} maxLength={maxNoteLength} readOnly={readOnly} onChange={(patch) => commit(notes.map((x) => (x.id === n.id ? { ...x, ...patch } : x)))} onRemove={() => commit(notes.filter((x) => x.id !== n.id))} onMove={(step) => move(i, step)} />
            ))}
          </Reorder.Group>
        ) : (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-10 text-center">
            <NotebookPen className="size-8 text-muted-foreground/60" />
            <p className="m-0 text-sm text-muted-foreground">Guarde aqui táticas, terreno e o que não pode esquecer na cena.</p>
          </div>
        )}
        {!readOnly && <Button variant="outline" disabled={full} onClick={add}><Plus /> {full ? `Limite de ${maxNotesCount} anotações` : "Nova anotação"}</Button>}
      </DialogContent>
    </Dialog>
  );
}
