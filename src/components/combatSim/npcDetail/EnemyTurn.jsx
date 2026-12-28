import React, { useEffect, useState } from "react";
import { Crosshair, ListOrdered, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { npcOptions, pickAction, pickTargets } from "../../../libs/enemyTurn";
import { Stepper } from "../../npc/forms/NpcBasicsForm";
import RoutineEditor from "../../npc/RoutineEditor";

const Toggle = ({ on, onClick, icon: Icon, children }) => (
  <button type="button" role="switch" aria-checked={on} onClick={onClick} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/12 text-foreground" : "text-muted-foreground hover:bg-muted")}>
    <Icon className="size-3.5" /> {children}
  </button>
);

/**
 * Ajuda opcional do turno do inimigo, desligada por padrão.
 * targets: personagens em pé [{ id, name }]; sem jogadores no encontro, sorteia números.
 */
export default function EnemyTurn({ npc, settings: s, onSetting, targets, total, onPicked, onTargets, onLog, clocks, onSteps }) {
  const [count, setCount] = useState(1);
  const [players, setPlayers] = useState(4);
  const [out, setOut] = useState([]); // fora do sorteio desta vez
  const [drawn, setDrawn] = useState(null);
  const [action, setAction] = useState(null);
  useEffect(() => {
    setDrawn(null);
    setAction(null);
    setOut([]);
    setCount(1);
  }, [npc.combatId]);
  const [planning, setPlanning] = useState(false);
  const numbered = !total;
  const pool = numbered ? Array.from({ length: players }, (_, i) => ({ id: String(i + 1), name: `Jogador ${i + 1}` })) : targets.filter((t) => !out.includes(t.id));
  const drawTargets = () => {
    const list = pickTargets(pool, Math.min(count, pool.length));
    setDrawn({ n: (drawn?.n || 0) + 1, list });
    onTargets(numbered ? [] : list.map((t) => t.id));
    if (list.length) onLog(`Alvo de ${npc.name} sorteado: ${list.map((t) => t.name).join(", ")}`);
  };
  const drawAction = () => {
    const a = pickAction(npcOptions(npc, s, clocks));
    setAction({ n: (action?.n || 0) + 1, name: a?.name });
    onPicked(a?.id || null);
  };
  return (
    <section aria-label="Ajuda do turno" className="mb-2 space-y-2">
      <div className="flex flex-wrap gap-1.5">
        <Toggle on={s.enemyTarget} icon={Crosshair} onClick={() => onSetting("enemyTarget", !s.enemyTarget)}>Sortear alvo</Toggle>
        <Toggle on={s.enemyRoutine} icon={WandSparkles} onClick={() => { onSetting("enemyRoutine", !s.enemyRoutine); onPicked(null); setAction(null); }}>Sugerir ação</Toggle>
        {onSteps && <Toggle on={planning} icon={ListOrdered} onClick={() => setPlanning(!planning)}>Rotina fixa</Toggle>}
      </div>
      {planning && onSteps && (
        <div className="space-y-2 rounded-xl border bg-muted/30 p-2.5">
          <p className="m-0 text-xs text-muted-foreground">Toque para pôr no fim, arraste para ordenar. Vale só neste combate; a rotina do NPC se monta no editor.</p>
          <RoutineEditor compact npc={npc} value={npc.combatStats?.steps ?? npc.routine} onChange={(steps) => onSteps(steps)} />
        </div>
      )}
      {s.enemyRoutine && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 p-2.5">
          <span className="min-w-0 flex-1 text-sm">{action ? action.name ? <>Usa <b key={action.n} className="aq-pop inline-block">{action.name}</b></> : "Nada disponível. Confira os PM e os pesos." : <span className="text-xs text-muted-foreground">O peso ao lado de cada ação diz a chance. 0 tira do sorteio.</span>}</span>
          <Button size="sm" variant="outline" onClick={drawAction}><WandSparkles /> {action ? "Outra" : "Sugerir"}</Button>
        </div>
      )}
      {s.enemyTarget && (
        <div className="space-y-2 rounded-xl border bg-muted/30 p-2.5">
          {numbered ? (
            <label className="flex items-center justify-between gap-2 text-xs text-muted-foreground">Sem jogadores no encontro: quantos estão na luta? <Stepper className="w-24 shrink-0" label="jogadores na luta" value={players} min={1} max={12} onChange={setPlayers} /></label>
          ) : targets.length ? (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quem pode ser sorteado">
              {targets.map((t) => {
                const on = !out.includes(t.id);
                return <button key={t.id} type="button" aria-pressed={on} title={on ? "Tirar do sorteio" : "Voltar ao sorteio"} onClick={() => setOut(on ? [...out, t.id] : out.filter((x) => x !== t.id))} className={cn("min-h-8 rounded-lg border px-2 text-xs font-medium", on ? "bg-background" : "border-dashed text-muted-foreground line-through opacity-60")}>{t.name}</button>;
              })}
            </div>
          ) : <p className="m-0 text-xs text-muted-foreground">Todos os personagens caíram.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">Alvos <Stepper className="w-24" label="quantos alvos" value={count} min={1} max={Math.max(1, numbered ? players : targets.length)} onChange={setCount} /></span>
            <Button data-ripple size="sm" className="ml-auto" disabled={!pool.length} onClick={drawTargets}><Crosshair /> Sortear</Button>
          </div>
          {drawn && <p role="status" className="m-0 text-sm">Alvo: <b key={drawn.n} className="aq-pop inline-block text-primary">{drawn.list.map((t) => t.name).join(", ")}</b></p>}
        </div>
      )}
    </section>
  );
}
