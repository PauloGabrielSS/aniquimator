// Tela de combate do jogador: o mesmo painel do mestre (topo, lateral, ordem do combate em
// grupos, barra de baixo), montado só com o que o combate aberto manda para a mesa, e sem as
// funções de mestre. O jogador pede ações, aceita golpes, abre a própria ficha ao lado e vê
// o resumo dos outros.
import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowRight, Crosshair, Eye, Image as ImageIcon, Boxes, Clock, Hand, Vote, Droplet, ExternalLink, FileText, Heart, HeartCrack, Inbox, Minimize2, NotebookPen, PawPrint, PictureInPicture2, ScrollText, Settings2, Skull, Sparkles, Swords, Trash2, Users, WifiOff, X } from "lucide-react";
import PageLayout from "@/components/Layout";
import { EmptyState } from "@/components/shell/PageHeader";
import PageSkeleton from "@/components/shell/PageSkeleton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { useMedia } from "@/hooks/useMedia";
import { hudWanted, useCombatView } from "@/lib/combatView";
import { battleKey, battlePath, sendAction, sendVote, useBattle } from "@local-db/battles";
import { openCharTab } from "@/libs/charTabs";
import useBlurred from "@/hooks/useBlurred";
import { setAim, useAim } from "@/lib/aim";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { echoFlash, showToTable } from "@local-db/flashes";
import { REACTIONS } from "@/libs/tableFlash";
import { REACT_ICON } from "@/components/table/TableFx";
import { GROUPS_AVAILABLE, removeGroupEffect, useGroup } from "@local-db/groups";
import { useAuthState } from "@local-db/hooks-auth";
import { auth } from "@/firebase";
import CombatPanelSettings from "@/components/combatSim/CombatPanelSettings";
import { appConfirm } from "@/components/shell/appDialog";
import { toast } from "@/components/shell/toast";
import { damageType } from "@/libs/damageTypes";
import { statusName } from "@/libs/combat";


import BattleHeader from "@/components/combatSim/BattleHeader";
import CombatDock, { useCombatDock } from "@/components/combatSim/CombatDock";
import CombatPanel from "@/components/combatSim/CombatPanel";
import ActionTypes from "@/components/combatSim/ActionTypes";
import CondTags, { npcBoosts } from "@/components/combatSim/CondTags";
import MiniBar from "@/components/combatSim/order/MiniBar";
import { zoneTokens } from "@/components/combatSim/ZonesBoard";
import PlayerBoard from "@/components/combatSim/PlayerBoard";
import { usePlayerModel } from "@/lib/playerLayout";
import { PlayerTokenMenu } from "@/components/combatSim/TokenMenu";
import { guard } from "@/components/shell/ConfirmHost";
import { ZonesView } from "@/components/combatSim/ZoneMap";
import PcDetail from "@/components/combatSim/PcDetail";
import { groupStyle } from "@/components/combatSim/groupStyle";
import { TurnFx } from "@/components/battle/CardFx";
import { MomentBanner } from "@/components/battle/HitFx";
import KnownProfile from "@/components/battle/KnownProfile";
import SuperiorityBar from "@/components/battle/SuperiorityBar";
import BattleHud from "@/components/battle/BattleHud";
import SheetWindow from "@/components/battle/SheetWindow";
import { SceneDock } from "@/components/combatSim/FightDialogs";
import MyActions, { isDown, turnRef } from "@/components/battle/MyActions";
import RoundTimeline from "@/components/battle/RoundTimeline";
import { Hit } from "@/components/battle/BattleInbox";
import { roundState, since, useNow } from "@/components/battle/RoundPanel";
import { ProgressClock } from "@/components/player/informations/EditPlayerNotes";
import { NotesBody } from "@/components/combatSim/GeneralNotesDialog";
import { showPortrait } from "@/components/table/PortraitCard";
import { HEALTH, healthOf } from "@/libs/liveBattle";

const RANK = { now: 0, wait: 1, done: 2, skip: 2, down: 3 };
const STATE_TONE = { ok: "text-emerald-700 dark:text-emerald-300", hurt: "text-amber-700 dark:text-amber-300", crisis: "text-rose-700 dark:text-rose-300", down: "text-muted-foreground" };

/** Anotações do jogador para este combate, no mesmo formato das do mestre (vão para a conta). */
function useNotes(key) {
  const k = `aniq.battleNotes.${key}`;
  const [list, setList] = useState(() => {
    try {
      const raw = localStorage.getItem(k);
      if (!raw) return [];
      const v = JSON.parse(raw);
      return Array.isArray(v) ? v : [];
    } catch {
      // Formato antigo: um texto só vira uma anotação.
      const raw = localStorage.getItem(k);
      return raw ? [{ id: "note-1", title: "", body: raw, color: "default", createdAt: new Date().toISOString() }] : [];
    }
  });
  const save = (v) => {
    setList(v);
    try {
      if (v.length) localStorage.setItem(k, JSON.stringify(v));
      else localStorage.removeItem(k);
    } catch {
      /* fica só nesta tela */
    }
  };
  return [list, save];
}

function Face({ img, name, down, onClick, label }) {
  const Tag = img && onClick ? "button" : "span";
  return (
    <Tag {...(Tag === "button" && { type: "button", onClick, "aria-label": label, title: "Ver o retrato" })} className={cn("relative block size-12 shrink-0 overflow-hidden rounded-lg bg-muted", Tag === "button" && "cursor-zoom-in outline-none focus-visible:ring-2 focus-visible:ring-ring")}>
      {img ? <span className={cn("absolute inset-0 bg-cover bg-center", down && "grayscale")} style={{ backgroundImage: `url("${img}")` }} /> : <span className="grid size-full place-items-center text-sm font-bold text-muted-foreground">{(name || "?").slice(0, 2).toUpperCase()}</span>}
      {down && <span className="absolute inset-0 grid place-items-center bg-black/45 text-white"><Skull className="size-4" /></span>}
    </Tag>
  );
}

/** Marcas dos turnos: cheias as já usadas. */
function Dots({ turns, used }) {
  return (
    <span className="inline-flex max-w-[8.5rem] shrink-0 flex-wrap items-center justify-end gap-1" aria-label={`${used} de ${turns} turnos`}>
      {Array.from({ length: turns }, (_, i) => (
        <span key={i} className={cn("grid size-6 place-items-center rounded-full border text-[0.625rem] font-semibold tabular-nums", i < used ? "border-transparent bg-muted text-muted-foreground" : "border-primary/50 text-primary")}>{i + 1}</span>
      ))}
    </span>
  );
}

/** Um cartão da ordem do combate, no formato do mestre. */
function Row({ w, data, chars, view, onOpen, vote }) {
  const isPc = !!w.ref.pc;
  const aim = useAim();
  const aimed = !isPc && aim === w.ref.npc;
  const down = w.status === "down";
  const now = w.status === "now";
  const v = isPc ? data.state?.v : null;
  const state = isPc ? (v?.hp ? healthOf(v.hp[0], v.hp[1]) : null) : data.state;
  const conds = isPc ? data.state?.c || [] : data.conds || [];
  const ring = now && !["none", "bar", "tint"].includes(view.turnFx);
  const img = w.img;
  // Botão direito (ou toque longo) no cartão: menu no ponto do clique.
  const [menu, setMenu] = useState(null);
  const label = isPc ? w.name : data.name;
  return (
    <li className="list-none" data-react={w.key}>
      <div
        role="button"
        tabIndex={0}
        onClick={onOpen}
        onContextMenu={(e) => {
          e.preventDefault();
          const r = e.currentTarget.getBoundingClientRect();
          setMenu({ x: e.clientX - r.left, y: e.clientY - r.top });
        }}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
        className={cn(
          "relative isolate flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-2.5 outline-none transition-colors hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring",
          // O seu personagem: faixa na cor do tema à esquerda, fundo levemente tingido e o retrato com anel.
          w.mine && "overflow-hidden border-primary/60 bg-[linear-gradient(90deg,color-mix(in_oklab,var(--primary)_9%,var(--card)),var(--card)_55%)]",
          state === "crisis" && !down && "border-rose-500/50",
          aimed && "border-rose-500 ring-1 ring-rose-500/40",
          ring && "ring-2 ring-emerald-500/50",
          (down || w.status === "done" || w.status === "skip") && !now && "opacity-75"
        )}
      >
        {now && <TurnFx mode={view.turnFx} />}
        <DropdownMenu open={!!menu} onOpenChange={(v) => !v && setMenu(null)}>
          <DropdownMenuTrigger asChild>
            <span aria-hidden="true" tabIndex={-1} className="pointer-events-none absolute size-px" style={{ left: menu?.x || 0, top: menu?.y || 0 }} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-52" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem onSelect={onOpen}><Eye /> Ver o resumo</DropdownMenuItem>
            {img && <DropdownMenuItem onSelect={() => showPortrait({ name: label, img, sub: isPc ? "" : data.note || "" })}><ImageIcon /> Ver o retrato</DropdownMenuItem>}
            {!isPc && !down && <DropdownMenuItem onSelect={() => setAim(aimed ? null : w.ref.npc)}><Crosshair /> {aimed ? "Tirar a mira" : "Mirar neste alvo"}</DropdownMenuItem>}
            {vote && <DropdownMenuItem onSelect={vote.onVote}><Vote /> {vote.mine ? "Tirar o meu voto" : "Votar para agir"}</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
        {w.mine && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary" />}
        <span onClick={(e) => e.stopPropagation()} className={cn("block shrink-0", w.mine && "rounded-lg ring-2 ring-primary/70 ring-offset-2 ring-offset-card")}>
          <Face img={img} name={w.name} down={down} label={`Ver o retrato de ${w.name}`} onClick={() => showPortrait({ name: isPc ? w.name : data.name, img, sub: isPc ? "" : data.note || "" })} />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <p className="m-0 flex min-w-0 items-center gap-1.5 text-sm font-semibold leading-tight">
            <span className="min-w-[4rem] truncate" title={w.name}>{isPc ? w.name : data.name}</span>
            {!isPc && data.note && view.nickname !== false && <span className="min-w-0 max-w-[9rem] shrink truncate font-normal text-primary">{data.note}</span>}
            {view.tags !== false && (
              <span className={cn("shrink-0 rounded border px-1 text-[0.625rem] font-semibold", w.mine ? "border-primary bg-primary text-primary-foreground" : isPc ? "border-sky-500/40 bg-sky-500/10 text-sky-700 dark:text-sky-300" : "text-muted-foreground")}>{w.mine ? "Você" : isPc ? "Jogador" : "NPC"}</span>
            )}
            {state === "crisis" && !down && <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.6875rem] font-semibold text-rose-700 dark:text-rose-400"><HeartCrack className="size-3" /> Crise</span>}
          </p>
          {isPc && v ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {v.hp && <MiniBar icon={Heart} value={v.hp[0]} max={v.hp[1]} color="var(--aq-hp, #e11d48)" label="PV" className="min-w-28 flex-1" />}
              {v.mp && <MiniBar icon={Droplet} value={v.mp[0]} max={v.mp[1]} color="var(--aq-mp, #0284c7)" label="PM" className="min-w-28 flex-1" />}
              {v.ip && view.ip !== false && <MiniBar icon={Boxes} value={v.ip[0]} max={v.ip[1]} color="var(--aq-ip, #059669)" label="PI" className="min-w-28 flex-1" />}
            </div>
          ) : !isPc && data.hp ? (
            // O mestre liberou PV e PM dos NPCs.
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <MiniBar icon={Heart} value={data.hp[0]} max={data.hp[1]} color="var(--aq-hp, #e11d48)" label="PV" className="min-w-28 flex-1" />
              {data.mp?.[1] > 0 && <MiniBar icon={Droplet} value={data.mp[0]} max={data.mp[1]} color="var(--aq-mp, #0284c7)" label="PM" className="min-w-28 flex-1" />}
            </div>
          ) : !isPc && data.known?.seen ? (
            // Estudo: os PV e PM daquele momento, não os de agora.
            <div className="flex flex-col gap-1" title={`Visto no Estudo, na rodada ${data.known.seen.round}`}>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 opacity-80">
                <MiniBar icon={Heart} value={data.known.seen.hp} max={data.known.maxHp || 1} color="var(--aq-hp, #e11d48)" label="PV no Estudo" className="min-w-28 flex-1" />
                {data.known.maxMp > 0 && <MiniBar icon={Droplet} value={data.known.seen.mp} max={data.known.maxMp} color="var(--aq-mp, #0284c7)" label="PM no Estudo" className="min-w-28 flex-1" />}
              </div>
              <span className="text-[0.6875rem] text-muted-foreground">No Estudo, rodada {data.known.seen.round}{state ? <> · agora <b className={STATE_TONE[state]}>{HEALTH[state]}</b></> : null}</span>
            </div>
          ) : state ? (
            // Sem PV liberado nem Estudo: só o estado, sem barra.
            <span className={cn("text-xs font-semibold", STATE_TONE[state])}>{HEALTH[state]}</span>
          ) : null}
          {(conds.length > 0 || (!isPc && data.dice) || (isPc && data.state?.p)) && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <CondTags list={conds} boosts={!isPc ? npcBoosts({ combatStats: { dice: data.dice } }) : []} bonus={isPc ? data.state?.b : undefined} mode={view.statusMode} />
              {isPc && data.state?.p && view.companion !== "separate" && (
                <span className="inline-flex items-center gap-1 text-muted-foreground"><PawPrint className="size-3 text-emerald-600" /> {data.state.p.n}{data.state.p.hp && <span className="tabular-nums"> {data.state.p.hp[0]}/{data.state.p.hp[1]}</span>}</span>
              )}
            </div>
          )}
        </div>
        {vote && (
          <button
            type="button"
            onClick={(e) => (e.stopPropagation(), vote.onVote())}
            aria-pressed={vote.mine}
            aria-label={vote.mine ? `Tirar o seu voto em ${w.name} (${vote.n} votos)` : `Votar em ${w.name} para agir (${vote.n} votos)`}
            title={vote.mine ? "Seu voto (tocar tira)" : "Votar para agir"}
            className={cn("inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border px-2 text-xs font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring", vote.mine ? "border-primary bg-primary text-primary-foreground" : "hover:bg-accent")}
          >
            <Vote className="size-3.5" /> {vote.mine ? "Seu voto" : "Votar"}
            {vote.n > 0 && <span className={cn("rounded px-1 tabular-nums", vote.mine ? "bg-primary-foreground/20" : "bg-muted")}>{vote.n}</span>}
          </button>
        )}
        {!isPc && !down && (
          // Mirar: o próximo ataque, feitiço ou ação já abre com este alvo marcado.
          // A dica aparece na hora (o title do navegador demora segundos).
          <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setAim(aimed ? null : w.ref.npc);
              if (!aimed) toast(`Alvo: ${data?.name || w.name}. Ataques e feitiços já abrem nele.`, "info", 3500);
            }}
            aria-pressed={aimed}
            aria-label={aimed ? `Tirar a mira de ${data?.name || w.name}` : `Mirar em ${data?.name || w.name}`}
            className={cn("grid size-8 shrink-0 place-items-center rounded-lg border outline-none focus-visible:ring-2 focus-visible:ring-ring", aimed ? "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300" : "text-muted-foreground hover:bg-accent hover:text-foreground")}
          >
            <Crosshair className="size-4" />
          </button>
          </TooltipTrigger>
          <TooltipContent side="top">{aimed ? "Alvo marcado (tocar tira)" : "Mirar: ataques e feitiços já abrem neste alvo"}</TooltipContent>
          </Tooltip>
        )}
        {!down && <Dots turns={w.turns} used={w.used} />}
      </div>
    </li>
  );
}

const Sep = ({ children }) => (
  <li className="flex list-none items-center gap-2 px-1 text-[0.625rem] font-semibold uppercase tracking-wider text-muted-foreground" aria-hidden="true">
    <span className="h-px flex-1 bg-border" /> {children} <span className="h-px flex-1 bg-border" />
  </li>
);

/** Um grupo do combate: título com cor e ícone, turnos e os cartões em ordem. */
function GroupColumn({ g, title, list, data, chars, view, on, battle, onOpen, voteOf }) {
  const st = groupStyle({ groupStyle: battle.styles }, g);
  const Icon = st.Icon;
  const used = list.reduce((s, w) => s + w.used, 0);
  const total = list.reduce((s, w) => s + (w.status === "down" ? w.used : w.turns), 0);
  const sorted = [...list].sort((a, b) => RANK[a.status] - RANK[b.status]);
  const items = [];
  let last = null;
  sorted.forEach((w) => {
    const band = RANK[w.status];
    if (last !== null && band !== last && band >= 2) items.push(<Sep key={`sep${band}`}>{band === 2 ? "Já agiram" : "Caídos"}</Sep>);
    last = band;
    items.push(<Row key={w.key} w={w} data={data.get(w.key)} chars={chars} view={view} onOpen={() => onOpen(w.ref)} vote={voteOf?.(w)} />);
  });
  return (
    <section aria-label={title} className={cn("flex min-w-0 flex-col gap-2 rounded-2xl border p-2.5", st.soft)}>
      <h3 className={cn("m-0 flex flex-wrap items-center gap-2 px-1 text-sm font-semibold", st.text)}>
        <Icon className="size-4" /> {title}
        {total > 0 && <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-medium tabular-nums text-muted-foreground">Turnos {used}/{total}</span>}
        {on && <span className="text-[0.6875rem] font-semibold">É a vez deles</span>}
      </h3>
      {items.length ? <ul className="m-0 flex flex-col gap-2 p-0">{items}</ul> : <p className="m-0 px-1 py-4 text-center text-xs text-muted-foreground">Ninguém à vista.</p>}
    </section>
  );
}

/** Reação rápida: aparece em cima do cartão na tela de todos. */
function sendReact(groupId, card) {
  const full = { kind: "react", ...card };
  echoFlash(full);
  showToTable(groupId, full).catch((e) => toast.error(e.message));
}

/** A ficha completa numa janela embutida: ela se ajusta à largura do painel como numa tela daquele tamanho. */
const FullSheet = ({ id, still }) => (
  <iframe key={id} title="Ficha completa" src={`${window.location.pathname}?janela=extra#/pc-gallery/${encodeURIComponent(id)}?embed=1`} className={cn("min-h-0 w-full flex-1 border-0 bg-background", still && "pointer-events-none")} />
);

/** Painel ao lado: a própria ficha (editável) ou o resumo de outro personagem ou NPC. */
function Peek({ peek, battle, chars, isMobile, onClose, onFull, groupId, me }) {
  if (!peek) return null;
  const member = peek.pc ? battle.party.find((m) => m.id === peek.pc) : null;
  if (member?.mine) return <PcDetail id={peek.pc} isMobile={isMobile} width="24rem" self onClose={onClose} onOpenFull={() => onFull(peek.pc)} />;
  const n = peek.npc ? battle.npcs.find((x) => x.key === peek.npc) : null;
  const c = member ? chars.get(member.id) : null;
  const name = n ? n.name : c?.name || "Personagem";
  const img = n ? n.img : c?.info?.imgurl;
  const v = member?.state?.v;
  const state = n ? n.state : v?.hp ? healthOf(v.hp[0], v.hp[1]) : null;
  const body = (
    <>
      <div className="flex items-center gap-2">
        <p className="m-0 min-w-0 flex-1 truncate text-base font-semibold">{name}{n?.note && <span className="ml-1 font-normal text-primary">{n.note}</span>}</p>
        <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fechar"><X /></Button>
      </div>
      <div className="aq-scroll-fade -mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 pb-2">
        {img && <button type="button" onClick={() => showPortrait({ name, img, sub: n?.note || "" })} className="relative aspect-[5/6] w-full cursor-zoom-in overflow-hidden rounded-xl bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring" aria-label={`Ver o retrato de ${name}`}><span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${img}")` }} /></button>}
        {state && <p className={cn("m-0 text-sm font-semibold", STATE_TONE[state])}>{HEALTH[state]}{n?.hp && <span className="ml-2 font-normal tabular-nums text-foreground">{n.hp[0]}/{n.hp[1]} PV{n.mp?.[1] > 0 && ` · ${n.mp[0]}/${n.mp[1]} PM`}</span>}</p>}
        {n && !n.hp && n.known?.seen && (
          <p className="m-0 text-xs text-muted-foreground">
            No Estudo (rodada {n.known.seen.round}): <b className="tabular-nums text-foreground">{n.known.seen.hp}/{n.known.maxHp} PV</b>
            {n.known.maxMp > 0 && <> e <b className="tabular-nums text-foreground">{n.known.seen.mp}/{n.known.maxMp} PM</b></>}
          </p>
        )}
        {v && (
          <div className="flex flex-col gap-1.5">
            {v.hp && <MiniBar icon={Heart} value={v.hp[0]} max={v.hp[1]} color="var(--aq-hp, #e11d48)" label="PV" />}
            {v.mp && <MiniBar icon={Droplet} value={v.mp[0]} max={v.mp[1]} color="var(--aq-mp, #0284c7)" label="PM" />}
            {v.ip && <MiniBar icon={Boxes} value={v.ip[0]} max={v.ip[1]} color="var(--aq-ip, #059669)" label="PI" />}
          </div>
        )}
        <CondTags list={n ? n.conds || [] : member?.state?.c || []} boosts={n ? npcBoosts({ combatStats: { dice: n.dice } }) : []} bonus={n ? undefined : member?.state?.b} mode="full" />
        {/* Reação rápida: aparece em cima do cartão na tela de todos. */}
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label={`Reagir a ${name}`}>
          {REACTIONS.map(([r, label]) => {
            const Icon = REACT_ICON[r];
            return (
              <button
                key={r}
                type="button"
                title={label}
                aria-label={`${label} para ${name}`}
                onClick={() => sendReact(groupId, { r, by: me || "Alguém", to: peek.pc ? `pc:${peek.pc}` : peek.npc, toName: name })}
                className="grid size-9 place-items-center rounded-lg border bg-background text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Icon className="size-4" />
              </button>
            );
          })}
        </div>
        {n && (n.known ? <KnownProfile p={n.known} /> : <p className="m-0 rounded-xl border border-dashed px-3 py-4 text-center text-xs text-muted-foreground">A mesa ainda não estudou este adversário. Um teste de Estudo revela patente, PV e o que mais o resultado alcançar.</p>)}
        {member && !v && <p className="m-0 text-xs text-muted-foreground">O mestre não mostra PV, PM e PI dos outros nesta mesa.</p>}
      </div>
    </>
  );
  if (isMobile)
    return (
      <Dialog open onOpenChange={(x) => !x && onClose()}>
        <DialogContent className="tw flex max-h-[85vh] flex-col gap-3 p-3">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">Resumo do personagem</DialogDescription>
          {body}
        </DialogContent>
      </Dialog>
    );
  return <aside aria-label={name} className="tw flex h-full w-80 min-w-[280px] shrink-0 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground">{body}</aside>;
}

/** Relógio que o mestre mostra sem as seções: só avisa que ele existe, sem nenhum progresso. */
export function VagueClock({ clock }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-background/60 p-2.5">
      <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full border-2 border-dashed text-muted-foreground">
        <Clock className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="m-0 break-words text-sm font-semibold">Relógio</p>
        <p className="m-0 text-xs text-muted-foreground">Há um relógio correndo neste combate.</p>
      </div>
    </div>
  );
}

/** Preferência guardada (vai para a conta pelo prefsSync). */
function useStored(key, initial) {
  const [v, setV] = useState(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw == null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  const set = (x) => {
    setV(x);
    try {
      localStorage.setItem(key, JSON.stringify(x));
    } catch {
      /* só nesta tela */
    }
  };
  return [v, set];
}

const ACTION_STATUS = { pending: ["Esperando o mestre", "text-amber-700 dark:text-amber-300"], done: ["Feito", "text-emerald-700 dark:text-emerald-300"], declined: ["Recusado", "text-rose-700 dark:text-rose-300"], cancelled: ["Cancelado", "text-muted-foreground"] };
const HIT_STATUS = { pending: ["Para aceitar", "text-amber-700 dark:text-amber-300"], accepted: ["Aceito", "text-emerald-700 dark:text-emerald-300"], declined: ["Recusado", "text-rose-700 dark:text-rose-300"], cancelled: ["Cancelado pelo mestre", "text-muted-foreground"] };
const HIT_WHAT = { damage: "de dano", heal: "PV de cura", mploss: "PM perdidos", mpgain: "PM recuperados" };
const clock = (at) => (at ? new Date(at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "");

/** Histórico do seu personagem neste combate: os seus pedidos e o que o mestre mandou. */
function History({ battle, chars }) {
  const npcName = (k) => battle.npcs.find((n) => n.key === k)?.name || "alvo";
  const items = [
    ...(battle.actions || []).map((a) => ({ at: a.at, key: `a${a.id}`, a })),
    ...(battle.hits || []).map((h) => ({ at: h.at, key: `h${h.id}`, h })),
  ].sort((x, y) => (y.at || 0) - (x.at || 0));
  if (!items.length) return <p className="m-0 text-sm text-muted-foreground">Ainda nada neste combate. Os seus pedidos e o que o mestre mandar para o seu personagem aparecem aqui.</p>;
  return (
    <ol className="m-0 flex list-none flex-col gap-2 p-0">
      {items.map(({ key, a, h, at }) => {
        if (a) {
          const [label, tone] = ACTION_STATUS[a.status] || ACTION_STATUS.pending;
          return (
            <li key={key} className="flex flex-col gap-1 rounded-xl border p-2.5 text-sm">
              <span className="flex items-start gap-2">
                <Swords className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 break-words font-medium">{a.title}{a.name && <span className="font-normal text-muted-foreground"> · {a.name}</span>}</span>
                <span className="shrink-0 text-[0.6875rem] tabular-nums text-muted-foreground">{clock(at)}</span>
              </span>
              <span className={cn("text-xs font-semibold", tone)}>{label}{a.total != null && <span className="ml-1.5 font-normal text-muted-foreground">resultado {a.total}</span>}</span>
              {a.results && Object.keys(a.results).length > 0 && (
                <span className="flex flex-wrap gap-1.5 text-xs">
                  {Object.entries(a.results).map(([k, r]) => <span key={k} className={cn("rounded-md px-1.5", r === "hit" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>{npcName(k)}: {r === "hit" ? "acertou" : "errou"}</span>)}
                </span>
              )}
              {a.note && <span className="text-xs text-muted-foreground">Mestre: {a.note}</span>}
            </li>
          );
        }
        const [label, tone] = HIT_STATUS[h.status] || HIT_STATUS.pending;
        return (
          <li key={key} className="flex flex-col gap-1 rounded-xl border p-2.5 text-sm">
            <span className="flex items-start gap-2">
              <Inbox className="mt-0.5 size-3.5 shrink-0 text-rose-600" />
              <span className="min-w-0 flex-1 break-words font-medium">
                {h.from || "O mestre"} → {chars.get(h.charId)?.name || "seu personagem"}
                <span className="font-normal text-muted-foreground">{h.amount ? ` · ${h.amount} ${HIT_WHAT[h.mode] || ""}${h.type ? ` (${damageType(h.type)?.label || h.type})` : ""}` : ""}{h.conds?.length ? ` · ${h.conds.map(statusName).join(", ")}` : ""}</span>
              </span>
              <span className="shrink-0 text-[0.6875rem] tabular-nums text-muted-foreground">{clock(at)}</span>
            </span>
            <span className={cn("text-xs font-semibold", tone)}>{label}{h.taken && <span className="ml-1.5 font-normal text-muted-foreground">{h.taken}</span>}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Pedidos: o que o mestre mandou para aceitar e o que os aliados ativaram nos seus personagens. */
const KIND_LABEL = { attack: "Ataque", spell: "Feitiço", study: "Estudo", objective: "Teste", init: "Iniciativa", join: "Entrar no combate", claim: "Tomar a ação", fabula: "Ponto de Fabula", note: "Ação" };

function Requests({ hits, effects, bref, groupId, chars, declined = [], onDismiss }) {
  if (!hits.length && !effects.length && !declined.length)
    return <p className="m-0 text-sm text-muted-foreground">Nenhum pedido agora. Quando o mestre mandar dano, cura ou condição, ou um aliado ativar uma magia ou habilidade no seu personagem, aparece aqui.</p>;
  return (
    <div className="flex flex-col gap-3">
      {declined.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Negados pelo mestre</h3>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {declined.map((a) => (
              <li key={a.id} className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/5 p-2.5 text-sm">
                <X className="mt-0.5 size-4 shrink-0 text-rose-600" />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium">{a.title || KIND_LABEL[a.kind] || "Pedido"}</span>
                  <span className="block text-xs text-muted-foreground">{KIND_LABEL[a.kind] || "Pedido"} de {chars.get(a.charId)?.name || a.name || "você"} · negado{a.note ? `: ${a.note}` : ""}</span>
                </span>
                <Button size="icon-sm" variant="ghost" aria-label={`Dispensar o aviso de ${a.title || "pedido"}`} title="Dispensar" onClick={() => onDismiss(a.id)}><X /></Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {hits.map((h) => <Hit key={h.id} hit={h} groupId={bref} queue={1} />)}
      {effects.length > 0 && (
        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Dos aliados</h3>
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {effects.map((e) => (
              <li key={e.id} className="flex items-start gap-2 rounded-xl border border-violet-500/40 bg-violet-500/5 p-2.5 text-sm">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-violet-600" />
                <span className="min-w-0 flex-1">
                  <span className="block break-words font-medium">{e.title}</span>
                  <span className="block text-xs text-muted-foreground">{e.fromName || "Um aliado"} em {chars.get(e.targetId)?.name || "você"}{e.duration ? ` · ${e.duration}` : ""}</span>
                  {e.text && <span className="mt-1 block whitespace-pre-line break-words text-xs">{e.text}</span>}
                </span>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Tirar ${e.title}`}
                  title="Tirar este efeito"
                  onClick={async () => {
                    if (!(await appConfirm({ title: `Tirar ${e.title}?`, text: "O efeito sai da sua ficha e da lista da mesa.", ok: "Tirar", danger: true }))) return;
                    removeGroupEffect(groupId, e.id).catch((err) => toast.error(err.message));
                  }}
                >
                  <Trash2 />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A ficha completa ao lado, com a divisão do meio arrastável. */
function SplitSheet({ id, ratio, onRatio, onCompact, onClose, onPage, children }) {
  const box = useRef(null);
  const [dragging, setDragging] = useState(false); // a janela da ficha não pode engolir o arrasto
  const drag = (e) => {
    const rect = box.current?.getBoundingClientRect();
    if (!rect) return;
    e.preventDefault();
    const move = (ev) => onRatio(Math.min(0.7, Math.max(0.3, (ev.clientX - rect.left) / rect.width)));
    const up = () => (setDragging(false), window.removeEventListener("pointermove", move), window.removeEventListener("pointerup", up));
    setDragging(true);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  return (
    <div ref={box} className="flex min-w-0 flex-1 gap-0">
      <div className="flex min-w-0 flex-col" style={{ flexBasis: `${ratio * 100}%`, flexGrow: 0, flexShrink: 0 }}>{children}</div>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Divisão entre a ordem do combate e a ficha"
        aria-valuemin={30}
        aria-valuemax={70}
        aria-valuenow={Math.round(ratio * 100)}
        tabIndex={0}
        onPointerDown={drag}
        onKeyDown={(e) => (e.key === "ArrowLeft" ? onRatio(Math.max(0.3, ratio - 0.05)) : e.key === "ArrowRight" ? onRatio(Math.min(0.7, ratio + 0.05)) : null)}
        className="group flex w-3 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none"
      >
        <span className="h-16 w-1 rounded-full bg-border transition-colors group-hover:bg-primary/60 group-focus-visible:bg-primary" />
      </div>
      <section aria-label="Ficha completa" className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card text-card-foreground">
        <header className="flex items-center gap-1 border-b px-3 py-1.5">
          <FileText className="size-4 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm font-semibold">Ficha completa</span>
          <Button size="sm" variant="ghost" onClick={onCompact} title="Voltar para a ficha compacta"><Minimize2 /> Compacta</Button>
          <Button size="icon-sm" variant="ghost" onClick={onPage} aria-label="Abrir a ficha na página dela" title="Abrir na página"><ExternalLink /></Button>
          <Button size="icon-sm" variant="ghost" onClick={onClose} aria-label="Fechar a ficha"><X /></Button>
        </header>
        <FullSheet id={id} still={dragging} />
      </section>
    </div>
  );
}

const SIDE = [0.24, 0.6]; // a ficha ao lado nunca toma mais que isto da tela
/** Puxador entre o mapa e a ficha ao lado: arrastar (ou as setas) escolhe quanto a ficha ocupa. */
function SideHandle({ value, onChange }) {
  const set = (v) => onChange(Math.round(Math.max(SIDE[0], Math.min(SIDE[1], v)) * 1000) / 1000);
  const drag = (e) => {
    if (e.button > 0) return;
    const el = e.currentTarget;
    const r = el.parentElement.getBoundingClientRect();
    el.setPointerCapture?.(e.pointerId); // a ficha completa é outra página: sem isto ela engoliria o arrasto
    const move = (m) => set((r.right - m.clientX) / r.width);
    const stop = () => ["pointermove", "pointerup", "pointercancel"].forEach((n, i) => el.removeEventListener(n, i ? stop : move));
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stop);
    el.addEventListener("pointercancel", stop);
  };
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Largura da ficha ao lado do mapa"
      aria-valuemin={SIDE[0] * 100}
      aria-valuemax={SIDE[1] * 100}
      aria-valuenow={Math.round(value * 100)}
      tabIndex={0}
      title="Arraste para mudar a largura da ficha"
      onPointerDown={drag}
      onDoubleClick={() => set(0.36)}
      onKeyDown={(e) => (e.key === "ArrowLeft" ? set(value + 0.03) : e.key === "ArrowRight" ? set(value - 0.03) : null)}
      className="tw group -mx-2 flex w-4 shrink-0 cursor-col-resize touch-none items-center justify-center outline-none"
    >
      <span className="h-16 w-1 rounded-full bg-border transition-colors group-hover:bg-primary/60 group-focus-visible:bg-primary" />
    </div>
  );
}

const Bare = ({ children }) => <>{children}</>;

/**
 * Sem props, lê a mesa e o encontro do endereço antigo (/battle/...). Com `bare`, vem de dentro
 * da tela do combate (/combat-sim/<encontro>), que já tem o Layout.
 */
/** `masterView`: o mestre vendo a própria luta como a mesa vê. `battle` é a prévia (combate ainda
 * não aberto); sem ela, lê o combate aberto como um jogador. `onBack` volta ao painel do mestre. */
export default function PlayerCombat({ groupId: gidProp, encounterId: eidProp, bare = false, masterView = null } = {}) {
  const params = useParams();
  const groupId = gidProp || params.groupId;
  const encounterId = eidProp || params.encounterId;
  const Layout = bare ? Bare : PageLayout;
  const bref = battleKey(groupId, encounterId);
  const navigate = useNavigate();
  const isMobile = useMedia("(max-width: 899.95px)");
  const view = useCombatView();
  const now = useNow(30000);
  const { group, loaded: groupLoaded } = useGroup(groupId);
  const fetched = useBattle(masterView?.battle ? null : bref);
  const received = masterView?.battle || fetched.battle;
  // O mestre recebe tudo: ao ver como jogador, os personagens ocultos saem daqui.
  const veiled = new Set(masterView ? (group?.characters || []).filter((c) => c.groupHidden).map((c) => c.id) : []);
  const battle = received && veiled.size ? { ...received, party: received.party.filter((m) => !veiled.has(m.id)), log: (received.log || []).filter((x) => !veiled.has(x.pc)), turn: veiled.has(received.turn?.pc) ? { hidden: true } : received.turn } : received;
  const loaded = masterView?.battle ? true : fetched.loaded;
  const offline = masterView?.battle ? false : fetched.offline;
  const [dock, toggleDock] = useCombatDock();
  const model = usePlayerModel();
  const [peek, setPeek] = useState(null);
  const [notes, setNotes] = useNotes(bref);
  const [user] = useAuthState(auth);
  const [sheetMode, setSheetMode] = useStored("aniq.battleSheet", "compact"); // ficha ao lado: compacta ou completa
  const [ratio, setRatio] = useStored("aniq.battleSplit", 0.5); // divisão entre a ordem e a ficha completa
  const [settings, setSettings] = useState(false);
  const hud = hudWanted(view, battle?.board && (battle.board.hud || battle.board.bg !== "none")) || (!!battle?.calm && view.hudMode !== "never"); // no cenário, sempre o mapa // o mapa vira o fundo, com o combate por cima
  const aim = useAim();
  const [mapOnly, setMapOnly] = useState(false); // só o mapa, sem a HUD
  const [beside, setBeside] = useStored("aniq.battleSheetBeside", false); // na HUD, a ficha ao lado do mapa em vez da janela
  const [sideWidth, setSideWidth] = useStored("aniq.battleSheetWidth", 0.36); // parte da tela que a ficha ao lado ocupa
  const [hudFull, setHudFull] = useState(false);
  const [joining, setJoining] = useState(false);
  // O plano de fundo que o mestre escolheu aparece aqui também, por dentro dos blocos.
  const bgBlur = useBlurred(battle?.bg);
  const chars = new Map((group?.characters || []).map((c) => [c.id, c]));
  // Ao entrar no combate, a lateral abre nas ações (uma vez), se nada estiver aberto.
  // Como o combate do mestre, a tela do jogador vira uma aba na barra do topo.
  useEffect(() => {
    if (battle?.title) openCharTab(encounterId ? { type: "combat", id: encounterId, name: battle.title } : { type: "battle", id: bref, name: battle.title });
  }, [bref, battle?.title]);
  useEffect(() => {
    if (battle && !dock && !hud && view.dockMode !== "hover") toggleDock("pedidos", true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!battle]);
  const back = masterView ? <Button variant="outline" onClick={masterView.onBack}>Voltar ao painel do mestre</Button> : <Button variant="outline" className="aq-arrow" onClick={() => navigate(group ? `/groups/${groupId}` : "/groups")}>{group ? "Voltar à mesa" : "Ver minhas mesas"} <ArrowRight /></Button>;

  // Pedido negado pelo mestre: aviso na hora (só os que chegam depois de abrir a tela) e a lista em Pedidos.
  const [dismissed, setDismissed] = useState(() => new Set());
  const myDeclined = (battle?.actions || []).filter((a) => a.status === "declined" && (a.uid ? a.uid === user?.uid : battle.party.some((m) => m.mine && m.id === a.charId)));
  const seenDeclined = useRef(null);
  useEffect(() => {
    const ids = myDeclined.map((a) => a.id);
    if (seenDeclined.current) myDeclined.filter((a) => !seenDeclined.current.has(a.id)).forEach((a) => {
      navigator.vibrate?.(40);
      toast(`O mestre negou: ${a.title || KIND_LABEL[a.kind] || "pedido"}${a.note ? ` (${a.note})` : ""}`, "error", 8000);
    });
    seenDeclined.current = new Set(ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myDeclined.map((a) => a.id).join()]);
  // Lembrete do lado: quando vira a vez dos jogadores e um personagem seu ainda não agiu.
  // (A própria vez já tem a faixa "Sua vez!" com vibração.)
  const sideOpen = !!battle && battle.side === "pc" && !battle.turn && battle.party.some((m) => m.mine && !m.acted && !isDown(m));
  const sideKey = sideOpen ? `${battle.round}` : "";
  const lastSide = useRef("");
  useEffect(() => {
    if (!sideKey || lastSide.current === sideKey) return;
    lastSide.current = sideKey;
    navigator.vibrate?.(40);
    toast("Vez dos jogadores: vote em quem age ou tome a ação.", "info", 6000);
  }, [sideKey]);
  if (!masterView?.battle && (!GROUPS_AVAILABLE || (groupLoaded && !group)))
    return <Layout><div className="tw py-8"><EmptyState icon={Swords} title="Você não está nesta mesa" description="Entre com a sua conta e peça o código de convite ao mestre." action={back} /></div></Layout>;
  if (!loaded) return <Layout fullWidth><PageSkeleton kind="battle" /></Layout>;
  if (!battle)
    return <Layout><div className="tw py-8"><EmptyState icon={Swords} title="Este combate não está aberto" description="O mestre pode ter encerrado. Os combates abertos da mesa ficam na aba Combates." action={back} /></div></Layout>;

  const { allies, enemies } = roundState(battle, chars);
  const data = new Map([...battle.party.map((m) => [`pc:${m.id}`, m]), ...battle.npcs.map((n) => [n.key, n])]);
  const mine = battle.party.filter((m) => m.mine && chars.has(m.id));
  const hits = (battle.hits || []).filter((h) => h.status === "pending");
  // Efeitos que os aliados ativaram nos seus personagens da luta.
  const myIds = new Set(mine.map((m) => m.id));
  const allyEffects = ((group && group.effects) || []).filter((e) => myIds.has(e.targetId) && e.fromUid !== user?.uid);
  // Personagens seus na mesa que ainda não estão no combate: podem pedir para entrar.
  const outside = masterView ? [] : [...chars.values()].filter((c) => c.uid === user?.uid && !battle.party.some((m) => m.id === c.id));
  // Vez dos jogadores sem ninguém agindo: cada um vota em quem age (o mais votado age) ou toma a ação.
  const votes = battle.votes;
  const voteOf = (w) =>
    votes && w.ref.pc && w.status === "wait" && mine.length
      ? { n: votes.count?.[w.ref.pc] || 0, mine: votes.mine === w.ref.pc, onVote: () => sendVote(bref, votes.mine === w.ref.pc ? null : w.ref.pc).catch((e) => toast.error(e.message)) }
      : null;
  const myWaiting = mine.find((m) => !m.acted && allies.some((w) => w.ref.pc === m.id && w.status === "wait"));
  const claimed = myWaiting && (battle.actions || []).some((a) => a.kind === "claim" && a.charId === myWaiting.id && a.status === "pending");
  const takeTurn = () =>
    sendAction(bref, { ref: `claim-${battle.openedAt}-${myWaiting.id}-${battle.round}`, charId: myWaiting.id, name: chars.get(myWaiting.id)?.name || "Personagem", kind: "claim", title: "Vai agir" }).catch((e) => toast.error(e.message));
  const joinPending = (battle.actions || []).filter((a) => a.kind === "join" && a.status === "pending").map((a) => a.charId);
  const askJoin = async (c) => {
    setJoining(true);
    try {
      await sendAction(bref, { ref: `join-${battle.openedAt}-${c.id}`, charId: c.id, name: c.name, kind: "join", title: "Quer entrar no combate" });
      toast.success(`Pedido enviado: ${c.name} quer entrar no combate.`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setJoining(false);
    }
  };
  const t = battle.turn;
  const myTurn = !!t?.pc && battle.party.find((m) => m.id === t.pc)?.mine;
  const all = [...allies, ...enemies];
  const current = all.find((w) => w.status === "now");
  const left = all.filter((w) => w.status === "wait").length;
  const names = { pc: battle.groups?.pc || "Jogadores", npc: battle.groups?.npc || "Adversários" };
  const fullOwn = !hud && !isMobile && sheetMode === "full" && peek?.pc && battle.party.some((m) => m.id === peek.pc && m.mine);
  const full = hud && hudFull;
  const openDock = (id) => (setHudFull(false), toggleDock(id, true)); // a lateral fica atrás da tela cheia
  const mapInline = !!battle.board && (hud || ((model === "map-top" || model === "map-side") && !fullOwn));
  const timeline = (battle.log || []).flatMap((x) => {
    const w = all.find((y) => y.key === (x.pc ? `pc:${x.pc}` : x.npc));
    return w ? [{ key: w.key, name: w.name, img: w.img, skip: !!x.skip, side: w.side }] : [];
  });
  const declinedShown = myDeclined.filter((a) => !dismissed.has(a.id));
  const sideText = battle.turn?.hidden ? "Esperando o mestre" : { pc: "Vez dos jogadores: quem vai agir?", npc: "Vez dos adversários", end: "Todos agiram nesta rodada" }[battle.side] || "Esperando o mestre";

  const me = mine[0] ? chars.get(mine[0].id)?.name : user?.displayName;
  /** Itens do menu de um token do mapa. */
  const tokenMenu = (key, everything) => {
    const w = all.find((x) => x.key === key);
    if (!w) return null;
    return (
      <PlayerTokenMenu
        w={w}
        all={everything}
        aimed={aim === key}
        vote={voteOf(w)}
        calm={battle.calm}
        onAim={() => setAim(aim === key ? null : key)}
        onOpen={() => setPeek(w.ref)}
        onPortrait={() => showPortrait({ name: w.name, img: w.img, sub: "" })}
        onReact={(kind) => sendReact(groupId, { r: kind, by: me || "Alguém", to: key, toName: w.name })}
        onEndTurn={w.mine && w.status === "now" ? () => guard({ title: "Encerrar o seu turno?", ok: "Encerrar" }, () => sendAction(bref, { ref: turnRef(battle, w.ref.pc), charId: w.ref.pc, name: w.name, kind: "turn", title: "Fim do turno" }).catch((e) => toast.error(e.message))) : undefined}
      />
    );
  };
  const tabs = [
    {
      id: "pedidos",
      label: "Pedidos",
      title: "Pedidos para você",
      icon: Inbox,
      count: hits.length + allyEffects.length + declinedShown.length || null,
      ping: hits.length > 0,
      pingLabel: `Pedidos: ${hits.length} para aceitar`,
      divider: true,
      body: <Requests hits={hits} effects={allyEffects} declined={declinedShown} onDismiss={(id) => setDismissed((s) => new Set([...s, id]))} bref={bref} groupId={groupId} chars={chars} />,
      width: "24rem",
    },
    // Na HUD, as ações já estão na tela.
    ...(hud && mine.length ? [] : [{
      id: "acoes",
      label: "Ações",
      title: "Minhas ações",
      icon: Swords,
      ping: myTurn,
      pingLabel: "Ações: é a sua vez",
      body: mine.length ? (
        <div className="flex flex-col gap-3">{mine.map((m) => <MyActions key={m.id} member={m} battle={battle} groupId={groupId} battleRef={bref} leaderName={chars.get(battle.init?.leader)?.name} />)}</div>
      ) : (
        <p className="m-0 text-sm text-muted-foreground">Nenhum personagem seu está neste combate. Peça para entrar pela barra de baixo.</p>
      ),
      width: "24rem",
    }]),
    {
      id: "history",
      label: "Histórico",
      title: "Histórico do seu personagem",
      icon: ScrollText,
      body: <History battle={battle} chars={chars} />,
    },
    ...(battle.board && !battle.zones?.length ? [] : [{
      id: "zones",
      label: "Zonas",
      icon: Users,
      count: battle.zones?.length || null,
      body: battle.zones?.length ? <ZonesView zones={battle.zones} tokens={zoneTokens(battle, chars)} /> : <p className="m-0 text-sm text-muted-foreground">O mestre não marcou zonas neste combate.</p>,
    }]),
    ...(battle.board && !(mapInline)
      ? [
          {
            id: "board",
            label: "Mapa",
            icon: Crosshair,
            count: battle.board.pins.length || null,
            body: <PlayerBoard battle={battle} chars={chars} bref={bref} aim={aim} menu={tokenMenu} />,
          },
        ]
      : []),
    {
      id: "clocks",
      label: "Relógios",
      icon: Clock,
      count: battle.clocks.length || null,
      body: battle.clocks.length ? (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {battle.clocks.map((c, i) => <li key={i}>{c.vague ? <VagueClock clock={c} /> : <ProgressClock clock={{ name: c.name, sections: c.sections, state: Array.from({ length: c.sections }, (_, j) => j < c.filled) }} />}</li>)}
        </ul>
      ) : <p className="m-0 text-sm text-muted-foreground">Nenhum relógio à vista.</p>,
    },
    {
      id: "notes",
      label: "Anotações",
      icon: NotebookPen,
      count: notes.length || null,
      body: (
        <>
          <p className="m-0 -mt-1 text-[0.6875rem] text-muted-foreground">Só você vê. Salvam sozinhas.</p>
          <NotesBody key={bref} onSave={setNotes} notes={notes} maxNotesCount={5} maxNoteLength={500} />
        </>
      ),
    },
  ];

  // Na HUD, a própria ficha abre numa janela no meio da tela, ou ao lado do mapa.
  const ownPeek = hud && peek?.pc && battle.party.some((m) => m.id === peek.pc && m.mine) ? peek.pc : null;
  const sheetFull = sheetMode === "full";
  const ownSheet = () => (sheetFull ? <FullSheet id={ownPeek} /> : <PcDetail id={ownPeek} self bare />);
  // Personagens da pessoa que ainda não estão aqui.
  const join =
    outside.length > 0 &&
    (outside.length === 1 ? (
      <Button size="sm" variant={mine.length ? "ghost" : "default"} disabled={joining || joinPending.includes(outside[0].id)} onClick={() => askJoin(outside[0])}>
        {joinPending.includes(outside[0].id) ? "Pedido enviado" : mine.length ? `Pedir para ${outside[0].name} entrar` : "Pedir para entrar"}
      </Button>
    ) : (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="sm" variant={mine.length ? "ghost" : "default"} disabled={joining}>Pedir para entrar</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" align="center" className="w-56">
          {outside.map((c) => (
            <DropdownMenuItem key={c.id} disabled={joinPending.includes(c.id)} onSelect={() => askJoin(c)}>{c.name}{joinPending.includes(c.id) ? " · pedido enviado" : ""}</DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    ));
  const turnBar = battle.calm ? (
    <SceneDock full={full}>
      {hits.length > 0 && <Button size="sm" onClick={() => openDock("pedidos")}><Inbox /> Pedidos ({hits.length})</Button>}
      {mine.length > 0 && <Button size="sm" variant="outline" onClick={() => setPeek({ pc: mine[0].id })}><FileText /> Minha ficha</Button>}
      {join}
    </SceneDock>
  ) : (
    <div data-bottom-bar role="toolbar" aria-label="Turnos" className={cn("tw fixed inset-x-0 bottom-3 flex justify-center px-3 pointer-events-none", full ? "z-[1120]" : "z-40")}>
      <div className={cn("pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl border bg-background/95 p-1.5 shadow-lg backdrop-blur", myTurn && "border-emerald-500/60")}>
        {current ? (
          <button type="button" onClick={() => setPeek(current.ref)} className="flex min-w-0 max-w-72 items-center gap-2 rounded-xl py-0.5 pl-1 pr-2 text-left text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring">
            <span className="relative block size-8 shrink-0 overflow-hidden rounded-full bg-muted ring-2 ring-emerald-500/60">{current.img && <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${current.img}")` }} />}</span>
            <span className="min-w-0 truncate">{myTurn ? <b className="text-emerald-700 dark:text-emerald-300">Sua vez!</b> : <>Vez de <b>{current.name}</b></>}</span>
          </button>
        ) : (
          <span className="px-2 text-sm font-medium text-muted-foreground">{battle.init ? "Teste de Iniciativa" : sideText}</span>
        )}
        {hud && (full || isMobile) && <span className="px-1 text-xs font-medium tabular-nums text-muted-foreground">Rodada {battle.round}</span>}
        {votes && votes.voters > 0 && <span className="px-1 text-xs tabular-nums text-muted-foreground" title="Votos em quem age">Votos {votes.cast}/{votes.voters}</span>}
        {votes && myWaiting && <Button size="sm" disabled={claimed} onClick={takeTurn}><Hand /> {claimed ? "Pedindo a vez…" : "Tomar a ação"}</Button>}
        {hits.length > 0 && <Button size="sm" onClick={() => openDock("pedidos")}><Inbox /> Pedidos ({hits.length})</Button>}
        {mine.length > 0 && !hud && <Button size="sm" variant={myTurn && !hits.length ? "default" : "outline"} onClick={() => toggleDock("acoes", true)}><Swords /> Minhas ações</Button>}
        {join}
        {mine.length > 0 && <Button size="icon-sm" variant="ghost" aria-label="Abrir a minha ficha ao lado" title="Minha ficha" onClick={() => setPeek({ pc: mine[0].id })}><FileText /></Button>}
      </div>
    </div>
  );
  const gear = (cls) => (
    <button type="button" aria-label="Configurações do painel" title="Configurações do painel" onClick={() => setSettings(true)} className={cn("grid place-items-center rounded-xl text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring", cls)}>
      <Settings2 className="size-4" />
    </button>
  );
  return (
    <Layout fullWidth>
      {masterView && (
        <div role="status" className="tw sticky top-0 z-30 mb-2 flex flex-wrap items-center gap-2 rounded-xl border border-sky-500/40 bg-sky-500/10 px-3 py-2 text-sm backdrop-blur">
          <Eye className="size-4 shrink-0 text-sky-600 dark:text-sky-300" />
          <span className="min-w-48 flex-1">
            <b>Vendo como jogador.</b> {masterView.battle ? "Prévia: é assim que a mesa vai ver quando você abrir o combate." : "É isto que a mesa vê agora. Daqui você não age pelos jogadores."}
          </span>
          <Button size="sm" onClick={masterView.onBack}>Voltar ao painel do mestre</Button>
        </div>
      )}
      <MomentBanner calm={!!battle.calm} round={battle.round} mine={myTurn} init={!!battle.init} />
      <div className={cn("tw flex flex-col gap-2 sm:px-2", isMobile && "pb-20", battle.bg && "combat-bg")} style={battle.bg ? { "--combat-bg": `url("${String(battle.bg).replace(/"/g, "%22")}")`, ...(bgBlur && { "--combat-bg-blur": `url("${bgBlur}")` }) } : undefined}>
        {!(hud && isMobile) && <BattleHeader
          encounterName={battle.title}
          isEditing={false}
          round={battle.round}
          calm={battle.calm}
          handleIncreaseRound={() => {}}
          handleDecreaseRound={() => {}}
          isMobile={isMobile}
          isDifferentUser
          clocks={battle.clocks.map((c) => (c.vague ? { name: "Relógio", vague: true } : { name: c.name, filled: c.filled, sections: c.sections, done: c.filled >= c.sections }))}
          onClocks={() => toggleDock("clocks", true)}
          look={{ icon: battle.icon }}
          status={
            offline ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"><WifiOff className="size-3.5" /> Sem conexão, tentando de novo</span>
            ) : (
              <span className="inline-flex min-w-0 items-center gap-1.5"><span className="size-2 shrink-0 rounded-full bg-emerald-500" /> Ao vivo{group && <span className="truncate">· {group.name}</span>}</span>
            )
          }
          actions={<>{isMobile && gear("size-9")}<Button variant="outline" onClick={() => navigate(`/groups/${groupId}`)}>Mesa</Button></>}
        />}
        <div className={cn("flex gap-2", isMobile ? "flex-col" : "items-stretch")}>
          <CombatDock
            tabs={tabs}
            open={dock}
            onToggle={toggleDock}
            isMobile={isMobile}
            bottomGap={64}
            menuOnMobile={hud}
            autoHide={view.dockMode === "hover"}
            menu={hud && isMobile ? <>{gear("size-9")}<Button variant="outline" size="sm" onClick={() => navigate(`/groups/${groupId}`)}>Mesa</Button></> : gear("h-8")}
          />
          {hud ? (
            <div className="flex min-w-0 flex-1 items-stretch gap-2">
            <BattleHud battle={battle} chars={chars} data={data} allies={allies} enemies={enemies} mine={mine} view={view} bref={bref} groupId={groupId} voteOf={voteOf} onOpen={setPeek} leaderName={chars.get(battle.init?.leader)?.name} full={full} onFull={setHudFull} bare={mapOnly} onBare={setMapOnly} menu={tokenMenu} onLeave={masterView ? undefined : () => navigate(`/groups/${groupId}`)} />
            {ownPeek && beside && !isMobile && !full && (
              <>
              <SideHandle value={sideWidth} onChange={setSideWidth} />
              <aside aria-label="A sua ficha" style={{ width: `${sideWidth * 100}%` }} className="tw relative min-w-[18rem] shrink-0">
                {/* Fora do fluxo: a altura é a do mapa, não a da ficha. */}
                <div className="absolute inset-0 flex flex-col gap-1">
                <div className="flex justify-end gap-1">
                  {sheetFull && <Button size="sm" variant="ghost" onClick={() => setSheetMode("compact")}><Minimize2 /> Compacta</Button>}
                  <Button size="sm" variant="ghost" onClick={() => setBeside(false)}><PictureInPicture2 /> Em janela</Button>
                  <Button size="icon-sm" variant="ghost" aria-label="Fechar a ficha" onClick={() => setPeek(null)}><X /></Button>
                </div>
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card">{ownSheet()}</div>
                </div>
              </aside>
              </>
            )}
            </div>
          ) : fullOwn ? (
            <SplitSheet id={peek.pc} ratio={ratio} onRatio={setRatio} onCompact={() => setSheetMode("compact")} onClose={() => setPeek(null)} onPage={() => navigate(`/pc-gallery/${peek.pc}`, { state: { from: battlePath(bref) } })}>
            <CombatPanel
              id="order"
              icon={Swords}
              title="Ordem do combate"
              count={all.length}
              collapsible={false}
              className="min-h-0 min-w-0 flex-1"
              actions={
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {view.roundTime !== false && battle.roundAt && <span>rodada {since(battle.roundAt, now)}</span>}
                  {view.fightTime !== false && battle.openedAt && <span>combate {since(battle.openedAt, now)}</span>}
                  {view.left !== false && left > 0 && <span>faltam {left} agir</span>}
                  {view.actionTypes !== false && <ActionTypes isMobile={isMobile} />}
                </span>
              }
              bodyClassName="flex flex-col gap-3 p-3"
            >
              {battle.superiority != null && <SuperiorityBar value={battle.superiority} />}
              {battle.surprise && <p className="m-0 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-center text-sm"><b>Rodada surpresa!</b> Só {battle.surprise === "pc" ? "os jogadores agem" : "os adversários agem"} agora.</p>}
              {battle.init && <p className="m-0 rounded-xl bg-muted px-4 py-2 text-center text-sm font-semibold">Teste de Iniciativa! Role pela aba Ações.</p>}
              {view.timeline !== false && <RoundTimeline items={timeline} />}
              <div className="@container"><div className="grid gap-3 @3xl:grid-cols-2">
                <GroupColumn g="pc" title={names.pc} list={allies} data={data} chars={chars} view={view} on={battle.side === "pc"} battle={battle} onOpen={setPeek} voteOf={voteOf} />
                <GroupColumn g="npc" title={names.npc} list={enemies} data={data} chars={chars} view={view} on={battle.side === "npc"} battle={battle} onOpen={setPeek} voteOf={voteOf} />
              </div></div>
            </CombatPanel>
            </SplitSheet>
          ) : (
            <div className="flex min-w-0 flex-1 gap-2">
            <div className={cn("flex min-w-0 flex-1 gap-2", mapInline && (model === "map-top" || isMobile) && "flex-col")}>
            {mapInline && (
              <CombatPanel id="map" icon={Crosshair} title="Mapa do combate" collapsible={false} className={cn("min-w-0", model === "map-side" && !isMobile ? "w-[55%] shrink-0" : "w-full")} bodyClassName="p-3">
                <PlayerBoard battle={battle} chars={chars} bref={bref} aim={aim} menu={tokenMenu} />
              </CombatPanel>
            )}
            <CombatPanel
              id="order"
              icon={Swords}
              title="Ordem do combate"
              count={all.length}
              collapsible={false}
              className="min-w-0 flex-1"
              actions={
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  {view.roundTime !== false && battle.roundAt && <span>rodada {since(battle.roundAt, now)}</span>}
                  {view.fightTime !== false && battle.openedAt && <span>combate {since(battle.openedAt, now)}</span>}
                  {view.left !== false && left > 0 && <span>faltam {left} agir</span>}
                  {view.actionTypes !== false && <ActionTypes isMobile={isMobile} />}
                </span>
              }
              bodyClassName="flex flex-col gap-3 p-3"
            >
              {battle.superiority != null && <SuperiorityBar value={battle.superiority} />}
              {battle.surprise && <p className="m-0 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-2 text-center text-sm"><b>Rodada surpresa!</b> Só {battle.surprise === "pc" ? "os jogadores agem" : "os adversários agem"} agora.</p>}
              {battle.init && <p className="m-0 rounded-xl bg-muted px-4 py-2 text-center text-sm font-semibold">Teste de Iniciativa! Role pela aba Ações.</p>}
              {view.timeline !== false && <RoundTimeline items={timeline} />}
              <div className="@container"><div className={cn("grid gap-3", model !== "column" && model !== "map-side" && "@3xl:grid-cols-2")}>
                <GroupColumn g="pc" title={names.pc} list={allies} data={data} chars={chars} view={view} on={battle.side === "pc"} battle={battle} onOpen={setPeek} voteOf={voteOf} />
                <GroupColumn g="npc" title={names.npc} list={enemies} data={data} chars={chars} view={view} on={battle.side === "npc"} battle={battle} onOpen={setPeek} voteOf={voteOf} />
              </div></div>
            </CombatPanel>
            </div>
              {!isMobile && <Peek groupId={groupId} me={mine[0] ? chars.get(mine[0].id)?.name : user?.displayName} peek={peek} battle={battle} chars={chars} isMobile={false} onClose={() => setPeek(null)} onFull={() => setSheetMode("full")} />}
            </div>
          )}
        </div>
        {ownPeek && (!beside || isMobile || full) && (
          <SheetWindow key={ownPeek} title={chars.get(ownPeek)?.name || "Ficha"} isMobile={isMobile} full={sheetFull} onFull={(v) => setSheetMode(v ? "full" : "compact")} onClose={() => setPeek(null)} onSide={isMobile ? null : () => (setHudFull(false), setBeside(true))}>
            {ownSheet()}
          </SheetWindow>
        )}
        {(isMobile || hud) && !ownPeek && <Peek groupId={groupId} me={mine[0] ? chars.get(mine[0].id)?.name : user?.displayName} peek={peek} battle={battle} chars={chars} isMobile onClose={() => setPeek(null)} onFull={(id) => navigate(`/pc-gallery/${id}`, { state: { from: battlePath(bref) } })} />}
        <CombatPanelSettings open={settings} onClose={() => setSettings(false)} player />
      </div>

      {/* Barra de baixo: de quem é a vez. As ações ficam na lateral. */}
      {hud && mapOnly ? null : full ? createPortal(turnBar, document.body) : turnBar}
    </Layout>
  );
}
