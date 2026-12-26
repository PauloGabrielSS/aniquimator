import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";
import { Toggle } from "../equipment/GearEditor";
import { Field, NativeSelect } from "../../npc/forms/NpcBasicsForm";

export default function SpellInvokerModal({ open, onClose, onSave, onDelete, spell }) {
  const { t } = useTranslate();
  return (
    <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={spell} title={t("invoker_edit_invocation_button")} deleteLabel={t("Delete Spell")} showDefault closeOnSave>
      {(d, patch) => (
        <>
          <Toggle checked={!!d.innerWellspring} onChange={(v) => patch({ innerWellspring: v })} label={t("invoker_invocation_inner_wellspring")} />
          {d.innerWellspring && (
            <Field label={t("invoker_invocation_chosen_wellspring")} hint={t("invoker_invocation_chosen_wellspring_hint")}>
              <NativeSelect value={d.chosenWellspring || ""} onChange={(v) => patch({ chosenWellspring: v })}>
                <option value="">—</option>
                {["Air", "Earth", "Fire", "Lightning", "Water"].map((w) => <option key={w} value={w}>{t(w)}</option>)}
              </NativeSelect>
            </Field>
          )}
        </>
      )}
    </ClassSpellSettings>
  );
}
