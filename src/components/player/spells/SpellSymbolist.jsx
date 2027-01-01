import { ipCost } from "../../../libs/passives";
import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Pencil, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import ReactMarkdown from "react-markdown";
import { useTranslate } from "../../../translation/translate";
import SymbolSeals from "./SymbolSeals";
import ActiveSymbols, { symbolismLevel } from "./ActiveSymbols";

export default function SpellSymbolist({ symbol, onEditSymbols, isEditMode, onEdit, player, onChangeActive, onSpendIp }) {
  const { t } = useTranslate();
  const [rules, setRules] = useState(false);
  const show = symbol.showInPlayerSheet || symbol.showInPlayerSheet === undefined;
  const symbols = symbol.symbols || [];

  return (
    <div className="tw flex flex-col gap-3">
      <div className="rounded-xl border bg-muted/30">
        <button
          type="button"
          onClick={() => setRules((r) => !r)}
          className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm font-medium"
        >
          <Info className="size-4 text-primary" /> Como os símbolos funcionam
          <ChevronDown className={cn("ml-auto size-4 transition-transform", rules && "rotate-180")} />
        </button>
        {rules && (
          <div className="px-4 pb-3 text-sm text-muted-foreground [&_p]:m-0">
            <ReactMarkdown>{t("symbol_details_1")}</ReactMarkdown>
          </div>
        )}
      </div>

      {isEditMode && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" onClick={onEditSymbols}>
            <Pencil className="size-4" /> Escolher símbolos
          </Button>
          <Button size="sm" variant="outline" onClick={onEdit}>
            <Settings2 className="size-4" /> Configurar
          </Button>
          {!show && (
            <span className="flex items-center gap-1 text-xs text-muted-foreground">
              <EyeOff className="size-3.5" /> Oculto na ficha
            </span>
          )}
        </div>
      )}

      {player && (
        <div className="rounded-xl border p-3">
          <ActiveSymbols cost={ipCost(player, 2)}
            learned={symbols}
            active={symbol.active || []}
            level={symbolismLevel(player)}
            selfId={player.id}
            groups={player.groups}
            fromName={player.name}
            onChange={onChangeActive}
            editable={!!onChangeActive}
            ip={player.stats?.ip?.current ?? 0}
            onSpendIp={onSpendIp}
          />
        </div>
      )}

      <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Aprendidos ({symbols.length})</span>
      {symbols.length === 0 && isEditMode ? (
        <button
          type="button"
          onClick={onEditSymbols}
          className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground hover:border-primary hover:text-primary"
        >
          Nenhum símbolo aprendido. Clique para escolher no livro.
        </button>
      ) : (
        <SymbolSeals symbols={symbols} size={130} />
      )}
    </div>
  );
}
