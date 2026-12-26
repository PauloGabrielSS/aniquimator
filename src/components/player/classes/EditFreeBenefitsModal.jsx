import React from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Field, Stepper } from "../../npc/forms/NpcBasicsForm";
import { Toggle } from "../equipment/GearEditor";

/** Benefícios gratuitos da classe: modificadores de PV/PM/PI, rituais, equipamento marcial e benefícios livres. */
export default function EditFreeBenefitsModal({
  open,
  onClose,
  benefits,
  onBenefitChange,
  onRitualChange,
  onMartialChange,
  onCustomBenefitChange,
  onSaveBenefits,
  onAddCustomBenefit,
  onRemoveCustomBenefit,
  t,
}) {
  const custom = benefits?.custom || [];
  const martial = [
    ["melee", "Gain the ability to equip martial melee weapons."],
    ["ranged", "Gain the ability to equip martial ranged weapons."],
    ["shields", "Gain the ability to equip martial shields."],
    ["armor", "Gain the ability to equip martial armor."],
  ];
  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Sparkles className="size-5 text-primary" /> {t("Edit Benefits")}</DialogTitle>
          <DialogDescription>O que a classe dá de graça, além das habilidades.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-3 gap-3">
            {[["hpplus", "HP Modifier"], ["mpplus", "MP Modifier"], ["ipplus", "IP Modifier"]].map(([k, label]) => (
              <Field key={k} label={t(label)}>
                <Stepper value={Number(benefits?.[k]) || 0} onChange={(v) => onBenefitChange(k, v)} min={-99} max={99} label={t(label)} />
              </Field>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Toggle checked={!!benefits?.rituals?.ritualism} onChange={(v) => onRitualChange("ritualism", v)} label={t("You may perform Rituals whose effects fall within the Ritualism discipline.")} />
            {martial.map(([k, label]) => (
              <Toggle key={k} checked={!!benefits?.martials?.[k]} onChange={(v) => onMartialChange(k, v)} label={t(label)} />
            ))}
          </div>
          <section className="flex flex-col gap-2">
            <h3 className="m-0 text-sm font-semibold">{t("Custom Benefits")}</h3>
            {custom.map((text, i) => (
              <div key={i} className="flex items-center gap-2">
                <Input value={text} maxLength={1000} onChange={(e) => onCustomBenefitChange(i, e.target.value)} aria-label={`${t("Custom Benefit")} ${i + 1}`} placeholder="Ex.: +1 em testes de Percepção" />
                <Button variant="ghost" size="icon" onClick={() => onRemoveCustomBenefit(i)} aria-label={`Tirar o benefício ${i + 1}`}><Trash2 /></Button>
              </div>
            ))}
            <Button variant="outline" size="sm" className="self-start" onClick={onAddCustomBenefit}><Plus /> {t("Add Custom Benefit")}</Button>
          </section>
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={onSaveBenefits}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
