import React, { useEffect, useState } from "react";
import { Settings2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/fx-buttons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useTranslate } from "../../../translation/translate";
import { Toggle } from "../equipment/GearEditor";

/**
 * Ajustes de um bloco de magia de classe (Dançarino, Dádiva, Mutante, Piloto, Simbolista, os
 * graus do Artífice, Invocador, Magissemente, Gourmet): mostrar na ficha, grau, campos próprios
 * (`children(draft, patch)`) e tirar o bloco. `item` traz `index`. O rascunho só é lido ao abrir.
 */
export default function ClassSpellSettings({ open, onClose, onSave, onDelete, item, title, children, ranked = false, deleteLabel, showDefault = false, closeOnSave = false, wide = false, description = "Como este bloco aparece e funciona na ficha." }) {
  const { t } = useTranslate();
  const read = () => ({ ...(item || {}), showInPlayerSheet: item?.showInPlayerSheet === undefined ? showDefault : !!item.showInPlayerSheet, rank: item?.rank || 1 });
  const [draft, setDraft] = useState(read);
  const patch = (p) => setDraft((d) => ({ ...d, ...p }));
  useEffect(() => {
    if (open && item) setDraft(read());
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = () => {
    const out = { ...draft };
    if (!ranked && !item?.rank) delete out.rank;
    onSave(item?.index, out);
    if (closeOnSave) onClose();
  };
  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className={"tw flex max-h-[92vh] flex-col gap-0 p-0 " + (wide ? "sm:max-w-2xl" : "sm:max-w-md")}>
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Settings2 className="size-5 text-primary" /> {title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4">
          {ranked && (
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-muted-foreground">{t("Select Rank")}</span>
              <div role="radiogroup" aria-label={t("Select Rank")} className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {[[1, "Basic"], [2, "Advanced"], [3, "Superior"]].map(([v, label]) => (
                  <button key={v} type="button" role="radio" aria-checked={draft.rank === v} onClick={() => patch({ rank: v })} className={"min-h-9 rounded-md text-sm font-medium transition-colors " + (draft.rank === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                    {t(label)}
                  </button>
                ))}
              </div>
            </div>
          )}
          {!wide && <Toggle checked={!!draft.showInPlayerSheet} onChange={(v) => patch({ showInPlayerSheet: v })} label={t("Show in Character Sheet")} hint="Desligado, o bloco fica só aqui, na edição." />}
          {typeof children === "function" ? children(draft, patch) : children}
          {wide && <Toggle checked={!!draft.showInPlayerSheet} onChange={(v) => patch({ showInPlayerSheet: v })} label={t("Show in Character Sheet")} hint="Desligado, fica só aqui, na edição." />}
        </div>
        <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
          <HoldButton variant="ghost" className="mr-auto text-destructive" onConfirm={() => onDelete(item?.index)} title="Segure para tirar este bloco da ficha"><Trash2 /> {deleteLabel || t("Delete")}</HoldButton>
          <Button variant="ghost" onClick={onClose}>{t("Cancel")}</Button>
          <Button onClick={save}>{t("Save")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
