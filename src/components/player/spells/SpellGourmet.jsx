import React, { useMemo, useState } from "react";
import { ChefHat, ChevronDown, EyeOff, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import DishBadge from "./DishBadge";
import { effectWithChoices } from "../../../libs/gourmetCookingData";

const cap = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : "");

/** Livro de receitas do Gourmet na aba Feitiços: as iguarias descobertas, cada uma abrindo o efeito. */
export default function SpellGourmet({ spell, onEdit, onEditCooking, isEditMode }) {
  const { t } = useTranslate();
  const [openKey, setOpenKey] = useState(null);
  const effects = useMemo(
    () =>
      Object.entries(spell?.cookbookEffects || {}).map(([key, d]) => ({
        ...d,
        key,
        tasteCombination: d.taste1 && d.taste2 ? `${cap(d.taste1)} + ${cap(d.taste2)}` : key.split("_").map(cap).join(" + "),
        customChoices: d.customChoices || {},
      })),
    [spell]
  );
  if (!spell) return null;
  const hidden = spell.showInPlayerSheet === false;
  return (
    <div className="tw mb-2 flex flex-col gap-3 rounded-2xl border bg-card p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary"><ChefHat className="size-4" /></span>
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold">{spell.spellName || t("gourmet_cookbook")}</p>
          <p className="m-0 text-xs text-muted-foreground">{effects.length} {effects.length === 1 ? "iguaria descoberta" : "iguarias descobertas"}</p>
        </div>
        {isEditMode && hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        {isEditMode && onEditCooking && <Button size="sm" onClick={onEditCooking}><ChefHat /> {t("gourmet_manage_cookbook_button")}</Button>}
        {isEditMode && onEdit && <Button size="sm" variant="outline" onClick={onEdit}><Settings2 /> Configurar</Button>}
      </div>
      {effects.length ? (
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {effects.map((e) => {
            const on = openKey === e.key;
            return (
              <li key={e.key} className="rounded-xl border bg-muted/30">
                <button type="button" aria-expanded={on} onClick={() => setOpenKey(on ? null : e.key)} className="flex min-h-12 w-full items-center gap-2.5 px-3 py-1.5 text-left text-sm font-medium">
                  <DishBadge name={e.tasteCombination} className="size-9" />
                  {e.tasteCombination || t("gourmet_delicacy")}
                  <ChevronDown className={cn("ml-auto size-4 text-muted-foreground transition-transform", on && "rotate-180")} />
                </button>
                {on && (
                  <div className="border-t px-3 py-2 text-sm leading-relaxed">
                    <ReactMarkdown components={{ p: (p) => <p className="my-1" {...p} /> }}>{effectWithChoices(e, t)}</ReactMarkdown>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 text-sm italic text-muted-foreground">{t("gourmet_combination_no_defined")}</p>
      )}
    </div>
  );
}
