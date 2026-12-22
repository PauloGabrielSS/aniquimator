import React from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, LayoutList, RotateCcw } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SHEET_CARDS, resetSheetLayout, setSheetLayout, useSheetLayout } from "@/lib/sheetLayout";

/** Botão "Organizar" + janela para mudar a ordem e esconder cards da ficha (modo combate ou informações). */
export default function SheetLayoutButton({ mode }) {
  const [open, setOpen] = React.useState(false);
  const layout = useSheetLayout(mode);
  const names = Object.fromEntries(SHEET_CARDS[mode]);
  const move = (i, d) => {
    const order = [...layout.order];
    const j = i + d;
    if (j < 0 || j >= order.length) return;
    [order[i], order[j]] = [order[j], order[i]];
    setSheetLayout(mode, { order, hidden: layout.hidden });
  };
  const toggle = (id) => {
    const hidden = new Set(layout.hidden);
    hidden.has(id) ? hidden.delete(id) : hidden.add(id);
    setSheetLayout(mode, { order: layout.order, hidden });
  };
  const changed = layout.hidden.size > 0 || layout.order.join() !== SHEET_CARDS[mode].map((c) => c[0]).join();
  return (
    <>
      <Button size="sm" variant="ghost" className="tw h-8 gap-1.5 text-xs" onClick={() => setOpen(true)} title="Mudar a ordem e esconder cards da ficha">
        <LayoutList className="size-4" /> Organizar{layout.hidden.size ? ` · ${layout.hidden.size} oculto${layout.hidden.size > 1 ? "s" : ""}` : ""}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Organizar a ficha {mode === "battle" ? "de combate" : "de informações"}</DialogTitle>
            <DialogDescription>Vale para todas as suas fichas. Cards que não têm nada para mostrar continuam sumindo sozinhos.</DialogDescription>
          </DialogHeader>
          <ol className="m-0 list-none space-y-1.5 p-0">
            {layout.order.map((id, i) => {
              const off = layout.hidden.has(id);
              return (
                <li key={id} className={cn("flex items-center gap-2 rounded-lg border px-2.5 py-1.5", off && "border-dashed opacity-60")}>
                  <span className="w-5 text-center text-xs tabular-nums text-muted-foreground">{i + 1}</span>
                  <span className={cn("min-w-0 flex-1 truncate text-sm", off && "line-through")}>{names[id]}</span>
                  <Button size="icon-sm" variant="ghost" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Subir ${names[id]}`}>
                    <ArrowUp />
                  </Button>
                  <Button size="icon-sm" variant="ghost" disabled={i === layout.order.length - 1} onClick={() => move(i, 1)} aria-label={`Descer ${names[id]}`}>
                    <ArrowDown />
                  </Button>
                  <Button size="icon-sm" variant="ghost" onClick={() => toggle(id)} aria-pressed={!off} aria-label={off ? `Mostrar ${names[id]}` : `Esconder ${names[id]}`} title={off ? "Mostrar" : "Esconder"}>
                    {off ? <EyeOff /> : <Eye />}
                  </Button>
                </li>
              );
            })}
          </ol>
          <DialogFooter className="flex-row gap-2">
            {changed && (
              <Button variant="ghost" className="mr-auto" onClick={() => resetSheetLayout(mode)}>
                <RotateCcw /> Como era
              </Button>
            )}
            <Button onClick={() => setOpen(false)}>Pronto</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
