// Painel "Turno atual" do mestre: quem está agindo em destaque e tudo o que o
// turno pede no mesmo lugar. Vez de um NPC: ações dele, alvos, sortear e mandar
// o golpe. Vez de um jogador: os pedidos dele e os adversários com Dano/Cura.
// Ninguém na vez: quem pode agir agora, para dar a vez com um toque.
import React, { useEffect, useState } from "react";
import { Crosshair, Droplet, Hand, HeartPulse, RotateCcw, ScrollText, SkipForward, Swords, WandSparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { groupName, groupOf, npcLabel, statusName } from "../../libs/combat";
import { calcHP, calcMP } from "../../libs/npcs";
import { npcOptions, pickAction, pickTargets } from "../../libs/enemyTurn";
import RollsTab, { RollResult } from "./npcDetail/RollsTab";
import useNpcRolls from "./npcDetail/useNpcRolls";
import { firestore } from "../../firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";

function Face({ img, name, className, down }) {
  return (
    <span className={cn("relative grid shrink-0 place-items-center overflow-hidden rounded-2xl bg-muted text-sm font-bold text-muted-foreground", className)}>
      {img ? <span className={cn("absolute inset-0 bg-cover bg-center", down && "grayscale")} style={{ backgroundImage: `url("${img}")` }} /> : (name || "?").slice(0, 2).toUpperCase()}
    </span>
  );
}

function Bar({ label, now, max, tone }) {
  const pct = max ? Math.max(0, Math.min(100, (now / max) * 100)) : 0;
  return (
    <span className="flex min-w-32 flex-1 items-center gap-1.5 text-xs">
      <b className="w-6 font-semibold text-muted-foreground">{label}</b>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><span className={cn("block h-full rounded-full", tone)} style={{ width: `${pct}%` }} /></span>
      <span className="w-14 text-right tabular-nums">{now}/{max}</span>
    </span>
  );
}

function Section({ title, actions, children }) {
  return (
    <section className="flex min-w-0 flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="m-0 text-sm font-semibold">{title}</h3>
        <span className="ml-auto flex flex-wrap items-center gap-1.5">{actions}</span>
      </div>
      {children}
    </section>
  );
}

/** Cabeçalho do turno: rosto grande, nome, estado e os botões de passar a vez. */
function Hero({ side, img, name, label, children, buttons, onSkip, onNext }) {
  return (
    <div className={cn("flex flex-col gap-3 rounded-2xl border-2 p-3", side === "pc" ? "border-sky-600/60 bg-sky-500/5" : "border-rose-600/60 bg-rose-500/5")}>
      <div className="flex flex-wrap items-start gap-3">
        <Face img={img} name={name} className="size-16" />
        <div className="min-w-48 flex-1">
          <span className={cn("block text-xs font-semibold", side === "pc" ? "text-sky-800 dark:text-sky-300" : "text-rose-800 dark:text-rose-300")}>{label}</span>
          <h2 className="m-0 break-words text-xl font-bold leading-tight sm:text-2xl">{name}</h2>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">{children}</div>
        </div>
        {onNext && (
          <div className="flex flex-wrap items-center gap-2">
            {onSkip && <Button data-ripple variant="outline" onClick={onSkip}><SkipForward /> Pular</Button>}
            <Button onClick={onNext}>Encerrar turno</Button>
          </div>
        )}
      </div>
      {buttons && <div className="flex flex-wrap gap-1.5">{buttons}</div>}
    </div>
  );
}

function Conds({ list }) {
  if (!list?.length) return null;
  return <span className="flex flex-wrap gap-1">{list.map((c) => <span key={c} className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-medium">{statusName(c)}</span>)}</span>;
}

/** Vez de um NPC: as ações dele em cards, os alvos e o resultado com "Aplicar em jogadores". */
function NpcTurn({ npc, props: p }) {
  const { settings: s, targets, states, onPatchNpc, onHit } = p;
  const rolls = useNpcRolls({ npc, settings: s, addLog: p.addLog, onPatch: (patch) => onPatchNpc(npc.combatId, patch), onTurn: p.onTurnMark, openLogs: p.openLogs, isMobile: p.isMobile });
  const [picked, setPicked] = useState(null);
  const [aimed, setAimed] = useState([]);
  useEffect(() => {
    setPicked(null);
    setAimed([]);
  }, [npc.combatId]);
  const turns = npc.combatStats?.turns || [];
  const used = turns.filter(Boolean).length;
  const hp = npc.combatStats?.currentHp ?? calcHP(npc);
  const mp = npc.combatStats?.currentMp ?? calcMP(npc);
  const toggle = (id) => setAimed((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));
  const draw = () => {
    const list = pickTargets(targets, 1);
    setAimed(list.map((t) => t.id));
    if (list.length) p.addLog(`Alvo de ${npc.name} sorteado: ${list.map((t) => t.name).join(", ")}`);
  };
  const suggest = () => setPicked(pickAction(npcOptions(npc, s, p.moves?.clocks))?.id || null);
  return (
    <div className="flex flex-col gap-4">
      <Hero
        side="npc"
        img={npc.imgurl}
        name={npcLabel(npc)}
        label={`Turno atual · ${groupName(p.enc, groupOf(p.enc, { npc: npc.combatId }))}${turns.length > 1 ? ` · ${Math.min(used + 1, turns.length)}º turno de ${turns.length}` : ""}`}
        onSkip={p.onSkip}
        onNext={p.onNext}
        buttons={
          <>
            <Button size="sm" variant="outline" onClick={() => p.onStat("HP", npc)}><HeartPulse /> Dano ou cura</Button>
            <Button size="sm" variant="outline" onClick={() => p.onStat("MP", npc)}><Droplet /> PM</Button>
            <Button size="sm" variant="ghost" onClick={() => p.onOpenNpc(npc.combatId)}><ScrollText /> Ficha completa</Button>
          </>
        }
      >
        <Bar label="PV" now={hp} max={calcHP(npc)} tone="bg-rose-600" />
        <Bar label="PM" now={mp} max={calcMP(npc)} tone="bg-sky-600" />
        <Conds list={npc.combatStats?.statusEffects} />
      </Hero>

      <Section title="Alvo" actions={<Button data-ripple size="sm" variant="ghost" disabled={!targets.length} onClick={draw}><Crosshair /> Sortear alvo</Button>}>
        {targets.length ? (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Alvos do golpe">
            {targets.map((t) => {
              const v = states[t.id.split(":")[0]]?.v;
              const on = aimed.includes(t.id);
              return (
                <button key={t.id} type="button" aria-pressed={on} onClick={() => toggle(t.id)} className={cn("flex min-h-11 items-center gap-2 rounded-xl border px-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-sky-600 bg-sky-500/10 font-semibold" : "bg-background hover:bg-accent")}>
                  {t.name}
                  {v?.hp && !t.id.includes(":") && <span className="text-xs font-normal tabular-nums text-muted-foreground">PV {v.hp[0]}/{v.hp[1]}</span>}
                </button>
              );
            })}
          </div>
        ) : (
          <p className="m-0 text-xs text-muted-foreground">Nenhum personagem em pé no combate.</p>
        )}
        <RollResult
          roll={rolls.last}
          onClose={() => rolls.setLast(null)}
          onHitPlayers={onHit && ((r) => onHit({ preset: { from: `${npc.combatStats?.anon || npc.name}: ${r.name}`, total: r.total, crit: r.crit, fumble: r.fumble, damage: r.damage, type: r.type, vs: r.vs, ids: aimed } }))}
        />
        {!rolls.last && <p className="m-0 text-xs text-muted-foreground">Marque o alvo e role uma ação abaixo. Com o combate aberto para a mesa, o resultado vai direto para os alvos marcados, que aceitam no aparelho deles.</p>}
      </Section>
      <Section title="Ações" actions={<Button size="sm" variant="ghost" onClick={suggest}><WandSparkles /> {picked ? "Sugerir outra" : "Sugerir ação"}</Button>}>
        <RollsTab key={npc.combatId} grid npc={npc} autoUseMP={s.autoUseMP} autoOneTarget={s.autoRollSpellOneTarget} onAttack={rolls.attack} onSpell={rolls.spell} onUse={rolls.use} moves={p.moves} routine={{ onAt: (stepAt) => onPatchNpc(npc.combatId, { stepAt }) }} picked={picked} />
      </Section>

    </div>
  );
}

/** Vez de um jogador: os pedidos dele e os adversários, com Dano/Cura à mão. */
function PcTurn({ member, props: p }) {
  const c = p.chars.get(member.id);
  const v = p.states[member.id]?.v; // com a mesa aberta, chega junto do combate
  const [sheet] = useDocumentData(doc(firestore, "player-personal", member.id), { idField: "id" });
  const st = sheet?.stats || c?.stats || {};
  const val = (k) => (v?.[k] ? { now: v[k][0], max: v[k][1] } : st[k] ? { now: st[k].current, max: st[k].max } : null);
  const foes = p.npcs.filter((n) => n.id);
  return (
    <div className="flex flex-col gap-4">
      <Hero
        side="pc"
        img={c?.info?.imgurl || sheet?.info?.imgurl}
        name={p.names[member.id] || c?.name || sheet?.name || "Personagem"}
        label={`Turno atual · ${groupName(p.enc, groupOf(p.enc, { pc: member.id }))}`}
        onSkip={p.onSkip}
        onNext={p.onNext}
        buttons={
          <>
            {p.onHit && <Button size="sm" variant="outline" onClick={() => p.onHit({ id: member.id })}><Swords /> Golpe, cura ou condição</Button>}
            <Button size="sm" variant="ghost" onClick={() => p.onOpenPc(member.id)}><ScrollText /> Ficha</Button>
          </>
        }
      >
        {[["hp", "PV", "bg-rose-600"], ["mp", "PM", "bg-sky-600"], ["ip", "PI", "bg-emerald-600"]].map(([k, label, tone]) => {
          const x = val(k);
          return x ? <Bar key={k} label={label} now={x.now} max={x.max} tone={tone} /> : null;
        })}
      </Hero>

      {p.inbox && <Section title="Pedidos deste jogador">{p.inbox}</Section>}

      <Section title="Adversários">
        {foes.length ? (
          <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(16rem,100%),1fr))] gap-2 p-0">
            {foes.map((n) => {
              const hp = n.combatStats?.currentHp ?? calcHP(n);
              const max = calcHP(n);
              return (
                <li key={n.combatId} className={cn("flex flex-col gap-2 rounded-xl border bg-background/60 p-2.5", hp <= 0 && "bg-muted/50")}>
                  <div className="flex items-center gap-2.5">
                    <Face img={n.imgurl} name={n.name} className="size-10 rounded-xl" down={hp <= 0} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold" title={npcLabel(n)}>{npcLabel(n)}</span>
                      <Conds list={n.combatStats?.statusEffects} />
                    </span>
                  </div>
                  <Bar label="PV" now={hp} max={max} tone="bg-rose-600" />
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="outline" className="flex-1" onClick={() => p.onStat("HP", n)}><HeartPulse /> Dano ou cura</Button>
                    <Button size="sm" variant="ghost" aria-label={`Ficha de ${npcLabel(n)}`} onClick={() => p.onOpenNpc(n.combatId)}><ScrollText /></Button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="m-0 text-xs text-muted-foreground">Nenhum adversário no combate.</p>
        )}
      </Section>
    </div>
  );
}

/** Ninguém na vez: quem pode agir agora. */
function NoTurn({ props: p }) {
  if (p.side === "end")
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-6 text-center">
        <p className="m-0 text-base font-semibold">Todos agiram nesta rodada</p>
        <Button onClick={p.onNewRound}><RotateCcw /> Nova rodada</Button>
      </div>
    );
  const down = new Set(p.downPcs);
  const pcs = p.party.filter((m) => !m.acted && !down.has(m.id)).map((m) => ({ key: `pc:${m.id}`, ref: { pc: m.id }, side: "pc", name: p.names[m.id] || "Personagem", img: p.chars.get(m.id)?.info?.imgurl }));
  const foes = p.npcs
    .filter((n) => n.id && (n.combatStats?.currentHp ?? calcHP(n)) > 0 && (n.combatStats?.turns || [false]).some((t) => !t))
    .map((n) => ({ key: n.combatId, ref: { npc: n.combatId }, side: "npc", name: npcLabel(n), img: n.imgurl }));
  const list = p.side === "npc" ? [...foes, ...pcs] : [...pcs, ...foes];
  return (
    <div className="flex flex-col gap-3">
      <p className="m-0 text-base font-semibold">Quem age agora?</p>
      <p className="m-0 text-xs text-muted-foreground">{{ pc: "Vez dos jogadores.", npc: "Vez dos adversários." }[p.side] || ""} Toque em quem vai agir.</p>
      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(12rem,100%),1fr))] gap-2 p-0">
        {list.map((w) => (
          <li key={w.key} className="list-none">
            <button type="button" onClick={() => p.onGive(w.ref)} className={cn("flex min-h-14 w-full items-center gap-2.5 rounded-xl border border-l-4 bg-background p-2 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring", w.side === "pc" ? "border-l-sky-600" : "border-l-rose-600")}>
              <Face img={w.img} name={w.name} className="size-10 rounded-full" />
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{w.name}</span>
              <Hand className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="m-0 text-sm text-muted-foreground">Ninguém pode agir: avance para a próxima rodada.</p>}
    </div>
  );
}

export default function TurnFocus(props) {
  const { enc, npcs, party } = props;
  const npc = enc.turn?.npc ? npcs.find((n) => n.combatId === enc.turn.npc && n.id) : null;
  const member = enc.turn?.pc ? party.find((m) => m.id === enc.turn.pc) : null;
  if (npc) return <NpcTurn npc={npc} props={props} />;
  if (member) return <PcTurn member={member} props={props} />;
  return <NoTurn props={props} />;
}
