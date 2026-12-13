import React from "react";
import { symbolMeta } from "../../../libs/symbolSigils";
import SymbolSigil from "./SymbolSigil";
import { symbolChoiceLabel, SymbolDescription, SymbolTitle } from "./SpellSymbolistSymbolsModal";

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
        const choice = symbolChoiceLabel(sym);
        return (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-[#0b1020] p-3 text-slate-200"
            style={{ boxShadow: `inset 0 0 36px ${meta.color}14` }}
          >
            <SymbolSigil meta={meta} choice={sym.choice ?? null} size={size} />
            <SymbolTitle meta={meta} size={compact ? "text-sm" : "text-base"} />
            {choice && (
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#0b1020]"
                style={{ background: meta.color }}
              >
                {choice}
              </span>
            )}
            <SymbolDescription sym={sym} className={compact ? "text-[11px]" : undefined} />
          </div>
        );
      })}
    </div>
  );
}
