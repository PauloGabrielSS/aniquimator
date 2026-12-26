import ClassSpellSettings from "./ClassSpellSettings";
import { useTranslate } from "../../../translation/translate";

export default function SpellTinkererInfusionModal({ open, onClose, onSave, onDelete, infusion }) {
  const { t } = useTranslate();
  return <ClassSpellSettings ranked open={open} onClose={onClose} onSave={onSave} onDelete={onDelete} item={infusion} title={t("Select Rank")} deleteLabel={t("Delete Infusion")} />;
}
