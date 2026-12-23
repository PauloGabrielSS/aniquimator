import React, { useEffect, useState } from "react";
import { appConfirm } from "@/components/shell/appDialog";
import { Sparkles, Trash2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { INVOCATIONS, WELLSPRINGS } from "./invokerParts";

const TYPE_OF = { blast: "Blast", hex: "Hex", utility: "Utility" };
const LEVELS = [
  { np: 1, label: "NP 1", desc: "Explosões" },
  { np: 2, label: "NP 2", desc: "Explosões e Pragas" },
  { np: 3, label: "NP 3", desc: "Todas as invocações" },
];

/** Configurar o Invocador: nível de Invocação, Manancial Interior e exibição na ficha. */
export default function SpellInvokerInvocationsModal({ open, onClose, onSave, onDelete, invoker }) {
  const [sl, setSl] = useState(invoker?.skillLevel || 1);
  const [show, setShow] = useState(invoker ? invoker.showInPlayerSheet !== false : true);
  const [inner, setInner] = useState(!!invoker?.innerWellspring);
  const [chosen, setChosen] = useState(invoker?.chosenWellspring || "");

  useEffect(() => {
    if (open) {
      setSl(invoker?.skillLevel || 1);
      setShow(invoker ? invoker.showInPlayerSheet !== false : true);
      setInner(!!invoker?.innerWellspring);
      setChosen(invoker?.chosenWellspring || "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const save = () => {
    const npOf = { blast: 1, hex: 2, utility: 3 };
    const availableInvocations = INVOCATIONS.filter((i) => npOf[i.type] <= sl).map((i) => ({
      name: i.name,
      type: TYPE_OF[i.type],
      effect: `${i.key}_desc`,
      wellspring: i.ws,
    }));
    onSave(invoker.index, { ...invoker, skillLevel: sl, availableInvocations, showInPlayerSheet: show, innerWellspring: inner, chosenWellspring: inner ? chosen : "" });
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" /> Invocações</DialogTitle>
          <DialogDescription>
            O nível vem do poder Invocação na aba Classes; use o seletor abaixo só se o personagem não tiver o poder registrado.
          </DialogDescription>
        </DialogHeader>

        <section className="flex flex-col gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nível de Invocação</h3>
          <div className="grid grid-cols-3 gap-2">
            {LEVELS.map((l) => (
              <button
                key={l.np}
                type="button"
                onClick={() => setSl(l.np)}
                className={cn("flex flex-col rounded-xl border p-3 text-left transition-colors", sl === l.np ? "border-primary bg-primary/10" : "hover:bg-muted")}
              >
                <span className="font-bold">{l.label}</span>
                <span className="text-xs text-muted-foreground">{l.desc}</span>
              </button>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-2">
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <span>
              <span className="block font-semibold">Manancial Interior</span>
              <span className="text-xs text-muted-foreground">Poder heroico: um manancial sempre disponível, além dos 2 da cena.</span>
            </span>
            <Switch checked={inner} onCheckedChange={setInner} />
          </label>
          {inner && (
            <div className="grid grid-cols-5 gap-1.5">
              {Object.entries(WELLSPRINGS).map(([k, w]) => {
                const on = chosen === k;
                const Icon = w.icon;
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setChosen(k)}
                    className={cn("flex flex-col items-center gap-1 rounded-xl border-2 py-2 text-xs font-semibold", on ? "text-white" : "opacity-70 hover:opacity-100")}
                    style={on ? { background: w.color, borderColor: w.color } : { borderColor: w.color + "80", color: w.color }}
                  >
                    <Icon className="size-5" /> {w.label}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <label className="flex items-center gap-2 text-sm"><Switch checked={show} onCheckedChange={setShow} /> Mostrar na ficha</label>

        <div className="flex items-center gap-2 border-t pt-3">
          {onDelete && (
            <Button variant="ghost" className="text-muted-foreground hover:text-red-500" onClick={async () => (await appConfirm({ title: "Remover as invocações desta classe?", ok: "Remover", danger: true })) && onDelete(invoker.index)}>
              <Trash2 className="size-4" /> Remover
            </Button>
          )}
          <Button variant="ghost" className="ml-auto" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={inner && !chosen}>Salvar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
