import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Clock, Crosshair, Dices, Megaphone, Minus, Plus, Sparkles, Sword, Swords, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { attrShort } from "../../../libs/combat";
import { damageType } from "../../../libs/damageTypes";
import { calcDamage, calcMagic, calcPrecision } from "../../../libs/npcs";
import { filledOf, findMoveClock, isFull, moveClock, moveKey } from "../../../libs/npcClocks";
import { TypeIcon } from "../../player/stats/types";
import { ClockPie } from "../CombatSimClocks";

const plus = (n) => (n ? ` ${n > 0 ? "+" : "−"} ${Math.abs(n)}` : "");
const Chip = ({ children }) => <span className="inline-flex items-center gap-1 rounded-md bg-muted/70 px-1.5 py-0.5 text-xs">{children}</span>;

/** Resultado da última rolagem deste NPC. */
export function RollResult({ roll, onClose, onHitPlayers, onShow }) {
  if (!roll) return null;
  return (
    <div role="status" className={cn("flex flex-wrap items-center gap-3 rounded-xl border p-3", roll.crit ? "border-emerald-500/50 bg-emerald-500/10" : roll.fumble ? "border-rose-500/50 bg-rose-500/10" : "border-primary/40 bg-primary/5")}>
      <div className="min-w-0 flex-1">
        <p className="m-0 break-words text-sm font-semibold">{roll.name}</p>
        <p className="m-0 text-xs tabular-nums text-muted-foreground">
          {attrShort(roll.a1)} {roll.d1} + {attrShort(roll.a2)} {roll.d2}{plus(roll.bonus)}
          {roll.crit && <b className="ml-1.5 text-emerald-700 dark:text-emerald-300">Sucesso crítico</b>}
          {roll.fumble && <b className="ml-1.5 text-rose-700 dark:text-rose-300">Falha crítica</b>}
        </p>
      </div>
      {roll.damage != null && (
        <p className="m-0 text-right">
          <span className="flex items-center justify-end gap-1 text-[0.6875rem] text-muted-foreground">Dano {roll.type && <TypeIcon type={roll.type} />}</span>
          <b className="text-xl tabular-nums">{roll.damage}</b>
        </p>
      )}
      <p className="m-0 text-right">
        <span className="block text-[0.6875rem] text-muted-foreground">Total</span>
        <b className="text-2xl leading-none tabular-nums">{roll.total}</b>
      </p>
      <button type="button" aria-label="Fechar resultado" onClick={onClose} className="-mr-1 grid size-7 place-items-center self-start rounded-md text-muted-foreground hover:bg-muted"><X className="size-4" /></button>
      {onShow && <Button size="sm" variant="outline" className="w-full" onClick={() => onShow(roll)}><Dices /> Mostrar a rolagem à mesa</Button>}
      {onHitPlayers && roll.vs && (
        <Button data-ripple size="sm" className="w-full" onClick={() => onHitPlayers(roll)}><Swords /> Aplicar em jogadores</Button>
      )}
    </div>
  );
}

function SpellTargets({ spell, mp, free, onCast, onCancel }) {
  const max = Math.max(1, Number(spell.maxTargets) || 1);
  return (
    <div className="mt-2 rounded-lg border bg-muted/40 p-2">
      <p className="m-0 mb-1.5 text-xs text-muted-foreground">Quantos alvos?</p>
      <div className="flex flex-wrap items-center gap-1.5">
        {Array.from({ length: max }, (_, i) => i + 1).map((n) => {
          const cost = n * (Number(spell.mp) || 0);
          return <Button key={n} size="sm" variant="outline" disabled={!free && cost > mp} onClick={() => onCast(n)}>{n} <span className="text-xs text-muted-foreground">{cost} PM</span></Button>;
        })}
        <Button size="sm" variant="ghost" onClick={onCancel}>Cancelar</Button>
      </div>
    </div>
  );
}

/** O relógio que libera um feitiço ou uma ação: começar, encher e ver quanto falta. */
function MoveClock({ it, name, clock, onStart, onFill }) {
  const { sections, round } = moveClock(it);
  if (!clock)
    return (
      <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-2.5 py-1.5 text-xs text-muted-foreground">
        <Clock className="size-4 shrink-0" />
        <span className="min-w-0 flex-1">Precisa de um relógio de {sections} cheio{round ? ` (+${round} por rodada)` : ""}.</span>
        <Button size="sm" variant="outline" aria-label={`Começar o relógio de ${name}`} onClick={onStart}><Clock /> Começar</Button>
      </div>
    );
  const n = filledOf(clock);
  const full = isFull(clock);
  return (
    <div className={cn("mt-2 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs", full ? "border-emerald-500/50 bg-emerald-500/10" : "bg-muted/40")}>
      <ClockPie sections={clock.sections} filled={n} className="size-8" label="" />
      <span role="status" className="min-w-0 flex-1 tabular-nums">
        <b className="block text-sm">{n} de {clock.sections}</b>
        <span className="text-muted-foreground">{full ? "Pronto para usar" : clock.auto?.round ? `+${clock.auto.round} por rodada` : "Enche à mão"}</span>
      </span>
      <Button size="icon-sm" variant="ghost" disabled={!n} aria-label={`Apagar uma seção do relógio de ${name}`} onClick={() => onFill(-1)}><Minus /></Button>
      <Button size="icon-sm" variant="outline" disabled={full} aria-label={`Encher uma seção do relógio de ${name}`} onClick={() => onFill(1)}><Plus /></Button>
    </div>
  );
}

/** Ataques e feitiços do NPC, cada um com o seu botão de rolar. */
/** `grid`: cards lado a lado (painel do turno), com o texto em até 3 linhas. */
export default function RollsTab({ npc, autoUseMP, autoOneTarget, onAttack, onSpell, onUse, moves, picked, onWeight, grid }) {
  const [asking, setAsking] = useState(null);
  const mp = npc.combatStats?.currentMp ?? 0;
  const items = [
    ...(npc.attacks || []).map((a, i) => ({ id: `a${i}`, a, name: a.name || "Ataque", far: a.range === "distance", at: [a.attr1, a.attr2], type: a.type, text: a.special?.join("\n\n") })),
    ...(npc.weaponattacks || []).map((a, i) => ({ id: `w${i}`, a, name: a.name || a.weapon?.name || "Ataque", far: a.weapon?.range === "distance", at: [a.weapon?.att1, a.weapon?.att2], type: a.type || a.weapon?.type, text: a.special?.join("\n\n"), weapon: true })),
    ...(npc.spells || []).map((a, i) => ({ id: `s${i}`, a, name: a.name || "Feitiço", spell: true, text: a.effect, key: moveClock(a) && moveKey(npc, "spells", a, i) })),
    // Das outras ações, só as que esperam um relógio precisam de botão.
    ...(npc.actions || []).flatMap((a, i) => (moveClock(a) ? [{ id: `c${i}`, a, name: a.name || "Ação", action: true, text: a.effect, key: moveKey(npc, "actions", a, i) }] : [])),
  ];
  const magic = calcMagic(npc);
  const weights = npc.combatStats?.routine || {};
  const cast = (x, n) => {
    setAsking(null);
    onSpell(x.a, n);
    if (x.key) moves?.reset(x.key);
  };
  if (!items.length) return <p className="m-0 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Este NPC não tem ataques nem feitiços. Use Editar para criar.</p>;
  return (
    <ul className={cn("m-0 p-0", grid ? "grid list-none grid-cols-[repeat(auto-fill,minmax(min(15rem,100%),1fr))] gap-2" : "space-y-2")}>
      {items.map((x) => {
        const off = x.spell && x.a.type === "offensive";
        const short = x.spell && autoUseMP && (Number(x.a.mp) || 0) > mp;
        const one = (Number(x.a.maxTargets) || 1) === 1;
        const clock = x.key && moves ? findMoveClock(moves.clocks, x.key) : null;
        const waiting = !!x.key && !!moves && !isFull(clock);
        const Icon = x.action ? Megaphone : x.spell ? (off ? Zap : Sparkles) : x.far ? Crosshair : Sword;
        return (
          <li key={x.id} aria-current={picked === x.id || undefined} className={cn("rounded-xl border bg-background/60 p-3", picked === x.id && "border-primary ring-2 ring-primary/40")}>
            <div className="flex items-start gap-2.5">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-lg", off ? "bg-rose-500/15 text-rose-700 dark:text-rose-400" : "bg-primary/15 text-primary")} title={x.action ? "Ação" : x.spell ? (off ? "Feitiço ofensivo" : "Feitiço") : x.far ? "À distância" : "Corpo a corpo"}><Icon className="size-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="m-0 break-words text-sm font-semibold">{x.name}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {x.action && <Chip>Ação</Chip>}
                  {!x.spell && !x.action && <Chip>【{attrShort(x.at[0])} + {attrShort(x.at[1])}】{plus(calcPrecision(x.a, npc))}</Chip>}
                  {!x.spell && !x.action && x.type !== "nodmg" && <Chip>RA + {calcDamage(x.a, npc)} <TypeIcon type={x.type} /> {damageType(x.type)?.label}</Chip>}
                  {off && <Chip>【{attrShort(x.a.attr1)} + {attrShort(x.a.attr2)}】{plus(magic)}</Chip>}
                  {x.spell && <Chip><b>{Number(x.a.mp) || 0} PM</b>{one ? "" : ` por alvo, até ${x.a.maxTargets}`}</Chip>}
                  {x.spell && x.a.target && <Chip>{x.a.target}</Chip>}
                  {x.spell && x.a.duration && <Chip>{x.a.duration}</Chip>}
                  {onWeight && (
                    <button type="button" title="Chance na sugestão: toque para mudar (0 a 3)" aria-label={`Peso de ${x.name}: ${weights[x.id] ?? 1}`} onClick={() => onWeight({ ...weights, [x.id]: ((weights[x.id] ?? 1) + 1) % 4 })} className={cn("rounded-md border border-dashed px-1.5 py-0.5 text-xs font-medium", (weights[x.id] ?? 1) ? "text-primary" : "text-muted-foreground line-through")}>
                      peso {weights[x.id] ?? 1}
                    </button>
                  )}
                </div>
              </div>
              <Button size="sm" disabled={short || waiting} title={waiting ? "O relógio ainda não encheu" : short ? "PM insuficientes" : undefined} aria-label={`${x.action ? "Usar" : x.spell ? "Lançar" : "Rolar"} ${x.name}`} onClick={() => (x.action ? (onUse(x.a), moves?.reset(x.key)) : !x.spell ? onAttack(x.a, x) : one && (autoOneTarget || !off) ? cast(x, 1) : setAsking(asking === x.id ? null : x.id))}>
                {x.action ? <Megaphone /> : x.spell ? <Sparkles /> : <Dices />} {x.action ? "Usar" : x.spell ? "Lançar" : "Rolar"}
              </Button>
            </div>
            {x.text?.trim() && <div className={cn("mt-2 text-sm text-muted-foreground [&_p]:m-0 [&_strong]:text-foreground", grid && "line-clamp-3")} title={grid ? x.text : undefined}><ReactMarkdown>{x.text}</ReactMarkdown></div>}
            {x.key && moves && <MoveClock it={x.a} name={x.name} clock={clock} onStart={() => moves.start(npc, x.key, x.a)} onFill={(n) => moves.fill(x.key, n)} />}
            {asking === x.id && <SpellTargets spell={x.a} mp={mp} free={!autoUseMP} onCast={(n) => cast(x, n)} onCancel={() => setAsking(null)} />}
          </li>
        );
      })}
    </ul>
  );
}
