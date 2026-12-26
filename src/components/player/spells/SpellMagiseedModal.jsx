import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";
import { Field } from "../../npc/forms/NpcBasicsForm";
import MarkdownField from "@/components/shell/MarkdownField";
import { LAST_STAGE, germination } from "../../../libs/germination";

/** Ajustes da Magissemente: relógio de crescimento do jardim e a aparência dele. */
export default function SpellMagiseedModal({ open, onClose, onSave, onDelete, magiseed }) {
  const { t } = useTranslate();
  const item = magiseed ? { ...magiseed, growthClock: germination(magiseed), gardenDescription: magiseed.gardenDescription || "" } : magiseed;
  return (
    <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={item} title={t("magiseed_settings_button")} showDefault>
      {(d, patch) => (
        <>
          <Field label={t("magiseed_growth_clock")} hint="Ao preencher a 4ª seção, a magissemente sai do jardim e o relógio volta a 0.">
            <div role="radiogroup" aria-label={t("magiseed_growth_clock")} className="flex gap-1.5">
              {Array.from({ length: LAST_STAGE + 1 }, (_, v) => (
                <button key={v} type="button" role="radio" aria-checked={d.growthClock === v} onClick={() => patch({ growthClock: v })} className={"grid size-10 place-items-center rounded-lg border text-sm font-semibold tabular-nums transition-colors " + (d.growthClock === v ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}>
                  {v}
                </button>
              ))}
            </div>
          </Field>
          <MarkdownField label={t("magiseed_garden_description_label")} value={d.gardenDescription} onChange={(v) => patch({ gardenDescription: v })} maxLength={1500} minRows={3} />
        </>
      )}
    </ClassSpellSettings>
  );
}
