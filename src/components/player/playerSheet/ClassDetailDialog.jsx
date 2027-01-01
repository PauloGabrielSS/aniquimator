import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ClassBadge } from "../../../libs/classIcons";
import { useTranslate } from "../../../translation/translate";
import EditPlayerClasses from "../classes/EditPlayerClasses";

/** Detalhes e configurações de uma classe, abertos ao clicar nela na ficha. */
export default function ClassDetailDialog({ index, onClose, player, setPlayer, updateMaxStats, isEditMode }) {
  const { t } = useTranslate();
  const cls = index != null ? player?.classes?.[index] : null;
  return (
    <Dialog open={!!cls} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-5 py-3">
          <DialogTitle className="flex items-center gap-2">
            {cls && <ClassBadge name={cls.name} look={cls.look} size="sm" level={parseInt(cls.lvl, 10) || 0} mastered={(parseInt(cls.lvl, 10) || 0) >= 10} />}
            {cls ? t(cls.name) : ""}
            {cls && <span className="text-sm font-normal text-muted-foreground">· Nível {cls.lvl}</span>}
          </DialogTitle>
          <DialogDescription>{isEditMode ? "Nível, benefícios e habilidades desta classe." : "Benefícios e habilidades desta classe."}</DialogDescription>
        </DialogHeader>
        <div className="aq-scroll-fade min-h-0 flex-1 overflow-y-auto p-4">
          {cls && <EditPlayerClasses only={index} player={player} setPlayer={setPlayer} updateMaxStats={updateMaxStats} isEditMode={isEditMode} />}
        </div>
      </DialogContent>
    </Dialog>
  );
}
