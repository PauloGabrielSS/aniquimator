import React, { useEffect, useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { THERIOFORMS, FormBadge, FormCard } from "./mutantParts";

/** Escolher as terioformas aprendidas (Teriomorfose ensina uma por nível). */
export default function SpellMutantTherioformsModal({ open, onClose, onSave, mutant }) {
  const { t } = useTranslate();
  const [current, setCurrent] = useState(mutant?.therioforms || []);
  const [show, setShow] = useState(mutant ? mutant.showInPlayerSheet !== false : true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent(mutant?.therioforms || []);
      setShow(mutant ? mutant.showInPlayerSheet !== false : true);
      setQ("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const owned = new Set(current.map((f) => f.name));
  const catalog = THERIOFORMS.filter((f) => {
    const s = q.trim().toLowerCase();
    return !s || t(f.name).toLowerCase().includes(s) || t(f.description).toLowerCase().includes(s) || t(f.genoclepsis).toLowerCase().includes(s);
  });
  const toggle = (f) => setCurrent((c) => (c.some((x) => x.name === f.name) ? c.filter((x) => x.name !== f.name) : [...c, { ...f, customName: "" }]));
  const setCustom = (i, patch) => setCurrent((c) => c.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = () => onSave(mutant.index, { ...mutant, therioforms: current, showInPlayerSheet: show });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Terioformas</DialogTitle>
          <DialogDescription>Sempre que adquirir Teriomorfose, você aprende uma terioforma (Atlas: Techno Fantasy, p. 155–156).</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm font-semibold">Aprendidas: {current.length}</span>
          <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>
        </div>

        {current.map((f, i) => [f, i]).filter(([f]) => f.name === "mutant_therioform_custom_name").map(([f, i]) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
            <div className="flex items-center gap-2">
              <FormBadge name={f.name} size="sm" />
              <input value={f.customName || ""} onChange={(e) => setCustom(i, { customName: e.target.value })} placeholder="Nome da terioforma" className="h-8 flex-1 rounded-md border bg-background px-2 text-sm" />
              <button type="button" onClick={() => setCurrent((c) => c.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted-foreground hover:text-red-500" aria-label="Remover"><Trash2 className="size-4" /></button>
            </div>
            <input value={f.genoclepsis || ""} onChange={(e) => setCustom(i, { genoclepsis: e.target.value })} placeholder="Sugestões de Genoclepse" className="h-8 rounded-md border bg-background px-2 text-sm" />
            <textarea value={f.description || ""} onChange={(e) => setCustom(i, { description: e.target.value })} rows={2} placeholder="Efeito" className="rounded-md border bg-background px-2 py-1.5 font-[inherit] text-sm" />
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-9 rounded-md border bg-background pl-8 pr-2 text-sm" />
          </div>
          <Button size="sm" variant="outline" onClick={() => setCurrent((c) => [...c, { name: "mutant_therioform_custom_name", customName: "", genoclepsis: "", description: "" }])}>
            <Plus className="size-4" /> Terioforma própria
          </Button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-2">
          {catalog.map((f) => {
            const has = owned.has(f.name);
            return (
              <FormCard
                key={f.name}
                form={f}
                active={has}
                action={
                  <Button size="sm" variant={has ? "secondary" : "outline"} onClick={() => toggle(f)} className={cn("shrink-0", has && "text-lime-700 dark:text-lime-300")}>
                    {has ? <><Check className="size-3.5" /> Aprendida</> : <><Plus className="size-3.5" /> Aprender</>}
                  </Button>
                }
              />
            );
          })}
        </div>

        <div className="sticky -bottom-6 -mx-6 -mb-6 mt-2 flex justify-end gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
