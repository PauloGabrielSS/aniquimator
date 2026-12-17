import React, { useEffect, useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { DANCE_KEYS, DanceBadge, DanceCard, durationKey } from "./danceParts";

/** Escolher as danças aprendidas (do livro ou personalizadas). */
export default function SpellDancerDancesModal({ open, onClose, onSave, dance }) {
  const { t } = useTranslate();
  const [current, setCurrent] = useState(dance?.dances || []);
  const [show, setShow] = useState(dance ? dance.showInPlayerSheet !== false : true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent(dance?.dances || []);
      setShow(dance ? dance.showInPlayerSheet !== false : true);
      setQ("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const owned = new Set(current.map((d) => d.name));
  const catalog = DANCE_KEYS.map(([name, dur]) => ({ name, effect: `${name}_desc`, duration: durationKey(dur) })).filter((d) => {
    const s = q.trim().toLowerCase();
    return !s || t(d.name).toLowerCase().includes(s) || t(d.effect).toLowerCase().includes(s);
  });
  const toggle = (d) => setCurrent((c) => (c.some((x) => x.name === d.name) ? c.filter((x) => x.name !== d.name) : [...c, { ...d, customName: "" }]));
  const save = () => onSave(dance.index, { ...dance, dances: current, showInPlayerSheet: show });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Danças</DialogTitle>
          <DialogDescription>Cada vez que adquirir o poder Dança, aprenda uma dança (Atlas: Alta Fantasia, p. 140).</DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm font-semibold">Aprendidas: {current.length}</span>
          <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>
        </div>

        {current.filter((d) => d.name === "dance_custom_name").map((d) => {
          const i = current.indexOf(d);
          const set = (k, v) => setCurrent((c) => c.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
          return (
            <div key={i} className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
              <div className="flex items-center gap-2">
                <DanceBadge name="dance_custom_name" size="sm" />
                <input value={d.customName || ""} onChange={(e) => set("customName", e.target.value)} placeholder="Nome da dança" className="h-8 flex-1 rounded-md border bg-background px-2 text-sm" />
                <select value={/next/.test(d.duration) ? "dance_duration_next_turn" : "dance_duration_instant"} onChange={(e) => set("duration", e.target.value)} className="h-8 rounded-md border bg-background px-2 text-sm">
                  <option value="dance_duration_instant">{t("dance_duration_instant")}</option>
                  <option value="dance_duration_next_turn">{t("dance_duration_next_turn")}</option>
                </select>
                <button type="button" onClick={() => setCurrent((c) => c.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted-foreground hover:text-red-500" aria-label="Remover"><Trash2 className="size-4" /></button>
              </div>
              <textarea value={d.effect || ""} onChange={(e) => set("effect", e.target.value)} rows={2} placeholder="Efeito" className="rounded-md border bg-background px-2 py-1.5 font-[inherit] text-sm" />
            </div>
          );
        })}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar dança" className="h-9 rounded-md border bg-background pl-8 pr-2 text-sm" />
          </div>
          <Button size="sm" variant="outline" onClick={() => setCurrent((c) => [...c, { name: "dance_custom_name", effect: "", duration: "dance_duration_instant", customName: "" }])}>
            <Plus className="size-4" /> Dança personalizada
          </Button>
        </div>

        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-2">
          {catalog.map((d) => {
            const has = owned.has(d.name);
            return (
              <DanceCard
                key={d.name}
                dan={d}
                active={has}
                action={
                  <Button size="sm" variant={has ? "secondary" : "outline"} onClick={() => toggle(d)} className={cn(has && "text-fuchsia-600 dark:text-fuchsia-300")}>
                    {has ? <><Check className="size-3.5" /> Aprendida</> : <><Plus className="size-3.5" /> Aprender</>}
                  </Button>
                }
              />
            );
          })}
        </div>

        <div className="sticky -bottom-6 -mx-6 -mb-6 mt-2 flex justify-end gap-2 border-t bg-background/95 px-6 py-3 backdrop-blur">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={save}>Salvar danças</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
