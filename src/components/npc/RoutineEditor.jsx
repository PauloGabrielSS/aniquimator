import React, { useRef } from "react";
import { ListOrdered, Megaphone, Plus, Sparkles, Sword, X } from "lucide-react";
import { Reorder } from "motion/react";
import { cn } from "@/lib/utils";
import { MAX_STEPS, routineMoves } from "../../libs/npcRoutine";

export const STEP_ICON = { attacks: Sword, weaponattacks: Sword, spells: Sparkles, actions: Megaphone };

/** Rotina fixa: toque numa ação para pôr no fim da sequência, arraste para mudar a ordem. */
export default function RoutineEditor({ npc, value, onChange, compact = false }) {
  const moves = routineMoves(npc);
  const byKey = new Map(moves.map((m) => [m.key, m]));
  const keys = (Array.isArray(value) ? value : []).filter((k) => byKey.has(k)).slice(0, MAX_STEPS);
  // A mesma ação pode repetir: cada passo ganha uma chave que acompanha o arraste.
  const ids = useRef({ keys: [], ids: [], n: 0 });
  if (ids.current.keys.join() !== keys.join()) {
    const old = ids.current;
    const free = old.keys.map((k, i) => ({ k, id: old.ids[i] }));
    ids.current = { n: old.n, keys, ids: keys.map((k) => { const at = free.findIndex((x) => x.k === k); return at >= 0 ? free.splice(at, 1)[0].id : `p${old.n++}`; }) };
    ids.current.n = old.n;
  }
  const steps = keys.map((k, i) => ({ id: ids.current.ids[i], k }));
  const save = (list) => {
    ids.current = { ...ids.current, keys: list.map((x) => x.k), ids: list.map((x) => x.id) };
    onChange(list.map((x) => x.k));
  };
  const order = steps.map((x) => x.id);
  return (
    <div className="space-y-2">
      {!compact && (
        <div className="flex items-start gap-2">
          <ListOrdered className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="m-0 text-xs text-muted-foreground"><b className="block text-sm text-foreground">Rotina fixa</b>Boa para chefes: no combate, ele repete as ações nesta ordem e a próxima fica destacada.</p>
        </div>
      )}
      {steps.length > 0 && (
        <Reorder.Group as="ol" axis="x" values={order} onReorder={(next) => save(next.map((id) => steps.find((x) => x.id === id)))} className="m-0 flex list-none gap-1.5 overflow-x-auto p-0 pb-1">
          {steps.map((x, i) => {
            const m = byKey.get(x.k);
            const Icon = STEP_ICON[m.list];
            return (
              <Reorder.Item key={x.id} value={x.id} className="flex min-h-10 shrink-0 cursor-grab touch-none select-none items-center gap-1.5 rounded-lg border bg-background pl-2.5 pr-1 text-xs font-medium active:cursor-grabbing">
                <span className="tabular-nums text-muted-foreground">{i + 1}</span>
                <Icon className="size-3.5 text-primary" />
                <span className="max-w-36 truncate">{m.name}</span>
                <button type="button" aria-label={`Tirar o passo ${i + 1}, ${m.name}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => save(steps.filter((s) => s.id !== x.id))} className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-accent hover:text-foreground"><X className="size-3.5" /></button>
              </Reorder.Item>
            );
          })}
        </Reorder.Group>
      )}
      {moves.length ? (
        <div role="group" aria-label="Ações para a rotina" className="flex flex-wrap gap-1.5">
          {moves.map((m) => {
            const Icon = STEP_ICON[m.list];
            return (
              <button key={m.id} type="button" disabled={steps.length >= MAX_STEPS} onClick={() => onChange([...keys, m.key])} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-full border border-dashed px-2.5 text-xs text-muted-foreground outline-none transition-transform hover:border-solid hover:bg-accent hover:text-foreground active:scale-95 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40")}>
                <Plus className="size-3" /> <Icon className="size-3.5" /> {m.name}
              </button>
            );
          })}
        </div>
      ) : (
        <p className="m-0 text-xs text-muted-foreground">Crie ataques, magias ou ações para montar a rotina.</p>
      )}
    </div>
  );
}
