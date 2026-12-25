import React from "react";
import { Eye, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { COMPANION_MODES, HEALTH_MODES, STATUS_MODES, VIEW_OPTIONS, resetCombatView, setCombatView, useCombatView } from "@/lib/combatView";

/** Configurações do painel de combate (pelo "⋯" da lateral). Por enquanto: o que aparece na tela. */
export default function CombatPanelSettings({ open, onClose }) {
  const v = useCombatView();
  return (
    <Dialog open={open} onOpenChange={(x) => !x && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Configurações do painel</DialogTitle>
          <DialogDescription>Valem para a sua tela de combate neste aparelho. Os jogadores não são afetados.</DialogDescription>
        </DialogHeader>
        <section aria-labelledby="vis-title" className="flex flex-col gap-2">
          <h3 id="vis-title" className="m-0 flex items-center gap-1.5 text-sm font-semibold"><Eye className="size-4 text-primary" /> Visibilidade</h3>
          <ul className="m-0 flex list-none flex-col divide-y rounded-xl border p-0">
            {VIEW_OPTIONS.map(([k, label, hint]) => (
              <li key={k}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium">{label}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </span>
                  <Switch checked={!!v[k]} onCheckedChange={(on) => setCombatView({ [k]: on })} aria-label={label} />
                </label>
              </li>
            ))}
            <Choice title="Barra de saúde" hint="Como aparecem PV, PM e PI nos cartões." list={HEALTH_MODES} value={v.health} onPick={(health) => setCombatView({ health })} />
            <Choice title="Status dos personagens" hint="Condições (lento, fraco…) e Crise nos cartões." list={STATUS_MODES} value={v.statusMode} onPick={(statusMode) => setCombatView({ statusMode })} />
            <Choice title="Companheiro do Andarilho" hint="Como o Companheiro Fiel aparece na ordem do combate." list={COMPANION_MODES} value={v.companion} onPick={(companion) => setCombatView({ companion })} />
          </ul>
        </section>
        <div className="flex justify-between gap-2">
          <Button variant="ghost" onClick={resetCombatView}><RotateCcw /> Mostrar tudo de novo</Button>
          <Button onClick={onClose}>Pronto</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Uma escolha de três opções lado a lado. */
function Choice({ title, hint, list, value, onPick }) {
  return (
    <li className="flex flex-col gap-2 px-3 py-2.5">
      <span>
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted-foreground">{hint}</span>
      </span>
      <span role="radiogroup" aria-label={title} className="grid gap-1.5 sm:grid-cols-3">
        {list.map(([k, label, h]) => (
          <button key={k} type="button" role="radio" aria-checked={value === k} onClick={() => onPick(k)} title={h} className={cn("rounded-lg border px-2.5 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", value === k ? "border-primary bg-primary/10" : "hover:bg-muted")}>
            <span className="block text-sm font-medium">{label}</span>
            <span className="block text-[0.6875rem] leading-snug text-muted-foreground">{h}</span>
          </button>
        ))}
      </span>
    </li>
  );
}
