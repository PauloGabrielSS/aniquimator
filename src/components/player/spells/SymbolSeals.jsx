import React from "react";
import { symbolMeta } from "../../../libs/symbolSigils";
import { useTranslate } from "../../../translation/translate";
import SymbolSigil from "./SymbolSigil";
import { symbolChoiceLabel } from "./SpellSymbolistSymbolsModal";

/** Grade de selos dos símbolos aprendidos (aba Feitiços e ficha). */
export default function SymbolSeals({ symbols = [], size = 120, compact = false }) {
  const { t } = useTranslate();
  if (!symbols.length) {
    return <p className="p-3 text-center text-sm italic text-muted-foreground">Nenhum símbolo aprendido.</p>;
  }
  return (
    <div
      className={
        compact
          ? "grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2"
          : "grid grid-cols-[repeat(auto-fill,minmax(190px,1fr))] gap-3"
      }
    >
      {symbols.map((sym, i) => {
        const meta = symbolMeta(sym);
        const choice = symbolChoiceLabel(sym);
        const summary = meta.summary || (sym.effect ? t(sym.effect) : "");
        return (
          <div
            key={i}
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-white/10 bg-[#0b1020] p-3 text-slate-200"
            style={{ boxShadow: `inset 0 0 36px ${meta.color}14` }}
          >
            <SymbolSigil meta={meta} choice={sym.choice ?? null} size={size} />
            <div className="max-w-full break-words text-center font-serif text-base uppercase tracking-[0.1em]" style={{ color: meta.color }}>
              {meta.title}
            </div>
            {choice && (
              <span
                className="rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#0b1020]"
                style={{ background: meta.color }}
              >
                {choice}
              </span>
            )}
            {!compact && summary && <p className="text-center text-xs leading-snug text-slate-300">{summary}</p>}
            {compact && summary && (
              <p className="line-clamp-3 text-center text-[11px] leading-snug text-slate-400" title={summary}>
                {summary}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
