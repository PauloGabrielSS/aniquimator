// HUD do combate sobre o mapa (modelo experimental do painel do jogador): o mapa é o fundo e
// o resto fica por cima: rodada e vez, adversário em destaque, o grupo em cartas e as suas ações.
import { createPortal } from "react-dom";
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Check, Crosshair, Eye, Hand, EyeOff, Focus, LogOut, HeartCrack, HeartPulse, LayoutGrid, MapPinPlus, Maximize2, Minimize2, Shield, Skull, Sword, Swords, Users, Vote, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { guard } from "@/components/shell/ConfirmHost";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { setAim, useAim } from "@/lib/aim";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { sendAction } from "@local-db/battles";
import { useAutoSave } from "../../hooks/useAutoSave";
import { getEquipment } from "../../libs/playerEquipment";
import { HEALTH, healthOf } from "../../libs/liveBattle";
import { autoPins, hasMap, placeAll } from "../../libs/scenes";
import { spellMp } from "../../libs/spellCost";
import { SpellTile } from "../../libs/spellIcons";
import { weaponIcon } from "../../libs/weaponIcons";
import { useTranslate } from "../../translation/translate";
import CondTags, { boostsOfState } from "../combatSim/CondTags";
import BattleBoard, { Tool } from "../combatSim/BattleBoard";
import PlayerBoard from "../combatSim/PlayerBoard";
import { useAttackRoll } from "../player/playerSheet/EquipmentPanel";
import { CastPanel } from "../player/playerSheet/PlayerSpells";
import MyActions, { combatSpells, turnRef, useSendPlan } from "./MyActions";
import { ActionStatus } from "./SendToBattle";

const PANEL = "border bg-background/90 text-foreground shadow-lg backdrop-blur-sm";
const HP = "var(--aq-hp, #e11d48)";
const MP = "var(--aq-mp, #0284c7)";

/** Quem aparece na barra do alto: o alvo mirado, quem age, ou o primeiro de pé. */
export const mainFoe = (enemies, aim) =>
  enemies.find((w) => w.key === aim) || enemies.find((w) => w.status === "now") || enemies.find((w) => w.status !== "down") || enemies[0] || null;

/** O quadro (não a tela) está estreito: o mesmo ponto em que o CSS empilha as cartas e as ações (@4xl). */
function useNarrow(ref, full) {
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const measure = () => ref.current && setNarrow(ref.current.clientWidth > 0 && ref.current.clientWidth < 896);
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [ref, full]);
  return narrow;
}

/** Do alto do quadro até o fim da janela, sem a barra de turnos (`gap`). */
function useStageHeight(ref, gap, off) {
  const [h, setH] = useState(520);
  useLayoutEffect(() => {
    if (off) return undefined;
    const calc = () => ref.current && setH(Math.max(480, Math.floor(window.innerHeight - ref.current.getBoundingClientRect().top - window.scrollY - gap)));
    calc();
    const ro = new ResizeObserver(calc); // o que fica acima pode mudar de altura
    ro.observe(document.body);
    window.addEventListener("resize", calc);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", calc);
    };
  }, [ref, gap, off]);
  return h;
}

const Bar = ({ v, color, label }) => (
  <span role="img" aria-label={`${label} ${v[0]} de ${v[1]}`} className="block h-1.5 overflow-hidden rounded-full bg-black/60 ring-1 ring-white/30">
    <span className="block h-full rounded-full transition-[width] duration-300 ease-out" style={{ width: `${v[1] ? Math.max(0, Math.min(100, (v[0] / v[1]) * 100)) : 0}%`, background: color }} />
  </span>
);

const FRAME = "M10 1.5h28l12 7 12-7h28L98.5 10v120L90 138.5H10L1.5 130V10Z";
const CUT = "polygon(10% 0, 38% 0, 50% 6%, 62% 0, 90% 0, 100% 7%, 100% 93%, 90% 100%, 10% 100%, 0 93%, 0 7%)";

/** Um personagem em carta. Quem está na vez cresce e brilha. */
export function HudCard({ w, state, view, vote, onOpen }) {
  const now = w.status === "now";
  const down = w.status === "down";
  const acted = w.status === "done" || w.status === "skip";
  const v = state?.v;
  const crisis = !!v?.hp && healthOf(v.hp[0], v.hp[1]) === "crisis";
  const line = now ? "#10b981" : crisis ? "#f43f5e" : w.mine ? "var(--primary)" : "#cbd5e1";
  // Uma linha só acima da carta: o que não cabe vira "+N".
  const conds = state?.c || [];
  const boosts = boostsOfState(state?.b);
  const marks = conds.length + boosts.length;
  const room = marks > 3 ? 2 : 3;
  return (
    <li className={cn("relative flex shrink-0 list-none flex-col justify-end gap-1 transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none", now ? "w-[5.75rem] @4xl:w-36" : "w-[4.5rem] @4xl:w-[6.5rem]")}>
      {marks > 0 && view?.statusMode !== "none" && (
        <span className="flex max-w-full items-center gap-1 self-center rounded bg-background/90 px-1 py-0.5 text-[0.6875rem] font-semibold">
          <CondTags list={conds.slice(0, room)} boosts={boosts.slice(0, Math.max(0, room - conds.length))} mode="icon" className="flex-nowrap" />
          {marks > room && <span title="Abra a carta para ver todos">+{marks - room}</span>}
        </span>
      )}
      <button
        type="button"
        onClick={onOpen}
        aria-label={[w.name, now && "na vez", w.mine && "seu personagem", acted && "já agiu", down && "caído", crisis && "em crise"].filter(Boolean).join(", ")}
        className={cn("relative block aspect-[5/7] w-full outline-none transition-transform duration-150 active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none", now && "drop-shadow-[0_0_12px_rgb(16_185_129/0.7)]")}
      >
        <span className={cn("absolute inset-0 overflow-hidden bg-muted", down && "grayscale", !now && "brightness-90", acted && "opacity-70")} style={{ clipPath: CUT }}>
          {w.img ? <img src={w.img} alt="" draggable={false} className="size-full object-cover object-top" /> : <span aria-hidden="true" className="grid size-full place-items-center text-2xl font-bold text-muted-foreground">{w.name.slice(0, 1).toUpperCase()}</span>}
          <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-black/90 via-black/55 to-transparent" />
          <span className="absolute inset-x-1.5 bottom-1.5 flex flex-col gap-0.5 @4xl:inset-x-2.5 @4xl:bottom-2">
            <span className={cn("truncate text-center font-semibold leading-tight text-white", now ? "text-sm @4xl:text-base" : "text-xs")}><span className="@4xl:hidden">{w.name.split(" ")[0]}</span><span className="@max-4xl:hidden">{w.name}</span></span>
            {v?.hp && <Bar v={v.hp} color={HP} label="PV" />}
            {v?.mp && <Bar v={v.mp} color={MP} label="PM" />}
            {v?.hp && <span aria-hidden="true" className="flex justify-between text-[0.6875rem] font-semibold leading-none tabular-nums"><span className="text-rose-200">{v.hp[0]}</span>{v.mp && <span className="text-sky-200">{v.mp[0]}</span>}</span>}
          </span>
          {down && <span className="absolute inset-0 grid place-items-center bg-black/40 text-white"><Skull className="size-6" /></span>}
        </span>
        <svg viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible">
          <path d={FRAME} fill="none" stroke={line} strokeWidth={now ? 3 : w.mine || crisis ? 2.5 : 1.5} vectorEffect="non-scaling-stroke" />
        </svg>
        {acted && <span title="Já agiu" className="absolute right-1 top-2 grid size-5 place-items-center rounded-full bg-background text-foreground"><Check className="size-3" /></span>}
        {crisis && !down && <span title="Em crise" className="absolute left-1 top-2 grid size-5 place-items-center rounded-full bg-rose-600 text-white"><HeartCrack className="size-3" /></span>}
      </button>
      {vote && (
        <button type="button" aria-pressed={vote.mine} onClick={vote.onVote} aria-label={`${vote.mine ? "Tirar o seu voto em" : "Votar em"} ${w.name} (${vote.n} votos)`} className={cn("flex min-h-7 items-center justify-center gap-1 rounded-md border text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring", vote.mine ? "border-primary bg-primary text-primary-foreground" : "bg-background/90 hover:bg-accent")}>
          <Vote className="size-3.5" /> <span className="tabular-nums">{vote.n}</span>
        </button>
      )}
    </li>
  );
}

/**
 * O adversário em destaque no alto. A barra só aparece com os PV liberados; sem isso, o estado.
 * Com `master`, tocar abre a ficha (em vez de mirar) e há botões de PV e de ações.
 */
function FoeBar({ foes, data, aim, onOpen, master, offMap }) {
  const w = mainFoe(foes, aim);
  if (!w) return null;
  const n = data.get(w.key) || {};
  const pick = (key, down) => (master ? onOpen({ npc: key }) : !down && setAim(aim === key ? null : key));
  const seen = !n.hp && n.known?.seen;
  return (
    <section aria-label="Adversários" className={cn("pointer-events-auto flex w-full max-w-md flex-col gap-1 rounded-xl px-2.5 py-1.5", PANEL, aim === w.key && !master && "border-rose-500")}>
      <div className="flex w-full items-center gap-2">
        <div className="min-w-0 flex-1">
          <p className="m-0 flex items-baseline justify-between gap-2">
            <button type="button" onClick={() => onOpen(w.ref)} title="Ver o que a mesa sabe" className="min-w-0 truncate rounded text-left text-sm font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">{w.hidden && <EyeOff aria-label="Oculto da mesa" className="mr-1 inline size-3.5" />}{w.name}</button>
            <span className="shrink-0 text-xs font-medium tabular-nums">{n.hp ? `${n.hp[0]}/${n.hp[1]}` : HEALTH[n.state] || ""}{master && n.mp?.[1] > 0 && <span className="ml-1.5 text-sky-700 dark:text-sky-300">{n.mp[0]} PM</span>}</span>
          </p>
          {n.hp ? (
            <span className="relative mt-1 block">
              <Bar v={n.hp} color={HP} label="PV" />
              <span aria-hidden="true" title="Crise" className="absolute -inset-y-0.5 left-1/2 w-0.5 bg-foreground" />
            </span>
          ) : seen ? (
            <span className="mt-1 block opacity-80"><Bar v={[n.known.seen.hp, n.known.maxHp || 1]} color={HP} label="PV no Estudo" /><span className="text-[0.6875rem] text-muted-foreground">No Estudo, rodada {n.known.seen.round}</span></span>
          ) : null}
          <CondTags list={n.conds || []} mode="icon" className="mt-0.5" />
        </div>
        {master ? (
          <>
            <Button size="icon-sm" variant="outline" aria-label={`Dano ou cura em ${w.name}`} title="Dano ou cura" onClick={() => master.onStat(w.key)}><HeartPulse /></Button>
            <Button size="icon-sm" variant="outline" aria-label={`Ações de ${w.name}`} title="Ataques e magias" onClick={() => master.onActions(w.key)}><Swords /></Button>
          </>
        ) : <Button size="icon-sm" variant={aim === w.key ? "default" : "outline"} disabled={w.status === "down"} aria-pressed={aim === w.key} aria-label={aim === w.key ? `Tirar a mira de ${w.name}` : `Mirar em ${w.name}`} title={aim === w.key ? "Tirar a mira" : "Mirar: ataques e feitiços já abrem neste alvo"} onClick={() => pick(w.key, false)}><Crosshair /></Button>}
      </div>
      {foes.length > 1 && (
        <ul className={cn("m-0 flex max-w-full gap-1.5 overflow-x-auto p-0.5", !offMap && "@max-4xl:hidden")}>
          {foes.map((f) => {
            const down = f.status === "down";
            return (
              <li key={f.key} className="shrink-0 list-none">
                <button type="button" disabled={down && !master} aria-pressed={aim === f.key} onClick={() => pick(f.key, down)} aria-label={`${master ? "Abrir a ficha de" : "Mirar em"} ${f.name}${f.status === "now" ? ", agindo agora" : ""}`} title={f.name} className={cn("relative grid size-8 place-items-center overflow-hidden rounded-full border-2 pointer-coarse:size-10 bg-card text-xs font-bold outline-none focus-visible:ring-2 focus-visible:ring-ring", aim === f.key ? "border-rose-500 ring-2 ring-rose-500/50" : f.status === "now" ? "border-emerald-500" : "border-border", down && "opacity-50 grayscale", f.hidden && "border-dashed opacity-70")}>
                  {f.img ? <img src={f.img} alt="" className="size-full object-cover" /> : f.name.slice(0, 1).toUpperCase()}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const TILE = "flex h-[6.5rem] w-[4.5rem] shrink-0 snap-start flex-col items-center gap-1 rounded-lg p-1 text-center outline-none transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.97] focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none";
const Box = ({ children, className }) => <span className={cn("grid size-12 place-items-center rounded-lg border bg-card [&_svg]:size-6", className)}>{children}</span>;
const Label = ({ children }) => <span className="line-clamp-2 w-full break-words text-[0.6875rem] font-medium leading-tight">{children}</span>;

/** Anel em volta do feitiço que ainda não dá para pagar: quanto do custo a pessoa já tem. */
function ManaRing({ have, cost }) {
  const len = 2 * Math.PI * 26;
  return (
    <svg viewBox="0 0 56 56" aria-hidden="true" className="absolute -inset-1 size-14 max-w-none -rotate-90">
      <circle cx="28" cy="28" r="26" fill="none" stroke="var(--border)" strokeWidth="3" />
      <circle cx="28" cy="28" r="26" fill="none" stroke={MP} strokeWidth="3" strokeDasharray={`${len * Math.min(1, have / cost)} ${len}`} />
    </svg>
  );
}

/** As ações do seu personagem, em ícones. */
function HudActions({ member, name, battle, groupId, bref, leaderName, onCasting, rows }) {
  const { t } = useTranslate();
  const ref = useMemo(() => doc(firestore, "player-personal", member.id), [member.id]);
  const [saved] = useDocumentData(ref, { idField: "id" });
  const [player, setPlayer] = useState(null);
  useAutoSave(ref, saved, player, setPlayer, true);
  const eq = useMemo(() => (player ? getEquipment(player) : { weapons: [], mods: {} }), [player]);
  const attack = useAttackRoll(player || {}, setPlayer, true, eq);
  const [casting, setCasting] = useState(null);
  const [panel, setPanel] = useState(null); // janela com todas as ações: "all" | "guard" | "study"
  const [busy, setBusy] = useState(false);
  useSendPlan(battle, member.id, bref || groupId, name);
  if (!player) return null;
  const cast = (key) => (setCasting(key), onCasting(!!key));
  const spells = combatSpells(player);
  const spell = spells.find((s) => s._key === casting);
  const mp = player.stats?.mp?.current ?? 0;
  const myTurn = battle.turn?.pc === member.id;
  const canClaim = battle.side === "pc" && !battle.turn && !member.acted;
  const claimed = (battle.actions || []).some((a) => a.kind === "claim" && a.charId === member.id && a.status === "pending");
  const tell = async (kind, title, own) => {
    setBusy(true);
    try {
      await sendAction(bref || groupId, { ref: own, charId: member.id, name: player.name, kind, title });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section aria-label={`Ações de ${player.name}`} className={cn("pointer-events-auto flex w-full min-w-0 flex-col gap-1.5 rounded-xl p-2 @4xl:w-[25.5rem] @4xl:shrink-0", PANEL, myTurn && "border-emerald-500")}>
      <div className="flex min-h-8 items-center gap-2">
        <p className="m-0 min-w-0 flex-1 truncate text-sm font-semibold">{spell ? t(spell.name) : player.name}{!spell && <span className="font-normal text-muted-foreground">{myTurn ? " · sua vez" : member.acted ? " · já agiu" : ""}</span>}</p>
        {spell ? null : canClaim ? (
          <Button size="sm" disabled={busy || claimed} onClick={() => tell("claim", "Vai agir")}><Hand /> {claimed ? "Pedindo a vez…" : "Agir agora"}</Button>
        ) : (
          myTurn && !battle.init && <Button size="sm" disabled={busy} onClick={() => guard({ title: "Encerrar o seu turno?", ok: "Encerrar" }, () => tell("turn", "Fim do turno", turnRef(battle, member.id)))}><Hand /> Encerrar turno</Button>
        )}
      </div>
      {spell ? (
        <div className="max-h-[38vh] overflow-y-auto"><CastPanel key={spell._key} spell={spell} player={player} setPlayer={setPlayer} onClose={() => cast(null)} useMp useIp /></div>
      ) : (
        <div className="flex gap-1 overflow-x-auto overscroll-x-contain @4xl:flex-wrap @4xl:content-start @4xl:overflow-x-visible @4xl:overflow-y-auto @4xl:snap-y @4xl:snap-mandatory [scrollbar-width:thin]" style={{ maxHeight: `${rows * 6.75}rem` }}>
          {battle.init && <button type="button" className={TILE} onClick={() => setPanel("all")}><Box className="border-amber-500 text-amber-600 dark:text-amber-300"><Zap /></Box><Label>Iniciativa</Label></button>}
          {eq.weapons.map((w) => {
            const Icon = weaponIcon(w.icon) || (w.melee ? Sword : Crosshair);
            return <button key={w.key} type="button" className={TILE} aria-label={`Atacar com ${t(w.name)}`} onClick={() => attack.doRoll(w)}><Box><Icon /></Box><Label>{t(w.name)}</Label></button>;
          })}
          {spells.map((s) => {
            const cost = spellMp(s, player).mp;
            const lack = cost - mp;
            return (
              <button key={s._key} type="button" className={TILE} aria-label={`Preparar ${t(s.name)}, ${cost} PM${lack > 0 ? `, faltam ${lack}` : ""}`} onClick={() => cast(s._key)}>
                <span className={cn("relative grid size-12 place-items-center", lack > 0 && "[&>span]:opacity-50 [&>span]:grayscale")}>
                  <SpellTile spell={s} cls={s.isMagisphere ? "Tinkerer" : s._cls} className="size-11 rounded-lg" glyph="size-6" />
                  {lack > 0 && <ManaRing have={mp} cost={cost} />}
                </span>
                <Label>{t(s.name)}</Label>
                <span className={"text-[0.6875rem] font-semibold leading-none tabular-nums text-sky-700 dark:text-sky-300"}>{lack > 0 ? `Faltam ${lack}` : `${cost} PM`}</span>
              </button>
            );
          })}
          <button type="button" className={TILE} onClick={() => setPanel("guard")}><Box><Shield /></Box><Label>Guarda</Label></button>
          {battle.npcs.length > 0 && <button type="button" className={TILE} onClick={() => setPanel("study")}><Box><Eye /></Box><Label>Estudar</Label></button>}
          <button type="button" className={TILE} onClick={() => setPanel("all")}><Box><LayoutGrid /></Box><Label>Todas</Label></button>
        </div>
      )}
      <Dialog open={!!panel} onOpenChange={(v) => !v && setPanel(null)}>
        <DialogContent className="tw max-h-[88dvh] overflow-y-auto sm:max-w-lg">
          <DialogTitle className="text-base">Ações</DialogTitle>
          <DialogDescription className="sr-only">Tudo o que {player.name} pode fazer neste combate</DialogDescription>
          {panel && <MyActions member={member} battle={battle} groupId={groupId} battleRef={bref} leaderName={leaderName} start={panel === "all" ? null : panel} />}
        </DialogContent>
      </Dialog>
      {attack.dialog}
    </section>
  );
}

/**
 * `master` ({ board, tokens, bg, onPins, onStat, onActions, selected, scenes }) é a visão do mestre: tudo à mostra, todas
 * as fichas arrastáveis e, no lugar da mira, a ficha aberta (`selected`). `scenes` é o seletor de cenas.
 * `gap`: altura reservada embaixo para a barra de turnos. `full` (tela cheia) e `bare` (só o mapa) são de quem chama.
 * `menu(chave, completo)`: itens do menu de cada token. `battle.calm`: cena sem combate, só o mapa e o grupo.
 * `onLeave`: sair para a página da mesa.
 */
export default function BattleHud({ battle, chars, data, allies, enemies, mine, view, bref, groupId, voteOf, onOpen, leaderName, full, onFull, bare, onBare, gap = 72, master, menu, onLeave }) {
  const calm = !!battle.calm;
  const stage = useRef(null);
  const h = useStageHeight(stage, bare ? 12 : gap, full);
  const playerAim = useAim();
  const aim = master ? master.selected : playerAim;
  const [chosen, setChosen] = useState(null);
  const [casting, setCasting] = useState(false);
  const own = mine.find((m) => m.id === battle.turn?.pc) || mine.find((m) => m.id === chosen) || mine[0];
  const me = calm ? null : own; // na cena não há ações de combate
  const shown = battle.board ? battle : { ...battle, board: { bg: battle.bg ? "combat" : "none", pins: autoPins(allies, enemies) } };
  // Sem mapa, o mestre vê todos em posições automáticas; ao arrastar um, todas são guardadas.
  const auto = master && !hasMap(master.board) ? autoPins(allies, enemies) : [];
  const off = master && hasMap(master.board) ? master.tokens.filter((t) => !(master.board.pins || []).some((p) => p.k === t.key)) : [];
  const last = me && (battle.actions || []).filter((a) => a.charId === me.id && !["turn", "claim", "move"].includes(a.kind)).at(-1);
  // Enquanto se prepara um golpe ou feitiço, a ilha ocupa o pé da tela: o que é de baixo sobe acima dela.
  const under = full ? 0 : gap;
  const narrow = useNarrow(stage, full);
  // Na tela estreita, os rostos da fila só aparecem se algum adversário não estiver no mapa: os outros se tocam nele.
  const offMap = enemies.some((w) => !(shown.board.pins || []).some((p) => p.k === w.key));
  const topPad = calm ? 52 : enemies.length > 1 && (!narrow || offMap) ? 104 : 68;
  const areas = narrow
    ? [
        { top: topPad + (master ? 40 : 0), bottom: me ? 270 : 170 },
        { top: topPad + (master ? 40 : 0), bottom: me ? 175 : 16, left: 30 + allies.length * 84, right: 50 }, // quadro baixo e não tão estreito: ao lado das cartas
      ]
    : [
        { top: topPad, bottom: 235, right: 50 },
        { top: topPad, bottom: full ? 80 : 16, left: 60 + allies.length * 112, right: me ? 430 : 60 }, // entre as cartas e as ações
      ];
  const camera = {
    fill: true,
    pad: bare ? undefined : { top: topPad, bottom: narrow ? 270 : 225, areas },
    focus: own && `pc:${own.id}`,
    menu,
    tools: (
      <>
        <Tool label={full ? "Sair da tela cheia" : "Tela cheia"} onClick={() => onFull(!full)}>{full ? <Minimize2 /> : <Maximize2 />}</Tool>
        <Tool label={bare ? "Mostrar a HUD de novo" : "Só o mapa: esconder a HUD"} pressed={bare} onClick={() => onBare(!bare)}>{bare ? <EyeOff /> : <Focus />}</Tool>
        {onLeave && <Tool label="Sair para a mesa" onClick={onLeave}><LogOut /></Tool>}
      </>
    ),
  };
  useEffect(() => {
    if (!full) return undefined;
    const root = document.documentElement;
    const before = [root.style.overflow, root.style.scrollbarGutter];
    root.style.scrollbarGutter = "auto";
    root.style.overflow = "hidden"; // a página de trás não rola nem mostra a barra de rolagem
    const esc = (e) => e.key === "Escape" && !e.defaultPrevented && !document.querySelector('[role="dialog"]:not([hidden]), [role="menu"]') && onFull(false);
    window.addEventListener("keydown", esc);
    return () => {
      [root.style.overflow, root.style.scrollbarGutter] = before;
      window.removeEventListener("keydown", esc);
    };
  }, [full, onFull]);
  const hud = (
    <section
      ref={stage}
      aria-label="Combate no mapa"
      className={cn("tw @container relative isolate w-full overflow-hidden bg-neutral-900 text-foreground", full ? "fixed inset-0 z-[1110]" : "rounded-2xl border")}
      style={full ? undefined : { height: h }}
    >
      {master ? (
        <BattleBoard {...camera} editable tok={master.board?.tok} pins={[...(master.board?.pins || []), ...auto.filter((a) => !(master.board?.pins || []).some((p) => p.k === a.k))]} tokens={master.tokens.map((x) => (x.key === aim ? { ...x, aimed: true } : x))} bg={master.bg} img={master.board?.img} onChange={master.onPins} />
      ) : (
        <PlayerBoard battle={shown} chars={chars} bref={battle.board ? bref : null} aim={aim} {...camera} />
      )}
      {!bare && <div className="pointer-events-none absolute inset-x-3 top-3 flex flex-col items-start gap-2 pr-11 @4xl:grid @4xl:grid-cols-[1fr_minmax(0,28rem)_1fr]">
        <div className="flex max-w-full flex-col items-start gap-1.5">
          {master?.scenes}
          {off.length > 0 && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className={cn("pointer-events-auto inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring", PANEL)}><MapPinPlus className="size-4" /> {off.length} fora do mapa</button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="tw max-h-80 w-56 overflow-y-auto">
                <DropdownMenuItem onSelect={() => master.onPins(placeAll(master.board.pins, master.tokens))}><Users /> Pôr todos</DropdownMenuItem>
                <DropdownMenuSeparator />
                {off.map((t) => <DropdownMenuItem key={t.key} onSelect={() => master.onPins([...(master.board.pins || []), { k: t.key, x: 50, y: 50 }])}><span className="truncate">{t.name}</span></DropdownMenuItem>)}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {last && <p className={cn("m-0 hidden max-w-72 rounded-lg px-2.5 py-1.5 text-xs @4xl:block", PANEL)} aria-live="polite"><b className="block truncate">{last.title}</b><ActionStatus action={last} npcs={battle.npcs} /></p>}
        </div>
        {!calm && <FoeBar foes={enemies} data={data} aim={aim} onOpen={onOpen} master={master} offMap={offMap} />}
      </div>}
      {!bare && <div
        className="pointer-events-none absolute inset-x-3 flex flex-col gap-2 transition-[bottom] duration-200 ease-out motion-reduce:transition-none @4xl:flex-row @4xl:items-end @4xl:justify-between"
        style={{ bottom: `max(${full ? 72 : 12}px, calc(var(--aniq-prep-top, 0px) - ${under - 8}px))` }}
      >
        <ul aria-label="Grupo" className={cn("pointer-events-auto m-0 flex min-w-0 max-w-full items-end gap-2 overflow-x-auto px-1 pb-0.5 pt-4", casting && "@max-4xl:hidden")}>
          {allies.map((w) => <HudCard key={w.key} w={w} state={w.ref.pc ? data.get(w.key)?.state : { v: data.get(w.key)?.hp ? { hp: data.get(w.key).hp } : undefined, c: data.get(w.key)?.conds }} view={view} vote={voteOf?.(w)} onOpen={() => onOpen(w.ref)} />)}
        </ul>
        {me && (
          <div className="flex min-w-0 flex-col gap-1.5">
            {mine.length > 1 && !battle.turn?.pc && (
              <div role="group" aria-label="Agir com" className="pointer-events-auto flex gap-1 self-start">
                {mine.map((m) => <button key={m.id} type="button" aria-pressed={m.id === me.id} onClick={() => setChosen(m.id)} className={cn("min-h-8 max-w-40 truncate rounded-lg px-2.5 text-xs font-semibold", PANEL, m.id === me.id && "border-primary bg-primary text-primary-foreground")}>{chars.get(m.id)?.name}</button>)}
              </div>
            )}
            <HudActions key={me.id} member={me} name={chars.get(me.id)?.name} battle={battle} groupId={groupId} bref={bref} leaderName={leaderName} onCasting={setCasting} rows={(full ? window.innerHeight : h) > 620 ? 2 : 1} />
          </div>
        )}
      </div>}
    </section>
  );
  // Em tela cheia sai da página, que pode ter transformações, e vai para o corpo do documento.
  return full ? createPortal(hud, document.body) : hud;
}
