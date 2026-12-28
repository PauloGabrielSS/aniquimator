import React from "react";
import { toast } from "@/components/shell/toast";
import EditCompendiumModal from "./EditCompendiumModal";

/** Compêndio que copia o feitiço ou o ataque para o NPC. Continua aberto: dá para pôr vários. */
export default function CompendiumHandler({ npc, setNpc, typeName, open, onClose }) {
  const save = (item) => {
    const key = item.itemType === "spell" ? "spells" : "attacks";
    const base = { itemType: item.itemType, name: item.name, attr1: item.attr1 || "dexterity", attr2: item.attr2 || "dexterity", special: [] };
    const copy =
      key === "spells"
        ? { ...base, type: item.type || "", damagetype: item.damagetype || "physical", mp: item.mp, maxTargets: item.maxTargets || 0, target: item.target, duration: item.duration, effect: item.effect, special: item.special || [], levelDmg: true }
        : { ...base, type: item.type, range: item.range === "distance" ? "distance" : "melee", flathit: item.flathit, flatdmg: item.flatdmg };
    setNpc((p) => ({ ...p, [key]: [...(p[key] || []), copy] }));
    toast.success(`${item.name} entrou no NPC`);
  };
  const names = [...(typeName === "spell" ? npc.spells : npc.attacks) || []].map((x) => x.name);
  return <EditCompendiumModal names={names} open={open} onClose={onClose} typeName={typeName} onSave={save} />;
}
