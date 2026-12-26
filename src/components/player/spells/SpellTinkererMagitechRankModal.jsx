import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellTinkererMagitechRankModal({ open, onClose, onSave, onDelete, magitech }) {
  const { t } = useTranslate();
  return <ClassSpellSettings ranked open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={magitech} title={t("Select Rank")} deleteLabel={t("Delete Magitech")} />;
}
