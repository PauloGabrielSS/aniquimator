import React, { useEffect, useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { magiseeds as CATALOG } from "../../../libs/floralistMagiseedData";
import { SeedBadge, SeedCard } from "./floralistParts";

/** Escolher as magissementes conhecidas (Cloromancia ensina uma por nível). */
export default function SpellMagiseedMagiseedsModal({ open, onClose, onSave, magiseed }) {
  const { t } = useTranslate();
  const [current, setCurrent] = useState(magiseed?.magiseeds || []);
  const [show, setShow] = useState(magiseed ? magiseed.showInPlayerSheet !== false : true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent(magiseed?.magiseeds || []);
      setShow(magiseed ? magiseed.showInPlayerSheet !== false : true);
      setQ("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const owned = new Set(current.map((s) => s.name));
  const catalog = CATALOG.filter((s) => s.name !== "magiseed_custom").filter((s) => {
    const qq = q.trim().toLowerCase();
    return !qq || t(s.name).toLowerCase().includes(qq) || t(s.description).toLowerCase().includes(qq);
  });
  const toggle = (s) => setCurrent((c) => (c.some((x) => x.name === s.name) ? c.filter((x) => x.name !== s.name) : [...c, { ...s, customName: "" }]));
  const customs = current.map((s, i) => [s, i]).filter(([s]) => s.name === "magiseed_custom");
  const setCustom = (i, patch) => setCurrent((c) => c.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = () => onSave(magiseed.index, { ...magiseed, magiseeds: current, showInPlayerSheet: show });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Magissementes</DialogTitle>
          <DialogDescription>Sempre que adquirir Cloromancia, você conhece um tipo diferente de magissemente (Natural Fantasy, p. 139).</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm font-semibold">Conhecidas: {current.length}</span>
          <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>
        </div>

        {customs.map(([s, i]) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
            <div className="flex items-center gap-2">
              <SeedBadge name="magiseed_custom" size="sm" />
              <input value={s.customName || ""} onChange={(e) => setCustom(i, { customName: e.target.value })} placeholder="Nome da magissemente" className="h-8 flex-1 rounded-md border bg-background px-2 text-sm" />
              <button type="button" onClick={() => setCurrent((c) => c.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted-foreground hover:text-red-500" aria-label="Remover"><Trash2 className="size-4" /></button>
            </div>
            <input value={s.description || ""} onChange={(e) => setCustom(i, { description: e.target.value })} placeholder="Descrição" className="h-8 rounded-md border bg-background px-2 text-sm" />
            <div className="grid gap-1.5 sm:grid-cols-2">
              {[0, 1, 2, 3].map((k) => (
                <label key={k} className="flex items-start gap-2 text-xs">
                  <span className="mt-1.5 rounded bg-emerald-500/15 px-1.5 font-bold text-emerald-700 dark:text-emerald-300">T{k}</span>
                  <textarea value={s.effects?.[k] || ""} onChange={(e) => setCustom(i, { effects: { ...(s.effects || {}), [k]: e.target.value } })} rows={2} placeholder="Efeito (vazio = nenhum)" className="flex-1 rounded-md border bg-background px-2 py-1 font-[inherit] text-sm" />
                </label>
              ))}
            </div>
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-9 rounded-md border bg-background pl-8 pr-2 text-sm" />
          </div>
          <Button size="sm" variant="outline" onClick={() => setCurrent((c) => [...c, { name: "magiseed_custom", customName: "", description: "", rangeStart: 0, rangeEnd: 3, effects: { 0: "", 1: "", 2: "", 3: "" } }])}>
            <Plus className="size-4" /> Magissemente própria
          </Button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-2">
          {catalog.map((s) => {
            const has = owned.has(s.name);
            return (
              <SeedCard
                key={s.name}
                seed={s}
                active={has}
                action={
                  <Button size="sm" variant={has ? "secondary" : "outline"} onClick={() => toggle(s)} className={cn("shrink-0", has && "text-emerald-700 dark:text-emerald-300")}>
                    {has ? <><Check className="size-3.5" /> Conhecida</> : <><Plus className="size-3.5" /> Aprender</>}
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
