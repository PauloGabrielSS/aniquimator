import React from "react";
import { ArrowRight, Layers, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { globalConfirm } from "../../utility/globalConfirm";
import { MAX_PHASES, addPhase, phaseCount, phaseNpc, removePhase } from "../../libs/npcPhases";

/** Escolhe qual fase do NPC a tela mostra e, para o dono, cria e tira fases. */
export default function PhaseBar({ npc, value, onChange, setNpc }) {
  const n = phaseCount(npc);
  if (n === 1 && !setNpc) return null;
  const add = () => {
    setNpc(addPhase);
    onChange(n);
  };
  const remove = async () => {
    const name = phaseNpc(npc, value).name || "Sem nome";
    if (!(await globalConfirm(`Excluir a fase ${value + 1} (${name})? A ficha dela some.`))) return;
    onChange(value - 1);
    setNpc((p) => removePhase(p, value));
  };
  return (
    <section aria-label="Fases" className="tw mb-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2.5">
      <span className="flex items-center gap-1.5 px-1 text-sm font-semibold"><Layers className="size-4 text-primary" /> Fases</span>
      {n > 1 && (
        <div role="group" aria-label="Fase aberta" className="flex min-w-0 flex-wrap items-center gap-1">
          {Array.from({ length: n }, (_, i) => (
            <React.Fragment key={i}>
              {i > 0 && <ArrowRight aria-hidden="true" className="size-3.5 text-muted-foreground/60" />}
              <button type="button" aria-pressed={value === i} onClick={() => onChange(i)} className={cn("flex min-h-9 max-w-52 items-center gap-1.5 rounded-lg border px-2.5 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", value === i ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>
                <b className="tabular-nums">{i + 1}</b> <span className="truncate">{phaseNpc(npc, i).name || "Sem nome"}</span>
              </button>
            </React.Fragment>
          ))}
        </div>
      )}
      {setNpc && n < MAX_PHASES && <Button size="sm" variant="outline" onClick={add}><Plus /> {n > 1 ? "Fase" : "Criar fase 2"}</Button>}
      {setNpc && value > 0 && <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={remove}><Trash2 /> Excluir fase {value + 1}</Button>}
      {setNpc && (
        <p className="m-0 w-full px-1 text-xs text-muted-foreground">
          {n > 1
            ? `Você está editando a fase ${value + 1}. Cada uma tem a própria ficha, e no combate o vilão passa para a próxima ao chegar a 0 PV.`
            : "Para vilões que se transformam: ao chegar a 0 PV, viram uma criatura nova, com outra ficha (Livro Básico, p. 301). A fase começa como cópia desta."}
        </p>
      )}
    </section>
  );
}
