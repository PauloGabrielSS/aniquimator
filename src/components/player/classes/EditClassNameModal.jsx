import React from "react";
import { Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useTranslate } from "../../../translation/translate";
import { Field } from "../../npc/forms/NpcBasicsForm";

/** Renomear a classe. */
export default function EditClassNameModal({ open, onClose, onSave, className, setClassName }) {
  const { t } = useTranslate();
  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw gap-0 p-0 sm:max-w-md">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Pencil className="size-5 text-primary" /> {t("Edit Class Name")}</DialogTitle>
        </DialogHeader>
        <form
          id="class-name-form"
          className="px-5 py-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSave();
            onClose();
          }}
        >
          <Field label={t("Class Name")}>
            <Input autoFocus value={className || ""} maxLength={50} onChange={(e) => setClassName(e.target.value)} />
          </Field>
        </form>
        <DialogFooter className="flex-row justify-end gap-2 border-t px-5 py-3">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="class-name-form" disabled={!String(className || "").trim()}>{t("Save Changes")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
