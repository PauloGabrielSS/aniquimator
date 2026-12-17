import React from "react";
import { Stepper } from "../../npc/forms/NpcBasicsForm";
import { materialsValue, playerMaterials } from "../../../libs/projects";

/** Quantos de cada material do inventário usar: { [índice do item]: n }. */
export default function MaterialPicker({ player, value, onChange }) {
  const mats = playerMaterials(player);
  if (!mats.length) return <p className="text-sm text-muted-foreground">Nenhum material no inventário. Crie um em Projetos e materiais, ou marque um item como material.</p>;
  return (
    <div className="space-y-1.5">
      {mats.map(({ it, index }) => (
        <div key={index} className="flex items-center justify-between gap-2 text-sm">
          <span className="min-w-0">{it.name} <span className="text-xs text-muted-foreground">{it.cost} z · tem {Number(it.quantity) || 1}</span></span>
          <Stepper className="w-28 shrink-0" value={value[index] || 0} min={0} max={Number(it.quantity) || 1} label={it.name} onChange={(n) => { const v = { ...value, [index]: n }; if (!n) delete v[index]; onChange(v); }} />
        </div>
      ))}
      <p className="text-sm font-semibold">Materiais escolhidos: {materialsValue(player, value)} z</p>
    </div>
  );
}
