import React from "react";
import { Sparkles } from "lucide-react";
import { SectionCard } from "../informations/EditPlayerBasics";
import SymbolSeals from "../spells/SymbolSeals";
import { useTranslate } from "../../../translation/translate";

/** Símbolos do Simbolista na ficha (selos de constelação). */
export default function PlayerSymbol({ player }) {
  const { t } = useTranslate();
  const symbolSpells = (player.classes || [])
    .flatMap((c) => (c.spells || []).map((spell) => ({ ...spell, className: c.name })))
    .filter((s) => s && s.spellType === "symbol" && s.showInPlayerSheet !== false && s.symbols?.length);

  if (!symbolSpells.length) return null;
  return (
    <div className="tw mt-3">
      <SectionCard icon={Sparkles} title="Símbolos">
        <div className="flex flex-col gap-3">
          {symbolSpells.map((s, i) => (
            <div key={i} className="flex flex-col gap-2">
              {symbolSpells.length > 1 && (
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t(s.className)}
                </span>
              )}
              <SymbolSeals symbols={s.symbols} size={104} compact />
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}
