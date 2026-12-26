import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellPilotModal({ open, onClose, onSave, onDelete, pilot }) {
  const { t } = useTranslate();
  return <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={pilot} title={t("pilot_settings_button")} />;
}
