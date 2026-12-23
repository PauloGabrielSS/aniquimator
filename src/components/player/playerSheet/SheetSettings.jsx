import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";

/**
 * Configurações da ficha (menu "⋯"). Ficam na própria ficha, em `sheetPrefs`, e valem
 * em qualquer aparelho. Cada opção esconde coisas que só servem para montar a ficha.
 */
const OPTIONS = [
  {
    key: "lockShape",
    invert: true, // ligado = pode editar (o campo guarda o contrário)
    title: "Editar classes e feitiços",
    hint: "Desligado, somem os botões que mudam a forma das classes e dos feitiços: renomear, editar benefícios e habilidades, variantes, tipos de feitiço, editar feitiços e remover classe. Subir de nível, escolher habilidades e lançar continuam.",
  },
];

export default function SheetSettings({ open, onOpenChange, player, setPlayer }) {
  const prefs = player?.sheetPrefs || {};
  const set = (key, value) =>
    setPlayer((p) => {
      const next = { ...(p.sheetPrefs || {}), [key]: value };
      Object.keys(next).forEach((k) => !next[k] && delete next[k]);
      return { ...p, sheetPrefs: next };
    });
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Configurações da ficha</DialogTitle>
          <DialogDescription>Valem só para {player?.name || "esta ficha"}, em qualquer aparelho.</DialogDescription>
        </DialogHeader>
        <div className="divide-y rounded-xl border">
          {OPTIONS.map((o) => {
            const on = o.invert ? !prefs[o.key] : !!prefs[o.key];
            const id = `sheet-pref-${o.key}`;
            return (
              <div key={o.key} className="flex items-start gap-3 px-4 py-3">
                <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
                  <span className="block text-sm font-medium">{o.title}</span>
                  <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{o.hint}</span>
                </label>
                <Switch id={id} checked={on} onCheckedChange={(v) => set(o.key, o.invert ? !v : v)} />
              </div>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
  );
}
