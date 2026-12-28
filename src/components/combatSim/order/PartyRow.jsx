import { showPortrait } from "@/components/table/PortraitCard";
import React, { useEffect, useState } from "react";
import { useCombatView } from "@/lib/combatView";
import CondTags from "../CondTags";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NpcSheet from "../../npc/NpcSheet";
import { SORT_TRANSITION } from "@/lib/motion";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Check, Clock, Droplet, Eye, EyeOff, FileText, GripVertical, Hand, Heart, HeartCrack, MoreHorizontal, PawPrint, Skull, Swords, Trash2, Boxes, ArrowRightLeft, Vote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { HitSpot } from "../../battle/HitFx";
import { TurnFx } from "../../battle/CardFx";
import { firestore } from "../../../firebase";
import { doc, updateDoc } from "@local-db/firestore";
import { toast } from "@/components/shell/toast";
import { companionHit, companionOf, companionState } from "../../../libs/companion";
import CompanionHit from "../../battle/CompanionHit";
import { useDocumentData } from "@local-db/hooks-firestore";
import { statusName } from "../../../libs/combat";
import MiniBar from "./MiniBar";

const CONDITIONS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];

/**
 * Um personagem do grupo na ordem do combate. Os números vêm da ficha do
 * jogador, ao vivo: quem altera é ele.
 */
export default function PartyRow({ member, index, count, readOnly, drag, onTheClock, skipped, live, onBase, onTurn, onActed, onMove, onRemove, onOpenSheet, picked, onPick, switches = [], onFabula, onConds, onToggleHidden }) {
  const [pc, loading] = useDocumentData(doc(firestore, "player-personal", member.id), { idField: "id" });
  // Segurar e arrastar o cartão: soltar no outro grupo, em "Tirar do combate" ou em "Esconder" (SelectedNpcs).
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `row:${member.id}`, data: { kind: "pc", id: member.id, hidden: !!pc?.groupHidden }, disabled: readOnly });
  const transform = null;
  const transition = undefined;
  // Com quantos PV, PM e PI entrou na luta, para o resumo do fim.
  const st = pc?.stats;
  useEffect(() => {
    if (!readOnly && !member.base && st?.hp) onBase?.(member.id, { hp: st.hp.current, mp: st.mp?.current ?? 0, ip: st.ip?.current ?? 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!st, !!member.base]);

  // Pontos de Fabula, para o total do grupo na ordem do combate.
  const fp = pc ? Number(pc.info?.fabulapoints) || 0 : null;
  useEffect(() => {
    if (fp != null) onFabula?.(member.id, fp);
  }, [fp, member.id, onFabula]);
  // Com o combate aberto, os números vêm junto dele e chegam antes da ficha.
  const now = (k) => (live?.state?.v?.[k] ? { current: live.state.v[k][0], max: live.state.v[k][1] } : pc?.stats?.[k] || { current: 0, max: 0 });
  const hp = now("hp");
  const mp = now("mp");
  const ip = now("ip");
  const down = !!pc && hp.max > 0 && hp.current <= 0;
  const crisis = !!pc && !down && hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
  const conds = CONDITIONS.filter((k) => (live?.state ? live.state.c?.includes(k) : pc?.statuses?.[k]));
  const bonus = (live?.state ? live.state.b : pc?.statuses) || {};
  const name = pc?.name || (loading ? "Carregando…" : "Ficha indisponível");
  // Condições, para a lista de efeitos ativos da barra de baixo.
  const condKey = conds.join(",");
  useEffect(() => {
    if (pc) onConds?.(member.id, condKey ? condKey.split(",") : []);
  }, [condKey, !!pc, member.id, onConds]);
  const hit = live?.hit;
  // O companheiro do Andarilho fica na ficha do dono: mestre e jogador mexem no mesmo lugar.
  const pet = companionOf(pc);
  const [petOpen, setPetOpen] = useState(false);
  const [menu, setMenu] = useState(false); // botão direito no cartão abre o mesmo menu do ⋯
  const view = useCombatView();
  const [petBar, setPetBar] = useState(false); // modo "só o ícone": tocar no ícone mostra a barra
  // Oculto da mesa: o mesmo interruptor do card na mesa.
  const hidden = !!pc?.groupHidden;
  const savePet = (patch) => updateDoc(doc(firestore, "player-personal", member.id), { companionCombat: companionState(pc, patch) }).catch((e) => toast.error(e?.message || "Não foi possível salvar o companheiro"));

  const petBlock = (cls) => (
          <div className={cn(cls, "flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border bg-muted/30 px-2 py-1", pet.hp <= pet.crisisHp && "border-rose-500/40")} role="group" aria-label={`Companheiro ${pet.npc.name}`}>
            <button type="button" onClick={() => setPetOpen(true)} title={`Ver a ficha de ${pet.npc.name}`} className="flex min-w-0 items-center gap-1.5 rounded-md text-left text-xs font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
              <span className={cn("relative grid size-7 shrink-0 place-items-center overflow-hidden rounded-md bg-muted", pet.hp <= 0 && "grayscale")}>
                {pet.npc.imgurl ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${pet.npc.imgurl}")` }} /> : <PawPrint className="size-3.5 text-emerald-600" />}
              </span>
              <span className="break-words">{pet.npc.name}</span>
              {pet.hp <= 0 && <span className="text-[0.625rem] text-rose-700 dark:text-rose-400">Fugiu</span>}
            </button>
            <MiniBar className="min-w-24" icon={Heart} label="PV" value={pet.hp} max={pet.maxHp} color={"var(--aq-hp, #e11d48)"} />
            {!readOnly && <CompanionHit c={pet} onApply={(f) => savePet(companionHit(pet, f).patch)} />}
          </div>
  );
  const row = (
    <li
      onContextMenu={readOnly ? undefined : (e) => (e.preventDefault(), setMenu(true))}
      data-react={`pc:${member.id}`}
      ref={setNodeRef}
      {...(readOnly ? {} : listeners)}
      // Como nos NPCs: tocar em qualquer parte do cartão abre a ficha ao lado (botões e menus continuam com a sua função).
      onClick={onPick && pc ? (e) => !e.target.closest("button, a, input, [role=menuitem], [role=dialog]") && onPick() : undefined}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 50 : undefined }}
      className={cn(
        "relative flex list-none items-stretch gap-2 rounded-xl border bg-card select-none p-2 text-card-foreground transition-[background-color,border-color,box-shadow,opacity,scale] duration-150 ease-[var(--aq-ease-out)] [&:active:not(:has(button:active,[role=button]:active))]:scale-[0.99]",
        onPick && pc && "cursor-pointer hover:border-primary/40",
        crisis && "border-rose-500/50 bg-rose-500/5",
        down && "border-rose-500/40 opacity-60",
        member.acted && !down && "opacity-70",
        onTheClock && "opacity-100",
        onTheClock && view.turnFx !== "none" && view.turnFx !== "bar" && view.turnFx !== "tint" && "border-emerald-500/60 ring-2 ring-emerald-500/40",
        picked && "border-primary ring-2 ring-primary/40",
        isDragging && "opacity-40"
      )}
    >
      {onTheClock && <TurnFx mode={view.turnFx} />}
      {drag && !readOnly && (
        <span {...attributes} {...listeners} className="grid w-5 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground hover:text-foreground active:cursor-grabbing" aria-label="Arrastar para reordenar">
          <GripVertical className="size-4" />
        </span>
      )}
      <HitSpot key={live?.state ? "live" : "ficha"} value={hp.max > 0 ? hp.current : null} className="size-12">
        <div
          className={cn("relative size-12 overflow-hidden rounded-lg bg-muted", pc && (pc.info?.imgurl ? "cursor-zoom-in" : onPick && "cursor-pointer"))}
          title={pc?.info?.imgurl ? "Ver o retrato" : undefined}
          onClick={pc ? (e) => (pc.info?.imgurl ? (e.stopPropagation(), showPortrait({ name: pc.name || "Personagem", img: pc.info.imgurl, sub: [pc.lvl ? `Nv ${pc.lvl}` : "", pc.info?.identity || ""].filter(Boolean).join(" · ") })) : onPick?.(e)) : undefined}
        >
          {pc?.info?.imgurl ? (
            <span className={cn("absolute inset-0 bg-cover bg-center transition-[filter] duration-1000", down && "grayscale")} style={{ backgroundImage: `url("${pc.info.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">{(pc?.name || "?").slice(0, 2).toUpperCase()}</span>
          )}
          {index != null && <span className="absolute left-0.5 top-0.5 grid min-w-4 place-items-center rounded bg-background/85 px-1 text-[0.625rem] font-bold tabular-nums">{index + 1}</span>}
          {down && <span className="aq-fall absolute inset-0 grid place-items-center bg-rose-950/50 text-rose-200"><Skull className="size-5" /></span>}
        </div>
      </HitSpot>

      <div className="min-w-0 flex-1">
        <div className="aq-wrap flex flex-wrap items-center gap-x-1.5 sm:flex-nowrap">
          {onPick && pc ? (
            <button type="button" onClick={onPick} aria-pressed={!!picked} title="Ver a ficha ao lado" className="aq-unclip m-0 min-w-0 break-words text-left text-sm font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring sm:truncate">{name}</button>
          ) : (
            <p className="aq-unclip m-0 min-w-0 break-words text-sm font-semibold sm:truncate">{name}</p>
          )}
          {view.tags && <span className="shrink-0 rounded border border-sky-500/40 bg-sky-500/10 px-1 text-[0.625rem] font-semibold text-sky-800 dark:text-sky-300">Jogador</span>}
          {pet?.on && view.companion === "icon" && (
            <button type="button" onClick={() => setPetBar((v) => !v)} aria-pressed={petBar} aria-label={`${petBar ? "Esconder" : "Mostrar"} ${pet.npc.name}`} title={`${pet.npc.name}: ${pet.hp}/${pet.maxHp} PV`} className={cn("relative grid size-5 shrink-0 place-items-center overflow-hidden rounded-full border bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring", petBar && "ring-2 ring-primary/50", pet.hp <= 0 && "grayscale")}>
              {pet.npc.imgurl ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${pet.npc.imgurl}")` }} /> : <PawPrint className="size-3 text-emerald-600" />}
            </button>
          )}
          {live?.votes > 0 && <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-primary/12 px-1 text-[0.625rem] font-semibold text-primary" title="Votos dos jogadores para agir"><Vote className="size-3" /> {live.votes} {live.votes === 1 ? "voto" : "votos"}</span>}
          {hidden && !readOnly && (
            <button type="button" onClick={onToggleHidden && (() => onToggleHidden(member.id, !hidden))} title="Só o dono e o mestre veem este personagem. Toque para mostrar à mesa." className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[0.625rem] font-semibold text-muted-foreground hover:text-foreground">
              <EyeOff className="size-3" /> Escondido
            </button>
          )}
          {skipped && <span className="shrink-0 rounded bg-muted px-1 text-[0.625rem] font-semibold text-muted-foreground">Pulou</span>}
          {crisis && view.statusMode !== "none" && <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.625rem] font-semibold text-rose-700 dark:text-rose-400"><HeartCrack className="size-3" /> Crise</span>}
          {down && <span className="shrink-0 text-[0.625rem] font-semibold text-rose-700 dark:text-rose-400">Caído</span>}
        </div>
        {pc && (
          <>
            <p className="aq-unclip m-0 break-words text-[0.6875rem] text-muted-foreground sm:truncate">
              {view.level && `Nv ${pc.lvl ?? 5}`}
              {view.statusMode !== "none" && (conds.length > 0 || Object.keys(bonus).length > 0) && <>{view.level ? " · " : ""}<CondTags list={conds} bonus={bonus} mode={view.statusMode} className="align-middle" /></>}
            </p>
            <div className="mt-1 flex flex-wrap gap-x-1">
              <MiniBar className="min-w-[5.75rem]" icon={Heart} label="PV" value={hp.current} max={hp.max} color={"var(--aq-hp, #e11d48)"} alert={crisis || down ? "text-rose-700 dark:text-rose-400" : ""} />
              <MiniBar className="min-w-[5.75rem]" icon={Droplet} label="PM" value={mp.current} max={mp.max} color={"var(--aq-mp, #0284c7)"} />
              {view.ip && <MiniBar className="min-w-[5.75rem]" icon={Boxes} label="PI" value={ip.current} max={ip.max} color={"var(--aq-ip, #059669)"} />}
            </div>
          </>
        )}
        {pet?.on && (view.companion === "with" || (view.companion === "icon" && petBar)) && petBlock("mt-1")}
        {hit && (
          <p className="m-0 mt-0.5 flex items-center gap-1 px-1 text-[0.6875rem]">
            {hit.status === "pending" ? (
              <>
                <Clock className="size-3 shrink-0 text-amber-600" /> <span className="min-w-0 flex-1">Esperando aceitar{hit.amount ? ` (${hit.amount})` : ""}</span>
                <button type="button" className="text-muted-foreground hover:text-foreground hover:underline" onClick={() => live.onCancel(hit.id)}>Cancelar</button>
              </>
            ) : hit.status === "accepted" ? (
              <span className="text-muted-foreground">Aceitou: <b className="text-foreground">{hit.taken || "feito"}</b></span>
            ) : (
              <span className="text-muted-foreground">Recusou o último</span>
            )}
          </p>
        )}
      </div>

      {!readOnly && (
        <div className="flex shrink-0 flex-col items-end justify-between gap-1">
          <DropdownMenu open={menu} onOpenChange={setMenu}>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`Mais ações de ${name}`}><MoreHorizontal /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              {onMove && <DropdownMenuItem disabled={index === 0} onSelect={() => onMove(-1)}><ArrowUp /> Subir na ordem</DropdownMenuItem>}
              {onMove && <DropdownMenuItem disabled={index === count - 1} onSelect={() => onMove(1)}><ArrowDown /> Descer na ordem</DropdownMenuItem>}
              {switches.map((w) => <DropdownMenuItem key={w.label} onSelect={w.onSelect}><ArrowRightLeft /> <span className="min-w-0 truncate">Mudar para {w.label}</span></DropdownMenuItem>)}
              {pc && <DropdownMenuItem onSelect={onOpenSheet}><FileText /> Abrir a ficha</DropdownMenuItem>}
              {pc && onToggleHidden && <DropdownMenuItem onSelect={() => onToggleHidden(member.id, !hidden)}>{hidden ? <Eye /> : <EyeOff />} {hidden ? "Revelar aos jogadores" : "Esconder dos jogadores"}</DropdownMenuItem>}
              {pet && <DropdownMenuItem onSelect={() => savePet({ on: !pet.on })}><PawPrint /> {pet.on ? `Tirar ${pet.npc.name}` : `Trazer ${pet.npc.name} (companheiro)`}</DropdownMenuItem>}
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={onRemove}><Trash2 /> Tirar do encontro</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <div className="flex items-center gap-1">
            {live && (
              <button type="button" onClick={live.onHit} aria-label={`Dano em ${name}`} title="Dano, cura ou condição" className="aq-hit grid size-6 place-items-center rounded-md border text-muted-foreground hover:border-primary/50 hover:text-foreground"><Swords className="size-3.5" /></button>
            )}
            <button type="button" aria-pressed={!!onTheClock} onClick={onTurn} aria-label={`É a vez de ${name}`} title={onTheClock ? "Não é mais a vez" : "É a vez deste"} className={cn("aq-hit grid size-6 place-items-center rounded-md border", onTheClock ? "border-emerald-600 bg-emerald-600 text-white" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}><Hand className="size-3.5" /></button>
            <button type="button" aria-pressed={!!member.acted} onClick={onActed} aria-label={`${name} já agiu`} title={member.acted ? "Já agiu nesta rodada" : "Marcar que agiu nesta rodada"} className={cn("aq-hit grid size-6 place-items-center rounded-md border text-[0.625rem] font-bold", member.acted ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}>{member.acted ? <Check className="size-3.5" /> : 1}</button>
          </div>
        </div>
      )}
      {pet && (
        <Dialog open={petOpen} onOpenChange={setPetOpen}>
          <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>{pet.npc.name}</DialogTitle>
              <DialogDescription>Companheiro Fiel de {name}. PV e condições mudam no cartão da ordem do combate ou na ficha do jogador.</DialogDescription>
            </DialogHeader>
            <NpcSheet npc={pet.npc} maxHp={pet.maxHp} />
          </DialogContent>
        </Dialog>
      )}
    </li>
  );
  if (!(pet?.on && view.companion === "separate")) return row;
  // Companheiro "separado": um cartão próprio logo abaixo do dono.
  return (
    <>
      {row}
      <li className="-mt-1 ml-6 list-none">{petBlock("bg-card")}</li>
    </>
  );
}
