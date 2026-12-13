import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Pencil, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { FloralistPanel } from "./floralistParts";

/** Floralista na aba Feitiços. */
export default function SpellMagiseed({ magiseed, onEditMagiseeds, isEditMode, onEdit, onUpdate, onSpendMp, player }) {
  const { t } = useTranslate();
  const [rules, setRules] = useState(false);
  const hidden = magiseed.showInPlayerSheet === false;
  return (
    <div className="tw flex flex-col gap-3">
      <div className="rounded-xl border bg-muted/30">
        <button type="button" onClick={() => setRules((r) => !r)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
          <Info className="size-4 text-primary" /> Como o jardim funciona
          <ChevronDown className={cn("ml-auto size-4 transition-transform", rules && "rotate-180")} />
        </button>
        {rules && (
          <div className="flex flex-col gap-1.5 px-4 pb-3 text-sm text-muted-foreground [&_p]:m-0">
            <p>O jardim guarda uma magissemente por vez e é esvaziado no fim de cada cena. O relógio de germinação tem 4 seções e começa vazio; no fim do seu turno, com uma magissemente plantada, preencha 1 seção. Na 4ª seção ela sai do jardim e o relógio zera (Natural Fantasy, p. 140).</p>
            <ReactMarkdown>{t("magiseed_details_1")}</ReactMarkdown>
          </div>
        )}
      </div>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditMagiseeds}><Pencil className="size-4" /> Escolher magissementes</Button>
          {onEdit && <Button size="sm" variant="outline" onClick={onEdit}><Settings2 className="size-4" /> Configurar</Button>}
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      <FloralistPanel data={magiseed} player={player} onUpdate={isEditMode ? onUpdate : null} onSpendMp={onSpendMp} editable={isEditMode} />
    </div>
  );
}
