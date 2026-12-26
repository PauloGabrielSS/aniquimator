import React, { useRef, useState } from "react";
import { ChefHat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTranslate } from "../../../translation/translate";
import ClassSpellSettings from "./ClassSpellSettings";
import SpellGourmetCookingModal from "./SpellGourmetCookingModal";
import { Toggle } from "../equipment/GearEditor";
import { Field } from "../../npc/forms/NpcBasicsForm";

/** Ajustes do livro de receitas do Gourmet; a culinária em si abre em outra janela. */
export default function SpellGourmetModal({ open, onClose, onSave, onDelete, spell, player, onPlayerUpdate }) {
  const { t } = useTranslate();
  const [cooking, setCooking] = useState(null); // rascunho atual, enquanto a culinária está aberta
  const patchRef = useRef(null);
  const item = spell
    ? { ...spell, spellName: spell.spellName || "", cookbookEffects: spell.cookbookEffects || {}, ingredientInventory: spell.ingredientInventory || [], allYouCanEat: !!spell.allYouCanEat, usedAllYouCanEat: !!spell.usedAllYouCanEat }
    : spell;
  const save = (index, { _zenitSpent, ...d }) => {
    onSave(index, {
      ...d,
      spellName: String(d.spellName || "").trim() || t("gourmet_cookbook"),
      spellType: "cooking",
      cookbookEffects: d.cookbookEffects || {},
      ingredientInventory: d.ingredientInventory || [],
      allYouCanEat: !!d.allYouCanEat,
      usedAllYouCanEat: !!d.usedAllYouCanEat,
    });
    // Compras feitas na loja da culinária: saem da ficha só quando os ajustes são salvos.
    if (_zenitSpent > 0) onPlayerUpdate?.((p) => ({ ...p, info: { ...p.info, zenit: Math.max(0, (p.info?.zenit || 0) - _zenitSpent) } }));
  };
  return (
    <>
      <ClassSpellSettings open={open} onClose={onClose} onSave={save} onDelete={onDelete} item={item} title={t("gourmet_edit_cooking_button")} showDefault>
        {(d, patch) => {
          patchRef.current = patch;
          return (
            <>
              <Field label={t("gourmet_cookbook_name")}>
                <Input value={d.spellName} maxLength={50} onChange={(e) => patch({ spellName: e.target.value })} placeholder={t("gourmet_cookbook")} />
              </Field>
              <Button variant="outline" onClick={() => setCooking(d)}><ChefHat /> {t("gourmet_manage_cookbook_button")}</Button>
              <Toggle checked={!!d.allYouCanEat} onChange={(v) => patch({ allYouCanEat: v })} label={t("gourmet_all_you_can_eat")} />
            </>
          );
        }}
      </ClassSpellSettings>
      <SpellGourmetCookingModal
        open={!!cooking}
        onClose={() => setCooking(null)}
        onSave={(cookbookEffects, inventory, meta) => {
          patchRef.current?.({
            cookbookEffects,
            ingredientInventory: inventory || cooking?.ingredientInventory || [],
            ...(meta?.usedAllYouCanEat !== undefined && { usedAllYouCanEat: meta.usedAllYouCanEat }),
            ...(meta?.zenitSpent > 0 && { _zenitSpent: (cooking?._zenitSpent || 0) + meta.zenitSpent }),
          });
          setCooking(null);
        }}
        cookbookEffects={cooking?.cookbookEffects}
        ingredientInventory={cooking?.ingredientInventory}
        player={cooking?._zenitSpent ? { ...player, info: { ...player?.info, zenit: Math.max(0, (player?.info?.zenit || 0) - cooking._zenitSpent) } } : player}
        onPlayerUpdate={onPlayerUpdate}
        spell={cooking || undefined}
      />
    </>
  );
}
