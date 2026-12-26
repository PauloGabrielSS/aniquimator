import React from "react";
import SpringFill from "@/components/shell/SpringFill";
import { Crown, Droplet, Heart, HeartCrack, Layers, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NPC_STATUS } from "../../../libs/combat";
import { calcHP, calcMP } from "../../../libs/npcs";
import { hasNextPhase, phaseCount } from "../../../libs/npcPhases";
import CondIcon from "../../player/playerSheet/CondIcon";
import { CONDITION_ICON } from "../../player/playerSheet/CharacterOverview";

function Bar({ icon: Icon, label, now, max, color, alert, onClick, action }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (now / max) * 100)) : 0;
  return (
    <div className={cn("rounded-xl border bg-background/60 p-3", alert && "border-rose-500/50 bg-rose-500/5")}>
      <div className="flex items-center gap-2">
        <Icon className="size-4 shrink-0" style={{ color }} />
        <span className="text-sm font-semibold">{label}</span>
        {alert && <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 dark:text-rose-400"><HeartCrack className="size-3.5" /> {alert}</span>}
        <span className="ml-auto text-lg font-bold tabular-nums">{now}<span className="text-sm font-normal text-muted-foreground">/{max}</span></span>
      </div>
      <div className="my-2 h-2.5 overflow-hidden rounded-full bg-muted"><SpringFill as="div" pct={pct} color={color} /></div>
      <Button size="sm" variant="outline" className="w-full" onClick={onClick}>{action}</Button>
    </div>
  );
}

/** PV, PM, condições e Pontos Ultima do NPC. */
export default function StatsTab({ npc, onStat, onStatus, onUltima, onPhase }) {
  const maxHp = calcHP(npc);
  const maxMp = calcMP(npc);
  const hp = npc.combatStats?.currentHp ?? maxHp;
  const mp = npc.combatStats?.currentMp ?? maxMp;
  const crisis = hp <= Math.floor(maxHp / 2);
  const on = npc.combatStats?.statusEffects || [];
  const ultima = npc.combatStats?.ultima;
  const phases = phaseCount(npc);
  const phase = npc.phaseAt || 0;
  return (
    <div className="space-y-3">
      {phases > 1 && (
        <div className={cn("flex flex-col gap-2 rounded-xl border p-3", hp <= 0 && hasNextPhase(npc) ? "border-violet-500/60 bg-violet-500/10" : "bg-background/60")}>
          <div className="flex items-center gap-2">
            <Layers className="size-4 text-violet-700 dark:text-violet-400" />
            <span className="flex-1 text-sm font-semibold">Fase {phase + 1} de {phases}</span>
            {onPhase && (
              <div role="group" aria-label="Trocar de fase" className="flex gap-1">
                {Array.from({ length: phases }, (_, i) => (
                  <button key={i} type="button" aria-pressed={i === phase} aria-label={`Fase ${i + 1}`} onClick={() => onPhase(i)} className={cn("size-8 rounded-lg border text-sm font-semibold tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring", i === phase ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50", i === phase + 1 && hp <= 0 && "aq-spin-border border-transparent")}>{i + 1}</button>
                ))}
              </div>
            )}
          </div>
          <p className="m-0 text-xs text-muted-foreground">
            {hasNextPhase(npc) ? "Na próxima fase ele vira uma criatura nova: PV e PM cheios, sem condições, e pode ser estudado de novo. Entre uma e outra, o livro sugere dar uma rodada livre aos jogadores." : "Última fase: aqui ele pode ser derrotado."}
          </p>
        </div>
      )}
      <Bar icon={Heart} label="PV" now={hp} max={maxHp} color={"var(--aq-hp, #e11d48)"} alert={hp <= 0 ? "Caído" : crisis ? "Em crise" : ""} onClick={() => onStat("HP", npc)} action="Dano ou cura" />
      <Bar icon={Droplet} label="PM" now={mp} max={maxMp} color={"var(--aq-mp, #0284c7)"} onClick={() => onStat("MP", npc)} action="Gastar ou recuperar" />
      <div className="space-y-1.5">
        <p className="m-0 text-xs font-medium text-muted-foreground">Condições</p>
        <div className="grid grid-cols-2 gap-1.5">
          {NPC_STATUS.map(([key, name]) => {
            const Icon = CONDITION_ICON[key.toLowerCase()];
            const active = on.includes(key);
            const immune = npc.immunities?.[key.toLowerCase()];
            return (
              <button key={key} type="button" aria-pressed={active} onClick={() => onStatus(npc, key)} title={immune ? `${npc.name} é imune a esta condição` : undefined} className={cn("flex min-h-10 items-center gap-2 rounded-xl border px-3 text-left text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", active ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground hover:bg-muted hover:text-foreground", immune && !active && "border-dashed opacity-60")}>
                <CondIcon icon={Icon} cond={key} on={active} className="size-4" /> <span className="min-w-0 flex-1">{name}</span>
                {immune && <span className="text-[0.625rem] font-semibold">Imune</span>}
              </button>
            );
          })}
        </div>
      </div>
      {npc.villain && ultima !== undefined && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/5 p-3">
          <Crown className="size-4 text-amber-500" />
          <span className="flex-1 text-sm font-semibold">Pontos Ultima</span>
          <Button size="icon-sm" variant="outline" disabled={ultima <= 0} aria-label="Gastar 1 Ponto Ultima" onClick={() => onUltima(-1)}><Minus /></Button>
          <b className="w-8 text-center text-lg tabular-nums">{ultima}</b>
          <Button size="icon-sm" variant="outline" disabled={ultima >= 30} aria-label="Devolver 1 Ponto Ultima" onClick={() => onUltima(1)}><Plus /></Button>
        </div>
      )}
    </div>
  );
}
