import React, { useEffect, useMemo } from "react";
import { Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HoldButton } from "@/components/ui/fx-buttons";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import MarkdownField from "@/components/shell/MarkdownField";
import { useTranslate } from "../../../translation/translate";
import { Field, NativeSelect, Stepper } from "../../npc/forms/NpcBasicsForm";
import skills from "../../../libs/skills";

/** Criar ou editar uma habilidade de classe. */
export default function AddSkillModal({
  open,
  onClose,
  editSkillIndex,
  skillName,
  setSkillName,
  maxLevel,
  setMaxLevel,
  description,
  setDescription,
  specialSkill,
  setSpecialSkill,
  onAddSkill,
  onDeleteSkill,
}) {
  const { t } = useTranslate();
  const editing = editSkillIndex !== null && editSkillIndex !== undefined;

  // Habilidades com efeito automático, agrupadas pela classe.
  const grouped = useMemo(() => {
    const acc = {};
    for (const s of skills) (acc[s.class] ||= []).push(s);
    return Object.entries(acc).sort(([a], [b]) => t(a).localeCompare(t(b)));
  }, [t]);

  // Habilidades do catálogo guardam a chave de tradução: ao abrir, a descrição vira o texto, para a
  // pessoa não editar "EmergencyItem_desc". O nome fica como está (outras partes do app reconhecem a
  // habilidade por ele); o nome em português aparece logo abaixo.
  useEffect(() => {
    if (!open) return;
    if (description && t(description) !== description) setDescription(t(description));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const shownName = skillName && t(skillName) !== skillName ? t(skillName) : null;

  useEffect(() => {
    if (!specialSkill) return;
    const s = skills.find((x) => x.name === specialSkill);
    if (s) setMaxLevel(s.maxLvl);
  }, [specialSkill, setMaxLevel]);

  return (
    <Dialog open={!!open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 py-4">
          <DialogTitle className="flex items-center gap-2"><Star className="size-5 text-primary" /> {editing ? t("Edit Skill") : t("Add Skill")}</DialogTitle>
          <DialogDescription>Nome, nível máximo e o que a habilidade faz.</DialogDescription>
        </DialogHeader>
        <form
          id="skill-form"
          onSubmit={(e) => {
            e.preventDefault();
            onAddSkill();
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-4"
        >
          <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
            <Field label={t("Skill Name")} hint={shownName ? `Na ficha: ${shownName}. Mudar o nome desliga os efeitos automáticos desta habilidade.` : undefined}>
              <Input autoFocus value={skillName} maxLength={50} onChange={(e) => setSkillName(e.target.value)} placeholder="Ex.: Golpe Preciso" />
            </Field>
            <Field label={t("Max Level")} hint={specialSkill ? "Definido pelo efeito" : undefined}>
              {specialSkill ? (
                <div className="flex h-9 items-center justify-center rounded-md border bg-muted text-sm font-semibold tabular-nums">{maxLevel}</div>
              ) : (
                <Stepper value={Number(maxLevel) || 1} onChange={setMaxLevel} min={1} max={10} label={t("Max Level")} />
              )}
            </Field>
          </div>
          <MarkdownField label={t("Description")} value={description} onChange={setDescription} maxLength={1500} minRows={4} />
          <Field label={t("Special Skill Effect")} hint="Habilidades desta lista já mudam a ficha sozinhas (PV, defesa, etc.). Escolha uma só se for o caso.">
            <NativeSelect value={specialSkill || ""} onChange={setSpecialSkill}>
              <option value="">{t("None")}</option>
              {grouped.map(([cls, list]) => (
                <optgroup key={cls} label={t(cls)}>
                  {list.map((s) => <option key={s.name} value={s.name}>{t(s.name)}</option>)}
                </optgroup>
              ))}
            </NativeSelect>
          </Field>
        </form>
        <DialogFooter className="flex-row items-center gap-2 border-t px-5 py-3">
          {editing && (
            <HoldButton type="button" variant="ghost" className="mr-auto text-destructive" onConfirm={onDeleteSkill} title="Segure para excluir a habilidade"><Trash2 /> {t("Delete")}</HoldButton>
          )}
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="skill-form" disabled={!String(skillName || "").trim()}>{editing ? t("Save Changes") : t("Add")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
