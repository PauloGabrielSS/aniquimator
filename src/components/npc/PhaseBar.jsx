import React from "react";
import { ChevronRight, Layers, Plus, Trash2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { globalConfirm } from "../../utility/globalConfirm";
import { calcHP } from "../../libs/npcs";
import { MAX_PHASES, addPhase, phaseCount, phaseNpc, removePhase } from "../../libs/npcPhases";

const hpOf = (npc) => {
  try {
    return calcHP(npc);
  } catch {
    return 0;
  }
};
const card = "flex min-h-14 items-center gap-2.5 rounded-xl border p-1.5 pr-3 text-left outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring/50";

/** As fases em sequência: imagem, nome, nível e PV. Tocar abre a ficha da fase. Com `setNpc` (o dono), também cria e exclui. */
export function PhaseTrack({ npc, value, onChange, setNpc }) {
  const n = phaseCount(npc);
  const oldTag = setNpc && n === 1 && Number(npc.phases) > 1 ? Number(npc.phases) : 0;
  const add = () => {
    setNpc(addPhase);
    onChange(n);
  };
  const remove = async (i) => {
    const name = phaseNpc(npc, i).name || "Sem nome";
    if (!(await globalConfirm(`Excluir a fase ${i + 1} (${name})? A ficha dela some.`))) return;
    if (value >= i) onChange(value - 1);
    setNpc((p) => removePhase(p, i));
  };
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-label="Fases do NPC" className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: n }, (_, i) => {
          const f = phaseNpc(npc, i);
          const on = value === i;
          return (
            <React.Fragment key={i}>
              {i > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/60" />}
              <span className="relative inline-flex max-w-full">
                <button type="button" aria-pressed={on} onClick={() => !on && onChange(i)} className={cn(card, "max-w-60", on ? "border-primary bg-primary/10" : "bg-background hover:bg-accent", setNpc && i > 0 && "pr-10")}>
                  <span className="relative grid size-11 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-sm font-bold">
                    {i + 1}
                    {f.imgurl && <span aria-hidden="true" className="absolute inset-0 bg-cover bg-top" style={{ backgroundImage: `url("${f.imgurl}")` }} />}
                  </span>
                  <span className="flex min-w-0 flex-col leading-tight">
                    <span className={cn("text-[0.6875rem] font-semibold", on ? "text-primary" : "text-muted-foreground")}>Fase {i + 1}{on && n > 1 ? " · aberta" : ""}</span>
                    <span className="truncate text-sm font-medium">{f.name || "Sem nome"}</span>
                    <span className="text-[0.6875rem] tabular-nums text-muted-foreground">Nv {f.lvl ?? 5} · {hpOf(f)} PV</span>
                  </span>
                </button>
                {setNpc && i > 0 && (
                  <button type="button" aria-label={`Excluir a fase ${i + 1}`} title="Excluir a fase" onClick={() => remove(i)} className="absolute right-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-destructive/15 hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring/50">
                    <Trash2 className="size-3.5" />
                  </button>
                )}
              </span>
            </React.Fragment>
          );
        })}
        {setNpc && n < MAX_PHASES && (
          <>
            <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground/60" />
            <button type="button" onClick={add} className={cn(card, "border-dashed text-muted-foreground hover:border-primary/60 hover:bg-accent hover:text-foreground")}>
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted"><Plus className="size-4" /></span>
              <span className="flex flex-col leading-tight">
                <span className="text-sm font-medium">Criar fase {n + 1}</span>
                <span className="text-[0.6875rem]">começa como cópia da {n > 1 ? "última" : "primeira"}</span>
              </span>
            </button>
          </>
        )}
      </div>
      {setNpc && n === 1 && <p className="m-0 text-[0.6875rem] text-muted-foreground">Para vilões que se transformam: a 0 PV, viram a próxima fase, com outra ficha e PV cheios (Livro Básico, p. 301).</p>}
      {oldTag > 0 && (
        <p className="m-0 flex items-center gap-1 text-[0.6875rem] text-muted-foreground">
          Este NPC tem a etiqueta antiga "{oldTag} fases", sem fichas montadas.
          <button type="button" onClick={() => setNpc((p) => ({ ...p, phases: 0 }))} className="inline-flex min-h-7 items-center gap-0.5 rounded px-1 font-medium text-foreground hover:bg-accent"><X className="size-3" /> Tirar</button>
        </p>
      )}
    </div>
  );
}

/** No alto da página, só quando há mais de uma fase: troca a ficha que a tela mostra. */
export default function PhaseBar({ npc, value, onChange }) {
  if (phaseCount(npc) === 1) return null;
  return (
    <section aria-label="Fases" className="tw mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-card p-2.5">
      <span className="flex items-center gap-1.5 px-1 text-sm font-semibold"><Layers className="size-4 text-primary" /> Fases</span>
      <PhaseTrack npc={npc} value={value} onChange={onChange} />
    </section>
  );
}
