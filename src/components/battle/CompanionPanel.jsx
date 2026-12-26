import React, { useEffect, useState } from "react";
import { Check, Dices, Eye, Feather, Heart, HeartCrack, LogOut, PawPrint, ShieldHalf, Sparkles, Target, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { sendAction, useMyBattle } from "@local-db/battles";
import { shareRoll } from "@local-db/groups";
import RollVerdict from "@/components/shell/RollVerdict";
import { NPC_ATTRS, attrShort, npcDie, rerollNpc, rollNpc, spellDamage } from "../../libs/combat";
import { COMPANION_CONDS, companionDice, companionHit, companionMoves, companionOf, companionState } from "../../libs/companion";
import { damageType } from "../../libs/damageTypes";
import { fabulaPoints, spendFabula } from "../../libs/fabula";
import { useTranslate } from "../../translation/translate";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { CONDITION_ICON } from "../player/playerSheet/CharacterOverview";
import CondIcon from "../player/playerSheet/CondIcon";
import { Md } from "../player/spells/TinkererParts";
import CheckForm from "./CheckForm";
import CompanionHit from "./CompanionHit";
import { HitSpot } from "./HitFx";
import SendToBattle from "./SendToBattle";
import { askFabula } from "@/components/shell/ConfirmHost";
import AnimatedStatBar from "../player/playerSheet/AnimatedStatBar";

/** Resultado da rolagem dele. Com Lado a Lado, 1 Ponto de Fabula rola de novo os dados escolhidos. */
function Result({ player, npc, last, t, onReroll }) {
  const [pick, setPick] = useState([]);
  const { move, roll, ref } = last;
  const spell = move.kind === "spell" && roll ? spellDamage(move.text, roll.high) : {};
  const damage = move.kind === "attack" ? (move.damage == null ? undefined : roll.high + move.damage) : spell.damage != null ? spell.damage + (move.plus || 0) : undefined;
  const type = move.kind === "attack" ? damageType(move.type)?.key : spell.type;
  const fp = fabulaPoints(player);
  const dice = roll && [[move.a1, roll.d1], [move.a2, roll.d2]];
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-background p-3" role="status">
      <p className="m-0 text-sm font-semibold">{npc.name}: {move.name}</p>
      {roll ? (
        <p className="m-0 flex flex-wrap items-center gap-x-1 text-sm">
          {dice.map(([a, v], i) => (
            <React.Fragment key={i}>
              {i > 0 && "+"}
              {onReroll && !roll.fumble ? <button type="button" aria-pressed={pick.includes(i)} aria-label={`Escolher o dado de ${attrShort(a)}`} onClick={() => setPick((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))} className={cn("min-h-8 rounded-lg border px-2 font-medium", pick.includes(i) ? "border-amber-500 bg-amber-500/15" : "hover:bg-muted")}>{attrShort(a)} {v}</button> : <span>{attrShort(a)} {v}</span>}
            </React.Fragment>
          ))}
          {roll.bonus ? ` + ${roll.bonus}` : ""} = <b className="text-xl tabular-nums">{roll.total}</b>
          {damage != null && <> · dano <b className="text-xl tabular-nums">{damage}</b>{type ? ` de ${damageType(type).label.toLowerCase()}` : ""}</>}
        </p>
      ) : <Md>{t(move.text)}</Md>}
      {roll && <RollVerdict key={`${ref}${roll.d1}${roll.d2}`} crit={roll.crit} fumble={roll.fumble} className="w-full" />}
      {onReroll && !roll.fumble && (
        <Button data-ripple size="sm" variant="outline" className="self-start" disabled={!pick.length || fp < 1} title="Lado a Lado: evoque um Traço do companheiro" onClick={() => (onReroll(pick), setPick([]))}><Feather /> Rolar de novo (1 PF, você tem {fp})</Button>
      )}
      {move.kind !== "check" && <SendToBattle key={`s${ref}`} player={player} action={{ ref, kind: move.kind, title: `${npc.name}: ${move.name}`, vs: move.vs, ...(roll && { total: roll.total, crit: roll.crit, fumble: roll.fumble, damage, type }) }} />}
    </div>
  );
}

/** Raízes Simbióticas: você recupera metade e o companheiro, o mesmo tanto. */
function SplitHeal({ name, onSplit }) {
  const [n, setN] = useState("");
  const half = Math.floor((Number(n) || 0) / 2);
  return (
    <form className="flex flex-wrap items-center gap-2 text-xs" onSubmit={(e) => (e.preventDefault(), onSplit(half), setN(""))}>
      <span className="min-w-32 flex-1"><b>Raízes Simbióticas:</b> ao recuperar PV, divida com {name}.</span>
      <Input inputMode="numeric" value={n} placeholder="Cura" aria-label="Quanto você recuperaria" onChange={(e) => setN(e.target.value.replace(/\D/g, "").slice(0, 3))} className="h-8 w-16 px-1 text-center" />
      <Button type="submit" size="sm" variant="outline" disabled={!half}>Dividir{half ? `: ${half} cada` : ""}</Button>
    </form>
  );
}

/**
 * Companheiro Fiel do Andarilho na luta: entrar e sair, PV, condições e ataques.
 * Ele não tem turno próprio: age com uma ação do dono. Livro Básico, Andarilho.
 */
export default function CompanionPanel({ player, setPlayer, isEditMode = true, className }) {
  const { t } = useTranslate();
  const [last, setLast] = useState(null);
  const [doing, setDoing] = useState(null); // "study" | "objective" | "check"
  const [attrs, setAttrs] = useState(["dexterity", "insight"]);
  const c = companionOf(player);
  const mine = useMyBattle(c ? player.id : null, player?.groups);
  const can = isEditMode && !!setPlayer;
  const patch = (p) => setPlayer((x) => ({ ...x, companionCombat: companionState(x, typeof p === "function" ? p(companionOf(x)) : p) }));
  // Em combate aberto, cada rodada é um turno novo dele; fora, vale até o botão Novo turno.
  const now = mine ? `${mine.battle.openedAt}:${mine.battle.round}` : "turno";
  const myTurn = !!mine && mine.battle.turn?.pc === player.id;
  const stale = can && !!c && myTurn && ((c.guard && c.guard !== now) || (c.offer && c.acted !== now));
  useEffect(() => {
    if (stale) patch({ guard: null, offer: false }); // a guarda vai até o início do seu próximo turno
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stale]);
  if (!c) return null;
  const { npc, perks } = c;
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
  const acted = !!c.acted && c.acted === now;
  const done = { acted: now, offer: perks.side };
  const share = (move, roll, again) => {
    const extra = move.damage != null ? roll.high + move.damage : undefined;
    shareRoll(player, {
      title: `${npc.name}: ${move.name}${again ? " (re-rolado com Ponto de Fabula)" : ""}`,
      dice: [{ attr: attrShort(move.a1), size: npcDie(npc, move.a1), value: roll.d1 }, { attr: attrShort(move.a2), size: npcDie(npc, move.a2), value: roll.d2 }],
      total: roll.total,
      totalLabel: { attack: "Precisão", spell: "Teste de magia" }[move.kind] || "Resultado",
      ...(extra != null && { extra: `${extra}${damageType(move.type) ? ` de ${damageType(move.type).label.toLowerCase()}` : ""}`, extraLabel: "Dano" }),
      critSuccess: roll.crit,
      critFail: roll.fumble,
    });
  };
  const use = (move, { free = false, action = true } = {}) => {
    const rolls = move.kind !== "spell" || move.offensive;
    const roll = rolls ? rollNpc(npc, move.a1, move.a2, move.bonus + c.next) : null;
    const m = free ? { ...move, name: `${move.name} (ataque livre)` } : move;
    patch((x) => ({ mp: x.mp - (move.mp || 0), ...(roll && { next: 0 }), ...(free ? { acted: now } : action ? done : {}) }));
    setLast({ move: m, roll, ref: crypto.randomUUID() });
    if (roll) share(m, roll);
  };
  const reroll = (which) => askFabula(() => {
    if (fabulaPoints(player) < 1) return;
    const roll = rerollNpc(npc, last.roll, which);
    setPlayer((p) => spendFabula(p));
    setLast({ ...last, roll });
    share(last.move, roll, true);
  }, "Para re-rolar o dado do companheiro.");
  const guard = () => {
    patch({ ...done, guard: now });
    if (mine) sendAction(mine.groupId, { ref: `pet-guard-${now}-${player.id}`, charId: player.id, name: player.name, kind: "note", title: `${npc.name} está guardando`, targets: [] }).catch((e) => toast.error(e.message));
  };
  const both = (pool, n) =>
    setPlayer((p) => ({ ...p, stats: { ...p.stats, [pool]: { ...p.stats[pool], current: Math.min(p.stats[pool].max, p.stats[pool].current + n) } }, companionCombat: companionState(p, { [pool]: companionOf(p)[pool] + n, offer: false }) }));
  const protect = () =>
    setPlayer((p) => {
      const pet = companionOf(p);
      return { ...p, stats: { ...p.stats, hp: { ...p.stats.hp, current: Math.max(0, p.stats.hp.current - pet.loss) } }, companionCombat: companionState(p, { hp: pet.hp + pet.loss, loss: 0 }) };
    });
  // Subir VIG ou VON aumenta os máximos: o que ele tem agora sobe junto.
  const chooseBoost = (key) =>
    setPlayer((p) => {
      const next = { ...p, companionBoost: key };
      const now = companionOf(next);
      return { ...next, companionCombat: companionState(next, { hp: c.hp + now.maxHp - c.maxHp, mp: c.mp + now.maxMp - c.maxMp }) };
    });
  const free = perks.roots && !acted && c.hp >= c.maxHp;
  const tool = "inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-45";
  return (
    <section aria-label="Companheiro" className={cn(box, crisis && "border-rose-500/50")}>
      <div className="flex flex-wrap items-center gap-3">
        {face}
        <div className="min-w-36 flex-1">
          <p className="m-0 flex flex-wrap items-center gap-x-1.5 text-sm font-semibold">
            {npc.name}
            {crisis && <span className="inline-flex items-center gap-0.5 text-[0.6875rem] text-rose-700 dark:text-rose-400"><HeartCrack className="size-3" /> Crise</span>}
          </p>
          {/* Mesma barra de PV da ficha: vermelha, com o coração que racha e os efeitos de quando cai. */}
          <div className="mt-1 flex min-h-7 items-center text-xs" title={c.hpLines.join(" · ")}>
            <AnimatedStatBar compact kind="hp" label="PV" icon={Heart} value={c.hp} max={c.maxHp} color="var(--aq-hp, #e11d48)" trail="color-mix(in oklab, var(--aq-hp, #e11d48) 35%, transparent)" />
          </div>
        </div>
        {can && (
          <span className="ml-auto flex items-center gap-1">
            <CompanionHit c={c} onApply={(f) => patch((x) => companionHit(x, f).patch)} />
            <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${npc.name} da luta`} title="Tirar da luta" onClick={() => patch({ on: false })}><LogOut /></Button>
          </span>
        )}
      </div>
      {can && perks.heroic && !c.boost && (
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/5 p-2 text-xs" role="group" aria-label="Atributo do Companheiro Heroico">
          <span className="min-w-32 flex-1"><b>Companheiro Heroico:</b> qual Atributo sobe um passo?</span>
          {NPC_ATTRS.map(([key, short]) => <button key={key} type="button" disabled={npc.attributes[key] >= 12} onClick={() => chooseBoost(key)} className={tool}>{short} d{npc.attributes[key]}</button>)}
        </div>
      )}
      {can && perks.ring && c.loss > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="min-w-32 flex-1"><b>Anel de Marfim:</b> {npc.name} perdeu {c.loss} PV.</span>
          <Button size="sm" variant="outline" onClick={protect}><Heart /> Perder no lugar dele</Button>
        </div>
      )}
      {can && perks.roots && !gone && <SplitHeal name={npc.name} onSplit={(n) => both("hp", n)} />}
      {gone ? (
        <p className="m-0 rounded-lg bg-muted/60 px-3 py-2 text-xs">Fugiu da cena. Volta no início da próxima com {c.crisisHp} PV (use Fim da cena).</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {acted ? <><span className="inline-flex items-center gap-1 font-semibold text-foreground"><Check className="size-3.5 text-primary" /> Já agiu neste turno</span>{can && <button type="button" className="underline-offset-2 hover:underline" onClick={() => patch({ acted: null, offer: false })}>Liberar</button>}</> : <span>Gaste uma ação sua para ele agir, uma vez por turno.</span>}
            {c.guard && <span className="inline-flex items-center gap-1 rounded-md bg-primary/12 px-1.5 py-0.5 font-semibold text-foreground"><ShieldHalf className="size-3.5 text-primary" /> Guardando{can && <button type="button" aria-label="Parar de guardar" onClick={() => patch({ guard: null })}><X className="size-3" /></button>}</span>}
            {c.next > 0 && <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-1.5 py-0.5 font-semibold text-foreground" title="Até o fim do seu próximo turno. No próximo teste dele, entra sozinho; no seu, some à mão e limpe aqui.">+{c.next} no próximo teste{can && <button type="button" aria-label="Já usei o bônus" onClick={() => patch({ next: 0 })}><X className="size-3" /></button>}</span>}
          </div>
          {can && c.offer && (
            <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-primary/40 bg-primary/5 p-2 text-xs" role="group" aria-label="Lado a Lado">
              <span className="min-w-32 flex-1"><b>Lado a Lado:</b> depois da ação dele, escolha uma.</span>
              <button type="button" className={tool} onClick={() => both("mp", 10)}>10 PM para cada</button>
              <button type="button" className={tool} onClick={() => patch({ next: c.level, offer: false })}>+{c.level} no próximo teste</button>
            </div>
          )}
          {can && (
            <div className="flex flex-wrap gap-1" role="group" aria-label={`Condições de ${npc.name}`}>
              {COMPANION_CONDS.map(([k, name]) => {
                const on = c.conds.includes(k);
                return (
                  <button key={k} type="button" aria-pressed={on} disabled={!on && !!npc.immunities?.[k]} title={npc.immunities?.[k] ? "Imune" : undefined} onClick={() => patch((x) => ({ conds: on ? x.conds.filter((y) => y !== k) : [...x.conds, k] }))} className={cn("inline-flex min-h-7 items-center gap-1 rounded-full border px-2 text-[0.6875rem] font-medium disabled:opacity-40", on ? "border-rose-500/50 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground hover:bg-muted")}>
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
                {can && free && m.kind === "attack" && <Button size="sm" variant="ghost" title="Raízes Simbióticas: no fim do seu turno, com PV cheios e sem ter agido" aria-label={`${m.name}, ataque livre de ${npc.name}`} onClick={() => use(m, { free: true })}>Livre</Button>}
                {can && <Button size="sm" variant="outline" disabled={acted || m.mp > c.mp} aria-label={`${m.name}, de ${npc.name}`} onClick={() => use(m)}>{m.kind === "attack" || m.offensive ? <Dices /> : <Sparkles />} {m.kind === "attack" ? "Atacar" : "Lançar"}</Button>}
              </li>
            ))}
          </ul>
          {can && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Outras ações de ${npc.name}`}>
              <button type="button" className={tool} disabled={acted} onClick={guard}><ShieldHalf className="size-3.5" /> Guardar</button>
              {mine?.battle.npcs.length > 0 && <button type="button" className={tool} disabled={acted} onClick={() => setDoing("study")}><Eye className="size-3.5" /> Estudar</button>}
              {mine?.battle.clocks.length > 0 && <button type="button" className={tool} disabled={acted} onClick={() => setDoing("objective")}><Target className="size-3.5" /> Objetivo</button>}
              <button type="button" className={tool} aria-expanded={doing === "check"} onClick={() => setDoing(doing === "check" ? null : "check")}><Dices className="size-3.5" /> Teste</button>
            </div>
          )}
          {can && mine && (doing === "study" || doing === "objective") && (
            <CheckForm key={doing} kind={doing} player={player} setPlayer={setPlayer} battle={mine.battle} groupId={mine.groupId.split("~")[0]} battleRef={mine.groupId} as={{ name: npc.name, dice: companionDice(npc), reroll: perks.side, bonus: c.next }} onDone={(sent) => (setDoing(null), sent && patch({ ...done, next: 0 }))} />
          )}
          {can && doing === "check" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-muted/30 p-2.5">
              {[0, 1].map((k) => <NativeSelect key={k} className="w-28" value={attrs[k]} aria-label={`Atributo ${k + 1} do teste`} onChange={(v) => setAttrs((l) => l.map((x, i) => (i === k ? v : x)))}>{NPC_ATTRS.map(([key, short]) => <option key={key} value={key}>{short} d{npcDie(npc, key)}</option>)}</NativeSelect>)}
              <Button data-ripple size="sm" className="ml-auto" onClick={() => use({ kind: "check", name: `Teste de ${attrShort(attrs[0])} + ${attrShort(attrs[1])}`, a1: attrs[0], a2: attrs[1], bonus: 0 }, { action: false })}><Dices /> Rolar</Button>
            </div>
          )}
          {last && can && <Result player={player} npc={npc} last={last} t={t} onReroll={perks.side && last.roll ? reroll : null} />}
        </>
      )}
    </section>
  );
}
