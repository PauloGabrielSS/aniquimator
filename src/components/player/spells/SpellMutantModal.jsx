import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellMutantModal({ open, onClose, onSave, onDelete, mutant }) {
  const { t } = useTranslate();
  return <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={mutant} title={t("mutant_settings_button")} />;
}
