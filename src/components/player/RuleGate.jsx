import React from "react";
import { Info } from "lucide-react";
import { useTableRules } from "../../libs/tableRules";

/** Sistema opcional da ficha: fora das regras da mesa, some de quem não usa e avisa quem já usa. */
export default function RuleGate({ rule, player, inUse, children }) {
  const { tables, on } = useTableRules(player.groups);
  if (on(rule)) return children;
  if (!inUse) return null;
  return (
    <>
      <p className="tw m-0 mb-1.5 flex items-start gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs"><Info className="mt-px size-3.5 shrink-0" /> A mesa {tables.map((g) => g.name).join(", ")} não usa esta regra. O que está na ficha continua guardado: combine com o mestre.</p>
      {children}
    </>
  );
}
