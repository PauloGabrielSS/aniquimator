import React, { useState } from "react";
import { Feather, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fabulaPoints } from "../../../libs/fabula";
import { useTranslate } from "../../../translation/translate";
import { bondsOf } from "../../battle/CheckForm";

const TRAITS = [["identity", "Identidade"], ["theme", "Tema"], ["origin", "Origem"]];
const chip = "min-h-9 max-w-full rounded-lg border bg-background px-2.5 py-1 text-left text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-45";

/**
 * Depois do teste de ritual: evocar um Traço (rolar de novo os dados escolhidos)
 * ou um Laço (somar a força, uma vez por teste). Cada um custa 1 Ponto de Fabula.
 * picked: dados escolhidos (0 e 1).
 */
export default function RitualInvoke({ player, roll, picked, onTrait, onBond }) {
  const { t } = useTranslate();
  const fp = fabulaPoints(player);
  const traits = TRAITS.map(([key, label]) => ({ key, label, text: String(player.info?.[key] || "").trim() })).filter((x) => x.text);
  const bonds = bondsOf(player).filter((b) => b.value > 0);
  const [chosen, setChosen] = useState(null);
  const trait = traits.find((x) => x.key === chosen) || (traits.length === 1 ? traits[0] : null);
  if (roll.fumble) return <p className="m-0 w-full text-xs text-muted-foreground">Numa falha crítica não dá para evocar Traço nem Laço.</p>;
  return (
    <div className="flex w-full flex-col gap-3 rounded-xl border bg-background/70 p-3" role="group" aria-label="Evocar Traço ou Laço">
      <p className="m-0 text-xs text-muted-foreground">Cada evocação gasta 1 Ponto de Fabula. Você tem <b className="tabular-nums text-foreground">{fp}</b>.</p>
      <div className="flex flex-col gap-1.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold"><Feather className="size-3.5 text-amber-500" /> Traço: rolar de novo um ou os dois dados</span>
        {traits.length ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {traits.map((x) => (
              <button key={x.key} type="button" aria-pressed={trait?.key === x.key} disabled={fp < 1} onClick={() => setChosen(x.key)} className={cn(chip, trait?.key === x.key ? "border-amber-500 bg-amber-500/15" : "hover:bg-muted")}>
                <span className="font-normal text-muted-foreground">{x.label}:</span> {x.key === "theme" ? t(x.text) : x.text}
              </button>
            ))}
            <Button size="sm" variant="outline" className="ml-auto" disabled={fp < 1 || !trait || !picked.length} onClick={() => onTrait(`${trait.label}: ${trait.key === "theme" ? t(trait.text) : trait.text}`)}>
              <Feather /> {!picked.length ? "Toque nos dados acima" : !trait ? "Escolha um Traço" : `Rolar ${picked.length === 1 ? "1 dado" : "2 dados"} de novo`}
            </Button>
          </div>
        ) : (
          <p className="m-0 text-xs text-muted-foreground">Preencha Identidade, Tema ou Origem na ficha para evocar um Traço.</p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <span className="flex items-center gap-1.5 text-xs font-semibold"><Link2 className="size-3.5 text-primary" /> Laço: somar a força, uma vez por teste</span>
        {roll.bond ? (
          <span className="aq-bonded self-start rounded-lg bg-primary/12 px-2.5 py-1.5 text-xs font-semibold text-primary">{roll.bond.name} +{roll.bond.value}</span>
        ) : bonds.length ? (
          <div className="flex flex-wrap gap-1.5">
            {bonds.map((b) => <button key={b.name} type="button" disabled={fp < 1} aria-label={`Evocar o Laço com ${b.name}, +${b.value}`} onClick={() => onBond(b)} className={cn(chip, "hover:border-primary hover:bg-primary/10")}>{b.name} <b className="tabular-nums text-primary">+{b.value}</b></button>)}
          </div>
        ) : (
          <p className="m-0 text-xs text-muted-foreground">Nenhum Laço com sentimentos na ficha.</p>
        )}
      </div>
    </div>
  );
}
