import React, { useMemo } from "react";
import { appAlert, appPrompt } from "@/components/shell/appDialog";
import { useGroupClasses } from "@local-db/classes";
import { toSheetClass } from "../../../libs/groupClasses";
import { useTranslate } from "../../../translation/translate";
import ClassPicker from "./ClassPicker";

/**
 * A ficha pode começar outra classe? Precisa de nível sem dono, de no máximo duas classes em andamento
 * (o limite é de três não dominadas) e de menos de sete classes.
 */
export function canAddClass(player) {
  const classes = player?.classes || [];
  const level = (c) => parseInt(c.lvl, 10) || 0;
  const used = classes.reduce((n, c) => n + level(c), 0);
  return used < (Number(player?.lvl) || 0) && classes.filter((c) => level(c) < 10).length < 3 && classes.length < 7;
}

/** Janela de escolher a classe aberta pelo "+" do perfil: a classe entra no nível 1. Monte só quando for abrir. */
export default function QuickAddClass({ player, setPlayer, onClose, onAdded }) {
  const { t } = useTranslate();
  const published = useGroupClasses(player.groups);
  const own = useMemo(() => (published || []).filter((c) => c.published), [published]);
  const pick = async (cls) => {
    onClose();
    let name = cls.name;
    if (name === "Blank Class") {
      name = (await appPrompt("Nome da classe nova"))?.trim();
      if (!name) return;
    }
    if ((player.classes || []).some((c) => String(c.name).toLowerCase() === name.toLowerCase())) return appAlert(t("This class type already exists for the character"));
    const fresh = { ...toSheetClass(cls), name };
    // Classe de livro: sem a origem da mesa.
    if (!cls.groupId) Object.assign(fresh, { groupClass: undefined, look: undefined, isHomebrew: cls.name === "Blank Class" });
    setPlayer((p) => ({ ...p, classes: [...(p.classes || []), JSON.parse(JSON.stringify(fresh))] }));
    onAdded?.(name);
  };
  return <ClassPicker open onOpenChange={(v) => !v && onClose()} playtest={!!player.playtest} own={own} owned={(player.classes || []).map((c) => String(c.name).toLowerCase())} t={t} onPick={pick} />;
}
