import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Pencil, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { DanceCard } from "./danceParts";

/** Danças aprendidas (aba Feitiços). */
export default function SpellDancer({ dance, onEditDances, isEditMode, onEdit }) {
  const { t } = useTranslate();
  const [rules, setRules] = useState(false);
  const dances = dance.dances || [];
  const hidden = dance.showInPlayerSheet === false;
  return (
    <div className="tw flex flex-col gap-3">
      <div className="rounded-xl border bg-muted/30">
        <button type="button" onClick={() => setRules((r) => !r)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
          <Info className="size-4 text-primary" /> Como as danças funcionam
          <ChevronDown className={cn("ml-auto size-4 transition-transform", rules && "rotate-180")} />
        </button>
        {rules && (
          <div className="px-4 pb-3 text-sm text-muted-foreground [&_p]:m-0">
            <ReactMarkdown>{t("dance_details_1")}</ReactMarkdown>
          </div>
        )}
      </div>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditDances}><Pencil className="size-4" /> Escolher danças</Button>
          {onEdit && <Button size="sm" variant="outline" onClick={onEdit}><Settings2 className="size-4" /> Configurar</Button>}
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      {dances.length === 0 ? (
        <button type="button" onClick={isEditMode ? onEditDances : undefined} className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground hover:border-primary hover:text-primary">
          Nenhuma dança aprendida.{isEditMode ? " Clique para escolher no livro." : ""}
        </button>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] items-start gap-2">
          {dances.map((d, i) => <DanceCard key={i} dan={d} />)}
        </div>
      )}
    </div>
  );
}
