import React, { useState } from "react";
import { ChevronDown, EyeOff, Info, Pencil, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import SymbolSeals from "./SymbolSeals";

export default function SpellSymbolist({ symbol, onEditSymbols, isEditMode, onEdit }) {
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
          <ul className="flex flex-col gap-1 px-4 pb-3 text-sm text-muted-foreground">
            <li>• Na ação <b>Inventário</b>, gaste 2 PI para criar um símbolo que você aprendeu.</li>
            <li>• Aplique-o em você, num aliado que você veja, ou faça um ataque livre (sem dano) que marca cada inimigo atingido.</li>
            <li>• Uma criatura tem no máximo um símbolo; um novo substitui o anterior.</li>
            <li>• Símbolos com astros na borda pedem uma escolha: o astro preenchido é a opção ativa.</li>
          </ul>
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
