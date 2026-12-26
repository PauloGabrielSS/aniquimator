import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellTinkererAlchemyRankModal({ open, onClose, onSave, onDelete, alchemy }) {
  const { t } = useTranslate();
  return <ClassSpellSettings ranked open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={alchemy} title={t("Select Rank")} deleteLabel={t("Delete Alchemy")} />;
}
