import React from "react";
import { cn } from "@/lib/utils";
import { ATTR_LABEL, boostAttrs, boostId, effectBoosts } from "../../../libs/effectBoosts";

/** Botões dos atributos que um feitiço ou efeito deixa escolher. `value` é a sigla (DES, AST, VIG, VON). */
export function AttrPick({ keys, value, onChange, disabled }) {
  return (
    <div role="group" aria-label="Atributo aumentado" className="flex flex-wrap items-center gap-1.5 text-xs">
      <span className="font-medium text-muted-foreground">Aumentar:</span>
      {keys.map((k) => (
        <button key={k} type="button" aria-pressed={value === k} disabled={disabled} onClick={() => onChange(value === k ? "" : k)}
          className={cn("min-h-8 rounded-full border px-2.5 outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", value === k ? "border-emerald-600 bg-emerald-600/15 font-semibold" : "hover:bg-muted")}>
          {ATTR_LABEL[k]}
        </button>
      ))}
    </div>
  );
}

/** Num efeito já ativo que pede um atributo: escolher (ou trocar) na própria ficha. Some quando não há escolha. */
export default function BoostChoice({ effect, player, setPlayer, className }) {
  const b = effectBoosts(effect);
  if (!b?.choose || !player || !setPlayer) return null;
  const id = boostId(effect);
  return (
    <div className={className}>
      <AttrPick keys={b.choose} value={boostAttrs(b, effect, player)[0] || ""} onChange={(k) => setPlayer((p) => ({ ...p, passiveChoice: { ...(p.passiveChoice || {}), [id]: k } }))} />
    </div>
  );
}
