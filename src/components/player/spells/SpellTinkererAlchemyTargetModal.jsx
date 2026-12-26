import AlchemyTableDialog from "./AlchemyTableDialog";
import { useTranslate } from "../../../translation/translate";

export default function SpellTinkererAlchemyTargetModal({ open, onClose, onSave, alchemy }) {
  const { t } = useTranslate();
  return <AlchemyTableDialog mode="ranges" open={open} onClose={onClose} onSave={onSave} alchemy={alchemy} title={t("Edit Target")} />;
}
