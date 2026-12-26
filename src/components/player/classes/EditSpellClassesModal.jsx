import React from "react";
import { Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useTranslate } from "../../../translation/translate";
import { Toggle } from "../equipment/GearEditor";

/** Que tipos de magia a classe usa (feitiços comuns, Arcanos, Alquimia...). */
export default function EditSpellClassesModal({ open, onClose, onSave, onSpellClassChange, spellClassesList, selectedSpellClasses = [] }) {
  const { t } = useTranslate();
  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Wand2 className="size-5 text-primary" /> {t("Edit Class Spell Types")}</DialogTitle>
          <DialogDescription>Marque as magias que esta classe pode ter.</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-5 py-4">
          {spellClassesList.map((sc) => (
            <Toggle key={sc} checked={selectedSpellClasses.includes(sc)} onChange={(v) => onSpellClassChange(sc, v)} label={t(sc)} />
          ))}
        </div>
        <DialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button onClick={onSave}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
