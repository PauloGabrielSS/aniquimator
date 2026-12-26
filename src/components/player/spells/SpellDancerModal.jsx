import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellDancerModal({ open, onClose, onSave, onDelete, dance }) {
  const { t } = useTranslate();
  return <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={dance} title={t("dance_settings_modal")} />;
}
