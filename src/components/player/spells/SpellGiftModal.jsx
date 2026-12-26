import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellGiftModal({ open, onClose, onSave, onDelete, gift }) {
  const { t } = useTranslate();
  return <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={gift} title={t("gift_settings_modal")} />;
}
