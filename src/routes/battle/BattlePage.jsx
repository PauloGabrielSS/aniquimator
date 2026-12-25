import VitalIcon from "@/components/shell/VitalIcon";
import ZonesBoard, { zoneTokens } from "../../components/combatSim/ZonesBoard";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, Droplet, Eye, FileText, Heart, HeartCrack, PawPrint, Skull, Swords, WifiOff, Boxes, LayoutGrid, ListOrdered } from "lucide-react";
import Layout from "@/components/Layout";
import { EmptyState } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { HitSpot, MomentBanner, TrailFill } from "@/components/battle/HitFx";
import { DefeatCracks, TurnGlow } from "@/components/battle/CardFx";
import useTurnedOn from "@/hooks/useTurnedOn";
import CondIcon from "@/components/player/playerSheet/CondIcon";
import PageSkeleton from "@/components/shell/PageSkeleton";
import { battleKey, battlePath, useBattle } from "@local-db/battles";
import { GROUPS_AVAILABLE, useGroup } from "@local-db/groups";
import { ProgressClock } from "@/components/player/informations/EditPlayerNotes";
import { CONDITION_ICON } from "@/components/player/playerSheet/CharacterOverview";
import KnownProfile from "@/components/battle/KnownProfile";
import SuperiorityBar from "@/components/battle/SuperiorityBar";
import useChanged from "@/hooks/useChanged";
import CastFlash from "@/components/player/spells/CastFlash";
import MyActions from "@/components/battle/MyActions";
import RoundPanel from "@/components/battle/RoundPanel";
import { statusName } from "@/libs/combat";
import { HEALTH, healthOf } from "@/libs/liveBattle";

const TONE = {
  ok: ["bg-[var(--aq-hp,#e11d48)]", "text-emerald-700 dark:text-emerald-300", 100],
  hurt: ["bg-[var(--aq-hp,#e11d48)]", "text-amber-700 dark:text-amber-300", 75],
  crisis: ["bg-[var(--aq-hp,#e11d48)]", "text-rose-700 dark:text-rose-300", 40],
  down: ["bg-muted-foreground/40", "text-muted-foreground", 0],
};

const CONDS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
function Conds({ list }) {
  const on = CONDS.filter((c) => list?.includes(c));
  if (!on.length) return null;
  return (
    <div className="flex flex-wrap gap-1">
      {on.map((c) => {
        return (
          <span key={c} className="inline-flex items-center gap-1 rounded-md bg-rose-500/10 px-1.5 py-0.5 text-[0.6875rem] font-medium text-rose-700 dark:text-rose-300">
            <CondIcon icon={CONDITION_ICON[c]} cond={c} on className="size-3" /> {statusName(c)}
          </span>
        );
      })}
    </div>
  );
}

function Portrait({ img, name, down, className, hp, worse }) {
  return (
    <HitSpot value={hp} worse={worse} className={className}>
    <span className="relative block size-full overflow-hidden rounded-xl bg-muted">
      {img ? (
        <span className={cn("absolute inset-0 bg-cover bg-center transition-[filter] duration-1000", down && "grayscale")} style={{ backgroundImage: `url("${img}")` }} />
      ) : (
        <span className="grid size-full place-items-center text-sm font-bold text-muted-foreground">{(name || "?").slice(0, 2).toUpperCase()}</span>
      )}
      {down && (
        <span className="aq-fall absolute inset-0 grid place-items-center bg-black/45 text-white"><Skull className="size-5" /></span>
      )}
    </span>
    </HitSpot>
  );
}

/** Quem já agiu: uma marca por turno da rodada. */
function Turns({ turns }) {
  if (!turns?.length) return null;
  const left = turns.filter((x) => !x).length;
  const done = !left;
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-[0.6875rem] font-semibold", done ? "bg-muted text-muted-foreground" : "bg-primary/12 text-primary")}>
      {done ? <><Check className="size-3" /> Já agiu</> : turns.length > 1 ? (left > 1 ? `Faltam ${left} turnos` : "Falta 1 turno") : "Vai agir"}
    </span>
  );
}

const anim = { layout: "position", initial: { opacity: 0, scale: 0.97 }, animate: { opacity: 1, scale: 1 }, exit: { opacity: 0, scale: 0.97 }, transition: { duration: 0.25 } };

const WORSE = { ok: 0, hurt: 1, crisis: 2, down: 3 };
const onTurn = "border-emerald-500/60 ring-2 ring-emerald-500/40";

function Enemy({ n, turn, i }) {
  const [bar, text, rough] = TONE[n.state] || TONE.ok;
  const [openInfo, setOpenInfo] = useState(false);
  const down = n.state === "down";
  const fell = useTurnedOn(down);
  const changed = useChanged(n.form || ""); // o vilão mudou de fase
  const pct = n.hp ? (n.hp[0] / n.hp[1]) * 100 : rough;
  return (
    <motion.li {...anim} layoutDependency={i} animate={{ opacity: down ? 0.7 : 1, scale: 1 }} className={cn("relative isolate flex list-none flex-col gap-2.5 rounded-2xl border bg-card p-3", n.state === "crisis" && "border-rose-500/50", down && "aq-defeated", fell && "aq-defeated-live", turn && !down && onTurn)}>
      {turn && !down && <TurnGlow />}
      {down && <DefeatCracks live={fell} />}
      {changed > 0 && <CastFlash key={changed} kind="arcane" strong />}
      <div className="flex gap-3">
      <Portrait img={n.img} name={n.name} down={n.state === "down"} hp={n.hp ? n.hp[0] : null} worse={n.hp ? null : WORSE[n.state] ?? null} className="size-16" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start gap-2">
          <p className="m-0 min-w-0 flex-1 break-words text-sm font-semibold leading-tight">
            {n.name}
            {n.note && <span className="ml-1 font-normal text-primary">{n.note}</span>}
          </p>
          {n.state !== "down" && <Turns turns={n.turns} />}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <TrailFill pct={pct} className={cn(bar, "transition-[background-color]")} />
        </div>
        <p className={cn("m-0 flex items-center gap-1 text-xs font-semibold", text)}>
          {n.state === "crisis" && <HeartCrack className="size-3.5" />}
          {HEALTH[n.state]}
          {n.hp && <span className="ml-auto tabular-nums text-foreground">{n.hp[0]}<span className="font-normal text-muted-foreground">/{n.hp[1]} PV</span></span>}
        </p>
        <Conds list={n.conds} />
        {n.known && (
          <button type="button" aria-expanded={openInfo} onClick={() => setOpenInfo(!openInfo)} className="inline-flex min-h-8 items-center gap-1 self-start text-xs font-semibold text-primary hover:underline">
            <Eye className="size-3.5" /> {openInfo ? "Esconder" : "O que sabemos"}
          </button>
        )}
      </div>
      </div>
      {n.known && openInfo && <KnownProfile p={n.known} />}
    </motion.li>
  );
}

const VITALS = [["hp", "PV", Heart, "var(--aq-hp, #e11d48)"], ["mp", "PM", Droplet, "var(--aq-mp, #0284c7)"], ["ip", "PI", Boxes, "var(--aq-ip, #059669)"]];

function Ally({ m, c, onOpen, turn, i }) {
  const v = m.state?.v;
  const health = v?.hp ? healthOf(v.hp[0], v.hp[1]) : null;
  return (
    <motion.li {...anim} layoutDependency={i} className={cn("relative flex list-none flex-col gap-2 rounded-2xl border bg-card p-3", m.mine && "border-primary/50 bg-primary/5", health === "crisis" && "border-rose-500/50", turn && onTurn)}>
      {turn && <TurnGlow />}
      <div className="flex items-center gap-2.5">
        <Portrait img={c?.info?.imgurl} name={c?.name} down={health === "down"} hp={v?.hp ? v.hp[0] : null} className="size-11" />
        <div className="min-w-0 flex-1">
          <p className="m-0 break-words text-sm font-semibold leading-tight">{c?.name || "Personagem"}</p>
          {m.mine && <p className="m-0 text-[0.6875rem] font-medium text-primary">Seu personagem</p>}
          {!m.mine && health === "crisis" && <p className="m-0 text-[0.6875rem] font-semibold text-rose-700 dark:text-rose-400">Em crise</p>}
        </div>
        <Turns turns={[m.acted]} />
      </div>
      {v && (
        <div className="flex flex-col gap-1">
          {VITALS.filter(([k]) => v[k]).map(([k, label, , color]) => (
            <div key={k} className="flex items-center gap-1.5 text-xs" title={label}>
              <VitalIcon kind={k} value={v[k][0]} max={v[k][1]} color={color} className="size-3.5" />
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <TrailFill pct={(v[k][0] / v[k][1]) * 100} color={color} />
              </span>
              <span className="w-14 shrink-0 text-right font-semibold tabular-nums">{v[k][0]}<span className="font-normal text-muted-foreground">/{v[k][1]}</span></span>
            </div>
          ))}
        </div>
      )}
      <Conds list={m.state?.c} />
      {m.state?.p && (
        <p className="m-0 flex items-center gap-1.5 rounded-lg bg-muted/50 px-2 py-1 text-xs" title="Companheiro">
          <PawPrint className="size-3.5 shrink-0 text-emerald-600" /> <span className="min-w-0 flex-1 break-words font-semibold">{m.state.p.n}</span>
          {m.state.p.hp && (m.state.p.hp[0] > 0 ? <><span className="h-1.5 w-16 overflow-hidden rounded-full bg-muted"><TrailFill pct={(m.state.p.hp[0] / m.state.p.hp[1]) * 100} color={"var(--aq-hp, #e11d48)"} /></span><span className="font-semibold tabular-nums">{m.state.p.hp[0]}<span className="font-normal text-muted-foreground">/{m.state.p.hp[1]}</span></span></> : <span className="text-muted-foreground">Fugiu da cena</span>)}
        </p>
      )}
      {m.mine && <Button size="sm" variant="outline" onClick={onOpen}><FileText /> Abrir a ficha</Button>}
    </motion.li>
  );
}

/** Turnos feitos na rodada por um lado, sem contar quem caiu antes de agir. */
const sumTurns = (list) => ({ done: list.flat().filter(Boolean).length, total: list.flat().length });

const Title = ({ children, count, turns, on }) => (
  <h2 className="m-0 mb-2 flex items-center gap-1.5 text-sm font-semibold">
    {children} <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">{count}</span>
    {turns?.total > 0 && <span className="text-[0.6875rem] font-medium tabular-nums text-muted-foreground">Turnos {turns.done}/{turns.total}</span>}
    {on && <span className="rounded-md bg-emerald-600 px-1.5 text-[0.6875rem] font-bold text-white">É a vez deles</span>}
  </h2>
);

// "Tudo" (cards de todos) ou "Rodada" (só o painel da rodada), lembrado no aparelho.
const VIEW_KEY = "aniq.battleView";
function useBattleView() {
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "round" ? "round" : "all";
    } catch {
      return "all";
    }
  });
  const pick = (v) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch {
      /* opcional */
    }
  };
  return [view, pick];
}

const VIEWS = [["all", "Tudo", LayoutGrid], ["round", "Só a rodada", ListOrdered]];

/** O combate como os jogadores veem: só acompanha, quem controla é o mestre. */
export default function BattlePage() {
  const { groupId, encounterId } = useParams();
  const bref = battleKey(groupId, encounterId);
  const navigate = useNavigate();
  const { group, loaded: groupLoaded } = useGroup(groupId);
  const { battle, loaded, offline } = useBattle(bref);
  const [view, setView] = useBattleView();
  const chars = new Map((group?.characters || []).map((c) => [c.id, c]));
  const back = <Button variant="outline" onClick={() => navigate(group ? `/groups/${groupId}` : "/groups")}>{group ? "Ir para a mesa" : "Ver minhas mesas"}</Button>;

  if (!GROUPS_AVAILABLE || (groupLoaded && !group))
    return <Layout><div className="tw py-8"><EmptyState icon={Swords} title="Você não está nesta mesa" description="Entre com a sua conta e peça o código de convite ao mestre." action={back} /></div></Layout>;
  if (!loaded)
    return <Layout><PageSkeleton kind="battle" /></Layout>;
  if (!battle)
    return <Layout><div className="tw py-8"><EmptyState icon={Swords} title="Nenhum combate agora" description="Quando o mestre abrir um combate para a mesa, ele aparece aqui sozinho." action={back} /></div></Layout>;

  const party = [...battle.party].filter((m) => chars.has(m.id)).sort((a, b) => Number(b.mine) - Number(a.mine));
  const t = battle.turn;
  const sideText = { pc: "Vez dos jogadores: quem vai agir?", npc: "Vez dos adversários", end: "Todos agiram nesta rodada" }[battle.side] || "";
  const whose = battle.init ? "Teste de Iniciativa!" : t?.pc ? (battle.party.find((m) => m.id === t.pc)?.mine ? "Sua vez!" : `É a vez de ${chars.get(t.pc)?.name || "um aliado"}`) : t?.npc ? `É a vez de ${battle.npcs.find((n) => n.key === t.npc)?.name || "um adversário"}` : sideText;
  return (
    <Layout>
      <MomentBanner round={battle.round} mine={whose === "Sua vez!"} init={!!battle.init} />
      <div className="tw flex flex-col gap-5 pb-8">
        <header className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card px-4 py-3">
          <div className="min-w-0 flex-1">
            <h1 className="m-0 break-words text-lg font-bold leading-tight">{battle.title}</h1>
            <p className="m-0 mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              {offline ? (
                <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"><WifiOff className="size-3.5" /> Sem conexão, tentando de novo</span>
              ) : (
                <><span className="size-2 rounded-full bg-emerald-500" /> Ao vivo</>
              )}
              {group && <span className="truncate">· {group.name}</span>}
            </p>
          </div>
          <div className="text-center">
            <p className="m-0 text-[0.6875rem] font-medium text-muted-foreground">Rodada</p>
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.p key={battle.round} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} className="m-0 text-2xl font-bold leading-none tabular-nums">{battle.round}</motion.p>
            </AnimatePresence>
          </div>
        </header>

        <div role="radiogroup" aria-label="O que mostrar" className="-mt-1 inline-flex self-start rounded-xl bg-muted p-1">
          {VIEWS.map(([v, label, Icon]) => (
            <button key={v} type="button" role="radio" aria-checked={view === v} onClick={() => setView(v)} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", view === v ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>

        {(whose === "Sua vez!" || battle.init) && <p role="status" className={cn("m-0 -mt-2 rounded-xl px-4 py-2.5 text-center text-sm font-bold", whose === "Sua vez!" ? "bg-emerald-600 text-white" : "bg-muted")}>{whose}</p>}
        {battle.superiority != null && <SuperiorityBar value={battle.superiority} />}
        {battle.surprise && <p className="m-0 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-center text-sm"><b>Rodada surpresa!</b> Só {battle.surprise === "pc" ? "os jogadores agem" : "os adversários agem"} agora.</p>}
        {party.filter((m) => m.mine).map((m) => <MyActions key={m.id} member={m} battle={battle} groupId={groupId} battleRef={bref} leaderName={chars.get(battle.init?.leader)?.name} />)}

        <RoundPanel battle={battle} chars={chars} />

        {view === "all" && party.length > 0 && (
          <section>
            <Title count={party.length} turns={sumTurns(party.filter((m) => m.acted || m.state?.v?.hp?.[0] !== 0).map((m) => [m.acted]))} on={battle.side === "pc"}>Aliados</Title>
            <ul className="aq-cards m-0 gap-2.5 p-0">
              <AnimatePresence initial={false}>
                {party.map((m, i) => <Ally key={m.id} i={i} m={m} turn={t?.pc === m.id} c={chars.get(m.id)} onOpen={() => navigate(`/pc-gallery/${m.id}`, { state: { from: battlePath(bref) } })} />)}
              </AnimatePresence>
            </ul>
          </section>
        )}

        {view === "all" && (
        <section>
          <Title count={battle.npcs.length} turns={sumTurns(battle.npcs.map((n) => (n.state === "down" ? (n.turns || []).filter(Boolean) : n.turns || [])))} on={battle.side === "npc"}>Adversários</Title>
          {battle.npcs.length ? (
            <ul className="aq-cards m-0 gap-2.5 p-0">
              <AnimatePresence initial={false}>{battle.npcs.map((n, i) => <Enemy key={n.key} i={i} n={n} turn={t?.npc === n.key} />)}</AnimatePresence>
            </ul>
          ) : (
            <p className="m-0 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">Ninguém à vista.</p>
          )}
        </section>
        )}

        {view === "all" && battle.zones?.length > 0 && (
          <section>
            <Title count={battle.zones.length}>Zonas</Title>
            <ZonesBoard zones={battle.zones} tokens={zoneTokens(battle, chars)} />
          </section>
        )}

        {view === "all" && battle.clocks.length > 0 && (
          <section>
            <Title count={battle.clocks.length}>Relógios</Title>
            <ul className="aq-cards m-0 gap-2.5 p-0">
              {battle.clocks.map((c, i) => <li key={i} className="list-none"><ProgressClock clock={{ name: c.name, sections: c.sections, state: Array.from({ length: c.sections }, (_, j) => j < c.filled) }} /></li>)}
            </ul>
          </section>
        )}
      </div>
    </Layout>
  );
}
