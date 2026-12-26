import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellSymbolistModal({ open, onClose, onSave, onDelete, symbol }) {
  const { t } = useTranslate();
  return <ClassSpellSettings open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={symbol} title={t("symbol_settings_modal")} />;
}
