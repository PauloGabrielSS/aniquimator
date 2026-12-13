import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Settings2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useTranslate } from "../../../translation/translate";
import { InvokerPanel } from "./invokerParts";

/** Invocador na aba Feitiços. */
export default function SpellInvoker({ invoker, onEditInvocations, isEditMode, onUpdate, onWellspringToggle, onSpendMp, player }) {
  const { t } = useTranslate();
  const [rules, setRules] = useState(false);
  const hidden = invoker.showInPlayerSheet === false;
  const update =
    onUpdate ||
    (onWellspringToggle
      ? (patch) => {
          const prev = invoker.activeWellsprings || [];
          const next = patch.activeWellsprings || [];
          [...prev.filter((x) => !next.includes(x)), ...next.filter((x) => !prev.includes(x))].forEach((w) => onWellspringToggle(w));
        }
      : null);
  return (
    <div className="tw flex flex-col gap-3">
      <div className="rounded-xl border bg-muted/30">
        <button type="button" onClick={() => setRules((r) => !r)} className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium">
          <Info className="size-4 text-primary" /> Como as invocações funcionam
          <ChevronDown className={cn("ml-auto size-4 transition-transform", rules && "rotate-180")} />
        </button>
        {rules && (
          <div className="flex flex-col gap-1 px-4 pb-3 text-sm text-muted-foreground [&_p]:m-0">
            <ReactMarkdown>{t("invoker_details_1")}</ReactMarkdown>
            <p>NP 1 em Invocação libera as do tipo Explosão; NP 2, Explosão e Praga; NP 3, todas (Natural Fantasy, p. 156).</p>
          </div>
        )}
      </div>
      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          {onEditInvocations && <Button size="sm" variant="outline" onClick={onEditInvocations}><Settings2 className="size-4" /> Manancial Interior e opções</Button>}
          {hidden && <span className="flex items-center gap-1 text-xs text-muted-foreground"><EyeOff className="size-3.5" /> Oculto na ficha</span>}
        </div>
      )}
      <InvokerPanel invoker={invoker} player={player} onUpdate={isEditMode ? update : null} onSpendMp={onSpendMp} editable={isEditMode && !!onSpendMp} />
    </div>
  );
}
