import React, { useEffect, useState } from "react";
import { Check, Plus, Search, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { GIFTS, GiftBadge, GiftCard } from "./esperParts";

/** Escolher os dons (Dons Psíquicos dá um por nível). */
export default function SpellGiftGiftsModal({ open, onClose, onSave, gift }) {
  const { t } = useTranslate();
  const [current, setCurrent] = useState(gift?.gifts || []);
  const [show, setShow] = useState(gift ? gift.showInPlayerSheet !== false : true);
  const [q, setQ] = useState("");

  useEffect(() => {
    if (open) {
      setCurrent(gift?.gifts || []);
      setShow(gift ? gift.showInPlayerSheet !== false : true);
      setQ("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const owned = new Set(current.map((g) => g.name));
  const catalog = GIFTS.filter((g) => {
    const s = q.trim().toLowerCase();
    return !s || t(g.name).toLowerCase().includes(s) || t(g.effect).toLowerCase().includes(s);
  });
  const toggle = (g) => setCurrent((c) => (c.some((x) => x.name === g.name) ? c.filter((x) => x.name !== g.name) : [...c, { name: g.name, event: g.event, effect: g.effect, customName: "" }]));
  const setCustom = (i, patch) => setCurrent((c) => c.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const save = () => onSave(gift.index, { ...gift, gifts: current, showInPlayerSheet: show });

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Dons Psíquicos</DialogTitle>
          <DialogDescription>Sempre que adquirir Dons Psíquicos, você recebe um dom (Atlas: Techno Fantasy, p. 151).</DialogDescription>
        </DialogHeader>
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm font-semibold">Dons: {current.length}</span>
          <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>
        </div>
        {current.map((g, i) => [g, i]).filter(([g]) => g.name === "esper_gift_custom_name").map(([g, i]) => (
          <div key={i} className="flex flex-col gap-2 rounded-xl border border-dashed p-3">
            <div className="flex items-center gap-2">
              <GiftBadge name={g.name} size="sm" />
              <input value={g.customName || ""} onChange={(e) => setCustom(i, { customName: e.target.value })} placeholder="Nome do dom" className="h-8 flex-1 rounded-md border bg-background px-2 text-sm" />
              <button type="button" onClick={() => setCurrent((c) => c.filter((_, j) => j !== i))} className="rounded p-1.5 text-muted-foreground hover:text-red-500" aria-label="Remover"><Trash2 className="size-4" /></button>
            </div>
            <input value={g.event || ""} onChange={(e) => setCustom(i, { event: e.target.value })} placeholder="Evento (quando pode ser usado)" className="h-8 rounded-md border bg-background px-2 text-sm" />
            <textarea value={g.effect || ""} onChange={(e) => setCustom(i, { effect: e.target.value })} rows={2} placeholder="Efeito" className="rounded-md border bg-background px-2 py-1.5 font-[inherit] text-sm" />
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="absolute left-2 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" className="h-9 rounded-md border bg-background pl-8 pr-2 text-sm" />
          </div>
          <Button size="sm" variant="outline" onClick={() => setCurrent((c) => [...c, { name: "esper_gift_custom_name", event: "", effect: "", customName: "" }])}>
            <Plus className="size-4" /> Dom próprio
          </Button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] items-start gap-2">
          {catalog.map((g) => {
            const has = owned.has(g.name);
            return (
              <GiftCard
                key={g.name}
                gift={g}
                active={has}
                action={
                  <Button size="sm" variant={has ? "secondary" : "outline"} onClick={() => toggle(g)} className={cn("shrink-0", has && "text-violet-700 dark:text-violet-300")}>
                    {has ? <><Check className="size-3.5" /> Escolhido</> : <><Plus className="size-3.5" /> Escolher</>}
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
