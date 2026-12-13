import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Pencil, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { MutantPanel } from "./mutantParts";

/** Mutante na aba Feitiços. */
export default function SpellMutant({ mutant, onEditTherioforms, isEditMode, onEdit, onUpdate, setPlayer, player }) {
  const { t } = useTranslate();
  const [rules, setRules] = useState(false);
  const hidden = mutant.showInPlayerSheet === false;
  return (
    <div className="tw flex flex-col gap-3">
      <div className="rounded-xl border bg-muted/30">
        <button type="button" onClick={() => setRules((r) => !r)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
          <Info className="size-4 text-primary" /> Como a Teriomorfose funciona
          <ChevronDown className={cn("ml-auto size-4 transition-transform", rules && "rotate-180")} />
        </button>
        {rules && (
          <div className="flex flex-col gap-1.5 px-4 pb-3 text-sm text-muted-foreground [&_p]:m-0">
            <p>Use uma ação e gaste um terço dos seus PV atuais (para baixo) para manifestar até duas terioformas que aprendeu (Atlas: Techno Fantasy, p. 155).</p>
            <ReactMarkdown>{t("mutant_details_1")}</ReactMarkdown>
          </div>
        )}
      </div>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditTherioforms}><Pencil className="size-4" /> Escolher terioformas</Button>
          {onEdit && <Button size="sm" variant="outline" onClick={onEdit}><Settings2 className="size-4" /> Configurar</Button>}
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      <MutantPanel data={mutant} player={player} onUpdate={isEditMode ? onUpdate : null} setPlayer={isEditMode ? setPlayer : null} editable={isEditMode} />
    </div>
  );
}
