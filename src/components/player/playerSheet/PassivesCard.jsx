import React from "react";
import { Sparkles } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { passives } from "../../../libs/passives";
import { withMaxStats } from "../../../libs/playerDerived";
import { SectionCard } from "../informations/EditPlayerBasics";

/** O que as habilidades, poderes heroicos e o Arcano fundido somam na ficha, com a chave de cada um. */
export default function PassivesCard({ player, setPlayer, isEditMode }) {
  const { list } = passives(player);
  if (!list.length) return null;
  const toggle = (id, on) => setPlayer((p) => withMaxStats({ ...p, passivesOff: { ...(p.passivesOff || {}), [id]: !on } }));
  const active = list.filter((x) => x.on && x.auto).length;
  return (
    <div className="tw mt-3">
      <SectionCard icon={Sparkles} title="Bônus automáticos" subtitle={`${active} somando na ficha. Desligue o que você já tinha anotado à mão em Modificadores.`}>
        <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
          {list.map((x) => (
            <li key={x.id} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2", x.live ? "border-teal-500/50 bg-teal-500/10" : "bg-background/40")}>
              <div className="min-w-0 flex-1">
                <p className="m-0 text-sm font-semibold [overflow-wrap:anywhere]">{x.name}</p>
                <p className="m-0 text-xs text-muted-foreground">{x.auto ? x.text : `Lembrete (some você): ${x.text}`}</p>
              </div>
              {x.auto && <Switch checked={x.on} disabled={!isEditMode || !setPlayer} onCheckedChange={(v) => toggle(x.id, v)} aria-label={`Somar ${x.name}`} />}
            </li>
          ))}
        </ul>
      </SectionCard>
    </div>
  );
}
