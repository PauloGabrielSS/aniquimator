import React from "react";
import { symbolMeta } from "../../../libs/symbolSigils";
import SymbolSigil from "./SymbolSigil";
import { SymbolDescription, SymbolTitle } from "./SpellSymbolistSymbolsModal";

/** Grade de selos dos símbolos aprendidos (aba Feitiços e ficha). */
export default function SymbolSeals({ symbols = [], size = 120, compact = false }) {
  if (!symbols.length) {
    return <p className="p-3 text-center text-sm italic text-muted-foreground">Nenhum símbolo aprendido.</p>;
  }
  return (
    <div
      className={
        compact
          ? "grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-2"
          : "grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3"
      }
    >
      {symbols.map((sym, i) => {
        const meta = symbolMeta(sym);
        return (
          <div
            key={i}
            className="aq-sigil-card flex flex-col items-center gap-1.5 rounded-2xl p-3"
            style={{ "--sigil": meta.color }}
          >
            <SymbolSigil meta={meta} size={size} />
            <SymbolTitle meta={meta} size={compact ? "text-sm" : "text-base"} />
            <SymbolDescription sym={sym} className={compact ? "text-[0.6875rem]" : undefined} />
          </div>
        );
      })}
    </div>
  );
}
