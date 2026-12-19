import React, { useState } from "react";
import { Dices, Heart, HeartCrack, LogOut, Minus, PawPrint, Plus, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { shareRoll } from "@local-db/groups";
import RollVerdict from "@/components/shell/RollVerdict";
import { attrShort, npcDie, rollNpc, spellDamage } from "../../libs/combat";
import { COMPANION_CONDS, companionMoves, companionOf, companionState } from "../../libs/companion";
import { damageType } from "../../libs/damageTypes";
import { useTranslate } from "../../translation/translate";
import { CONDITION_ICON } from "../player/playerSheet/CharacterOverview";
import CondIcon from "../player/playerSheet/CondIcon";
import { Md } from "../player/spells/TinkererParts";
import { HitSpot, TrailFill } from "./HitFx";
import SendToBattle from "./SendToBattle";

/** Dano e cura digitados, para os PV do companheiro. */
export function HpStepper({ name, onChange }) {
  const [n, setN] = useState("");
  const value = Number(n) || 0;
  const go = (sign) => {
    onChange(sign * value);
    setN("");
  };
  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <Button type="button" size="icon-sm" variant="outline" disabled={!value} aria-label={`Dano em ${name}`} title="Dano" onClick={() => go(-1)} className="text-rose-600 dark:text-rose-400"><Minus /></Button>
      <Input inputMode="numeric" value={n} placeholder="PV" aria-label={`Quantos PV de ${name}`} onChange={(e) => setN(e.target.value.replace(/\D/g, "").slice(0, 3))} className="h-8 w-14 px-1 text-center text-sm font-semibold tabular-nums" />
      <Button type="button" size="icon-sm" variant="outline" disabled={!value} aria-label={`Curar ${name}`} title="Cura" onClick={() => go(1)} className="text-emerald-600 dark:text-emerald-400"><Plus /></Button>
    </span>
  );
}

function Result({ player, npc, last, t }) {
  const { move, roll, ref } = last;
  const damage = move.kind === "attack" ? (move.damage == null ? undefined : roll.high + move.damage) : roll ? spellDamage(move.text, roll.high).damage : undefined;
  const type = move.kind === "attack" ? damageType(move.type)?.key : roll ? spellDamage(move.text, roll.high).type : undefined;
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-background p-3" role="status">
      <p className="m-0 text-sm font-semibold">{npc.name}: {move.name}</p>
      {roll ? (
        <p className="m-0 text-sm">
          {attrShort(move.a1)} {roll.d1} + {attrShort(move.a2)} {roll.d2}{move.bonus ? ` + ${move.bonus}` : ""} = <b className="text-xl tabular-nums">{roll.total}</b>
          {damage != null && <> · dano <b className="text-xl tabular-nums">{damage}</b>{type ? ` de ${damageType(type).label.toLowerCase()}` : ""}</>}
        </p>
      ) : <Md>{t(move.text)}</Md>}
      {roll && <RollVerdict key={ref} crit={roll.crit} fumble={roll.fumble} className="w-full" />}
      <SendToBattle key={`s${ref}`} player={player} action={{ ref, kind: move.kind, title: `${npc.name}: ${move.name}`, vs: move.vs, ...(roll && { total: roll.total, crit: roll.crit, fumble: roll.fumble, damage, type }) }} />
    </div>
  );
}

/**
 * Companheiro Fiel do Andarilho na luta: entrar e sair, PV, condições e ataques.
 * Ele não tem turno próprio: age com uma ação do dono. Livro Básico, Andarilho.
 */
export default function CompanionPanel({ player, setPlayer, isEditMode = true, className }) {
  const { t } = useTranslate();
  const [last, setLast] = useState(null);
  const c = companionOf(player);
  if (!c) return null;
  const can = isEditMode && !!setPlayer;
  const { npc } = c;
  const patch = (p) => setPlayer((x) => ({ ...x, companionCombat: companionState(x, typeof p === "function" ? p(companionOf(x)) : p) }));
  const box = cn("tw flex flex-col gap-2.5 rounded-2xl border bg-card p-3 text-card-foreground", className);
  const face = (
    <HitSpot value={c.on ? c.hp : null} className="size-12">
      <span className="relative block size-full overflow-hidden rounded-xl bg-muted">
        {npc.imgurl ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${npc.imgurl}")` }} /> : <span className="grid size-full place-items-center text-muted-foreground"><PawPrint className="size-5" /></span>}
      </span>
    </HitSpot>
  );
  if (!c.on) {
    if (!can) return null;
    return (
      <section aria-label="Companheiro" className={cn(box, "flex-row flex-wrap items-center border-dashed")}>
        {face}
        <div className="min-w-36 flex-1">
          <p className="m-0 break-words text-sm font-semibold">{npc.name}</p>
          <p className="m-0 text-xs text-muted-foreground">Companheiro fiel · fora da luta</p>
        </div>
        <Button size="sm" className="ml-auto" onClick={() => patch({ on: true })}><PawPrint /> Trazer para a luta</Button>
      </section>
    );
  }
  const gone = c.hp <= 0;
  const crisis = !gone && c.hp <= c.crisisHp;
  const use = (move) => {
    const roll = move.kind === "attack" || move.offensive ? rollNpc(npc, move.a1, move.a2, move.bonus) : null;
    if (move.mp) patch((now) => ({ mp: now.mp - move.mp }));
    setLast({ move, roll, ref: crypto.randomUUID() });
    if (roll)
      shareRoll(player, {
        title: `${npc.name}: ${move.name}`,
        dice: [{ attr: attrShort(move.a1), size: npcDie(npc, move.a1), value: roll.d1 }, { attr: attrShort(move.a2), size: npcDie(npc, move.a2), value: roll.d2 }],
        total: roll.total,
        totalLabel: move.kind === "attack" ? "Precisão" : "Teste de magia",
        ...(move.damage != null && { extra: `${roll.high + move.damage}${damageType(move.type) ? ` de ${damageType(move.type).label.toLowerCase()}` : ""}`, extraLabel: "Dano" }),
        critSuccess: roll.crit,
        critFail: roll.fumble,
      });
  };
  return (
    <section aria-label="Companheiro" className={cn(box, crisis && "border-rose-500/50")}>
      <div className="flex flex-wrap items-center gap-3">
        {face}
        <div className="min-w-36 flex-1">
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-sm font-semibold">
            {npc.name}
            {crisis && <span className="inline-flex items-center gap-0.5 text-[11px] text-rose-600 dark:text-rose-400"><HeartCrack className="size-3" /> Crise</span>}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-xs" title="PV do companheiro">
            <Heart className="size-3.5 shrink-0 text-rose-600" />
            <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted"><TrailFill pct={(c.hp / c.maxHp) * 100} color={crisis || gone ? "#e11d48" : "#16a34a"} /></span>
            <b className="tabular-nums">{c.hp}<span className="font-normal text-muted-foreground">/{c.maxHp}</span></b>
          </div>
        </div>
        {can && (
          <span className="ml-auto flex items-center gap-1">
            <HpStepper name={npc.name} onChange={(d) => patch((now) => ({ hp: now.hp + d }))} />
            <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${npc.name} da luta`} title="Tirar da luta" onClick={() => patch({ on: false })}><LogOut /></Button>
          </span>
        )}
      </div>
      {gone ? (
        <p className="m-0 rounded-lg bg-muted/60 px-3 py-2 text-xs">Fugiu da cena. Volta no início da próxima com {c.crisisHp} PV (use Fim da cena).</p>
      ) : (
        <>
          <p className="m-0 text-xs text-muted-foreground">Sem turno próprio: gaste uma ação sua para ele agir, uma vez por turno.</p>
          {can && (
            <div className="flex flex-wrap gap-1" role="group" aria-label={`Condições de ${npc.name}`}>
              {COMPANION_CONDS.map(([k, name]) => {
                const on = c.conds.includes(k);
                return (
                  <button key={k} type="button" aria-pressed={on} onClick={() => patch((now) => ({ conds: on ? now.conds.filter((x) => x !== k) : [...now.conds, k] }))} className={cn("inline-flex min-h-7 items-center gap-1 rounded-full border px-2 text-[11px] font-medium", on ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground hover:bg-muted")}>
                    <CondIcon icon={CONDITION_ICON[k]} cond={k} on={on} className="size-3" /> {name}
                  </button>
                );
              })}
            </div>
          )}
          <ul className="m-0 flex flex-col gap-1.5 p-0">
            {companionMoves(c).map((m, i) => (
              <li key={i} className="flex list-none flex-wrap items-center gap-2 rounded-xl border bg-background/60 px-3 py-1.5">
                <span className="min-w-32 flex-1">
                  <span className="block break-words text-sm font-semibold">{m.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {m.kind === "attack"
                      ? `${attrShort(m.a1)} + ${attrShort(m.a2)}${m.bonus ? ` + ${m.bonus}` : ""}${m.damage != null ? ` · RA + ${m.damage} ${damageType(m.type)?.label.toLowerCase() || ""}` : ""} · ${m.far ? "à distância" : "corpo a corpo"}`
                      : `Feitiço · ${m.mp} PM (tem ${c.mp})`}
                  </span>
                  {m.kind === "attack" && m.text && <Md className="text-xs">{m.text}</Md>}
                </span>
                {can && <Button size="sm" variant="outline" disabled={m.mp > c.mp} aria-label={`${m.name}, de ${npc.name}`} onClick={() => use(m)}>{m.kind === "attack" || m.offensive ? <Dices /> : <Sparkles />} {m.kind === "attack" ? "Atacar" : "Lançar"}</Button>}
              </li>
            ))}
          </ul>
          {last && can && <Result player={player} npc={npc} last={last} t={t} />}
        </>
      )}
    </section>
  );
}
