import { showPortrait } from "@/components/table/PortraitCard";
import React, { useState } from "react";
import { useCombatView } from "@/lib/combatView";
import CondTags, { npcBoosts } from "../CondTags";
import { SORT_TRANSITION } from "@/lib/motion";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Droplet, Eye, EyeOff, GripVertical, Hand, Heart, HeartCrack, Layers, MoreHorizontal, Skull, Trash2, ArrowRightLeft, StickyNote, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { HitSpot } from "../../battle/HitFx";
import { DefeatCracks, TurnFx } from "../../battle/CardFx";
import useTurnedOn from "../../../hooks/useTurnedOn";
import useChanged from "../../../hooks/useChanged";
import CastFlash from "../../player/spells/CastFlash";
import { formsOf, hasNextPhase, phaseCount } from "../../../libs/npcPhases";
import VillainAura from "../../npc/VillainAura";
import VillainFire from "../../npc/VillainFire";
import MiniBar from "../order/MiniBar";
import { calcHP, calcMP } from "../../../libs/npcs";
import { t } from "../../../translation/translate";
import { statusName, turnCount as turnsOf } from "../../../libs/combat";
import { speciesView } from "@/libs/npcSpecies";


const phaseName = (npc, i) => (i > 0 && formsOf(npc)[i - 1]?.name ? `: ${formsOf(npc)[i - 1].name}` : "");

/** Linha de um NPC no encontro: ordem, retrato, PV/PM clicáveis, turnos e ações. */
export default function NpcListItem({
  npc,
  index,
  selectedNpcID,
  handleListItemClick,
  handleUpdateNpcTurns,
  handleMoveUp,
  handleMoveDown,
  handleRemoveNPC,
  isMobile,
  handleHpMpClick,
  selectedNPCs,
  useDragAndDrop,
  live,
  onToggleHidden,
  onMemo,
  onAnon,
  onPhase,
  onTheClock,
  skipped,
  onTurnOf,
  hitTypes,
  switches = [],
}) {
  // Segurar e arrastar o cartão: soltar no outro grupo, em "Tirar do combate" ou em "Esconder" (SelectedNpcs).
  const [menu, setMenu] = useState(false); // botão direito no cartão abre o mesmo menu do ⋯
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: `row:${npc.combatId}`, data: { kind: "npc", id: npc.combatId }, disabled: !npc.id });
  const transform = null;
  const transition = undefined;
  const turns = npc.combatStats.turns || new Array(turnsOf(npc.rank)).fill(false);
  const maxHp = npc.id ? calcHP(npc) : 0;
  const maxMp = npc.id ? calcMP(npc) : 0;
  const hp = npc.combatStats?.currentHp ?? maxHp;
  const mp = npc.combatStats?.currentMp ?? maxMp;
  const down = npc.id && hp <= 0;
  const fell = useTurnedOn(!!down);
  const phases = npc.id ? phaseCount(npc) : 1;
  const phase = npc.phaseAt || 0;
  const next = hasNextPhase(npc);
  // Transformou agora: um clarão marca a criatura nova.
  const changed = useChanged(npc.id ? phase : null);
  const crisis = !down && hp <= Math.floor(maxHp / 2);
  const done = turns.length > 0 && turns.every(Boolean);
  const selected = selectedNpcID && selectedNpcID === npc.combatId;
  const hidden = !!npc.combatStats?.hidden;
  const view = useCombatView();
  const boosts = view.statusMode !== "none" ? npcBoosts(npc) : [];
  const statuses = view.statusMode !== "none" ? (npc.combatStats?.statusEffects || []).filter(Boolean) : [];

  return (
    <li
      onContextMenu={npc.id ? (e) => (e.preventDefault(), setMenu(true)) : undefined}
      data-react={npc.combatId}
      ref={setNodeRef}
      {...listeners}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        zIndex: isDragging ? 50 : undefined,
        opacity: isDragging ? 0.4 : undefined,
        // Escondido dos jogadores: listras leves no fundo do cartão.
        ...(live && hidden && !down && { backgroundImage: "repeating-linear-gradient(135deg, transparent 0 9px, color-mix(in oklab, var(--muted-foreground) 9%, transparent) 9px 18px)" }),
      }}
      onClick={(e) => npc.id && handleListItemClick(e, npc.combatId)}
      className={cn(
        "tw group relative isolate flex items-stretch gap-2 rounded-xl border bg-card select-none p-2 text-card-foreground transition-[background-color,border-color,box-shadow,opacity,scale] duration-150 ease-[var(--aq-ease-out)] [&:active:not(:has(button:active,[role=button]:active))]:scale-[0.99]",
        npc.id ? "cursor-pointer hover:border-primary/40" : "opacity-60",
        selected && "border-primary ring-2 ring-primary/25",
        down && "aq-defeated bg-muted/50",
        fell && "aq-defeated-live",
        done && !down && "opacity-70",
        onTheClock && view.turnFx !== "none" && view.turnFx !== "bar" && view.turnFx !== "tint" && "border-emerald-500/60 ring-2 ring-emerald-500/40",
        live && hidden && !down && !onTheClock && !selected && "border-dashed border-muted-foreground/45",
        isDragging && "shadow-lg"
      )}
    >
      {!down && <VillainAura npc={npc} />}
      {!down && npc.villain === "supreme" && <VillainFire top={22} side={8} base={5} />}
      {onTheClock && !down && <TurnFx mode={view.turnFx} />}
      {down && <DefeatCracks live={fell} />}
      {changed > 0 && <CastFlash key={changed} kind="arcane" strong />}
      {useDragAndDrop && (
        <span
          {...attributes}
          {...listeners}
          onClick={(e) => e.stopPropagation()}
          className="grid w-5 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground hover:text-foreground active:cursor-grabbing"
          aria-label="Arrastar para reordenar"
        >
          <GripVertical className="size-4" />
        </span>
      )}

      <HitSpot value={npc.id ? hp : null} typeOf={() => hitTypes?.current[npc.combatId]} className="size-12">
      <div className="relative size-12 overflow-hidden rounded-lg bg-muted">
        {npc.id && (
          <button type="button" aria-label={`Ver o retrato de ${npc.name || "NPC"}`} title="Ver o retrato" onClick={(e) => (e.stopPropagation(), showPortrait({ name: npc.name || "Sem nome", img: npc.imgurl, sub: npc.combatStats?.combatNotes || "" }))} className="absolute inset-0 z-[1] cursor-zoom-in rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring" />
        )}
        {npc.imgurl ? (
          <span className={cn("absolute inset-0 bg-cover bg-center transition-[filter,opacity] duration-1000", down && "grayscale", live && hidden && !down && "opacity-60 saturate-50")} style={{ backgroundImage: `url("${npc.imgurl}")` }} />
        ) : (
          <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">{(npc.name || "?").slice(0, 2).toUpperCase()}</span>
        )}
        {index != null && (
          <span className="absolute left-0.5 top-0.5 grid min-w-4 place-items-center rounded bg-background/85 px-1 text-[0.625rem] font-bold tabular-nums backdrop-blur">
            {index + 1}
          </span>
        )}
        {live && hidden && !down && (
          <span className="absolute right-0.5 top-0.5 grid size-5 place-items-center rounded-full bg-background/90 text-muted-foreground shadow-sm ring-1 ring-border backdrop-blur" title="Escondido dos jogadores" aria-label="Escondido dos jogadores" role="img">
            <EyeOff className="size-3" />
          </span>
        )}
        {down && (
          <span className="aq-fall absolute inset-0 grid place-items-center bg-rose-950/50 text-rose-200">
            <Skull className="size-5" />
          </span>
        )}
      </div>
      </HitSpot>

      <div className="min-w-0 flex-1">
        <div className="aq-wrap flex flex-wrap items-center gap-x-1.5 sm:flex-nowrap">
          <p className="aq-unclip m-0 min-w-24 break-words text-sm font-semibold sm:truncate" title={npc.name || undefined}>{npc.id ? npc.name || "Sem nome" : t("combat_sim_deleted_npc")}</p>
          {view.tags && <span className="shrink-0 rounded border border-muted-foreground/30 bg-muted px-1 text-[0.625rem] font-semibold text-muted-foreground">NPC</span>}
          {npc.combatStats?.anon && (
            <span title={`Os jogadores veem: ${npc.combatStats.anon}`} className="inline-flex min-w-0 max-w-[8rem] shrink items-center gap-0.5 rounded border border-dashed px-1 text-[0.625rem] font-semibold text-muted-foreground">
              <EyeOff className="size-3 shrink-0" /> <span className="truncate">{npc.combatStats.anon}</span>
            </span>
          )}
          {view.nickname && npc.combatStats?.combatNotes && (
            // A etiqueta separa NPCs iguais (ex.: "capa azul"): o nome guarda ~6 rem e a etiqueta encolhe depois (com o texto inteiro no title).
            <span className="min-w-10 max-w-28 truncate rounded bg-primary/10 px-1 text-[0.625rem] font-semibold text-primary" title={npc.combatStats.combatNotes}>【{npc.combatStats.combatNotes}】</span>
          )}
          {live && npc.id && hidden && (
            <button type="button" onClick={(e) => (e.stopPropagation(), onToggleHidden?.(npc))} title="Os jogadores não veem este NPC. Clique para revelar." className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[0.625rem] font-semibold text-muted-foreground hover:bg-primary/15 hover:text-primary">
              <EyeOff className="size-3" /> Escondido
            </button>
          )}
          {phases > 1 && <span className="shrink-0 rounded bg-violet-500/12 px-1 text-[0.625rem] font-semibold text-violet-700 dark:text-violet-300">Fase {phase + 1}/{phases}</span>}
          {skipped && <span className="shrink-0 rounded bg-muted px-1 text-[0.625rem] font-semibold text-muted-foreground">Pulou</span>}
          {crisis && view.statusMode !== "none" && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[0.625rem] font-semibold text-rose-700 dark:text-rose-400">
              <HeartCrack className="size-3" /> Crise
            </span>
          )}
        </div>
        {/* Lembrete do mestre (não vai para a mesa): uma linha, sem animação, porque aparece o tempo todo. */}
        {npc.combatStats?.memo && (
          <span className="flex min-w-0 max-w-full items-center gap-0.5 self-start">
            <button type="button" onClick={(e) => (e.stopPropagation(), onMemo?.(npc))} title={`Lembrete: ${npc.combatStats.memo}${onMemo ? " (tocar muda)" : ""}`} className="flex min-w-0 items-center gap-1 rounded px-1 text-left text-[0.6875rem] font-medium text-amber-800 hover:bg-amber-500/10 dark:text-amber-300">
              <StickyNote className="size-3 shrink-0" /> <span className="min-w-0 truncate">{npc.combatStats.memo}</span>
            </button>
            {onMemo && (
              <button type="button" onClick={(e) => (e.stopPropagation(), onMemo(npc, true))} aria-label="Apagar o lembrete" title="Apagar o lembrete" className="grid size-5 shrink-0 place-items-center rounded text-amber-800/70 hover:bg-amber-500/10 hover:text-amber-900 dark:text-amber-300/70">
                <X className="size-3" />
              </button>
            )}
          </span>
        )}
        <p className="aq-unclip m-0 break-words text-[0.6875rem] text-muted-foreground sm:truncate">
          {[view.level && `Nv ${npc.lvl ?? "?"}`, view.race && speciesView(npc, t).name].filter(Boolean).join(" · ")}
          {(statuses.length > 0 || boosts.length > 0) && <>{view.level || view.race ? " · " : ""}<CondTags list={statuses} boosts={boosts} mode={view.statusMode} className="align-middle" /></>}
        </p>
        {npc.id && (
          <div className={cn("mt-1 flex gap-1", isMobile ? "flex-col" : "flex-row")}>
            <MiniBar
              icon={Heart}
              label="PV"
              value={hp}
              max={maxHp}
              color={"var(--aq-hp, #e11d48)"}
              alert={crisis || down ? "text-rose-700 dark:text-rose-400" : ""}
              onClick={() => handleHpMpClick("HP", npc)}
            />
            <MiniBar icon={Droplet} label="PM" value={mp} max={maxMp} color={"var(--aq-mp, #0284c7)"} onClick={() => handleHpMpClick("MP", npc)} />
          </div>
        )}
        {down && next && onPhase && (
          <Button size="sm" className="mt-1.5" onClick={(e) => (e.stopPropagation(), onPhase(npc.combatId, phase + 1))}><Layers /> Passar à fase {phase + 2}</Button>
        )}
      </div>

      {/* Turnos */}
      <div className="flex shrink-0 flex-col items-end justify-between gap-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          {npc.id && (
            <DropdownMenu open={menu} onOpenChange={setMenu}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {handleMoveUp && (
                  <DropdownMenuItem disabled={index === 0} onSelect={() => handleMoveUp(npc.combatId)}>
                    <ArrowUp /> Subir na ordem
                  </DropdownMenuItem>
                )}
                {handleMoveDown && (
                  <DropdownMenuItem disabled={index === selectedNPCs.length - 1} onSelect={() => handleMoveDown(npc.combatId)}>
                    <ArrowDown /> Descer na ordem
                  </DropdownMenuItem>
                )}
                {switches.map((w) => (
                  <DropdownMenuItem key={w.label} onSelect={w.onSelect}>
                    <ArrowRightLeft /> <span className="min-w-0 truncate">Mudar para {w.label}</span>
                  </DropdownMenuItem>
                ))}
                {onTurnOf && (
                  <DropdownMenuItem onSelect={() => onTurnOf(npc.combatId)}>
                    <Hand /> {onTheClock ? "Não é mais a vez" : "É a vez deste"}
                  </DropdownMenuItem>
                )}
                {onMemo && (
                  <DropdownMenuItem onSelect={() => onMemo(npc)}>
                    <StickyNote /> {npc.combatStats?.memo ? "Mudar o lembrete" : "Lembrete (só você vê)"}
                  </DropdownMenuItem>
                )}
                {onMemo && npc.combatStats?.memo && (
                  <DropdownMenuItem onSelect={() => onMemo(npc, true)}>
                    <X /> Apagar o lembrete
                  </DropdownMenuItem>
                )}
                {live && onToggleHidden && (
                  <DropdownMenuItem onSelect={() => onToggleHidden(npc)}>
                    {hidden ? <Eye /> : <EyeOff />} {hidden ? "Revelar aos jogadores" : "Esconder dos jogadores"}
                  </DropdownMenuItem>
                )}
                {onAnon && (
                  <DropdownMenuItem onSelect={() => onAnon(npc)}>
                    {npc.combatStats?.anon ? <Eye /> : <EyeOff />} {npc.combatStats?.anon ? "Mostrar o nome aos jogadores" : "Esconder só o nome"}
                  </DropdownMenuItem>
                )}
                {onPhase && phases > 1 && <DropdownMenuSeparator />}
                {onPhase && phases > 1 && Array.from({ length: phases }, (_, i) => i).filter((i) => i !== phase).map((i) => (
                  <DropdownMenuItem key={i} onSelect={() => onPhase(npc.combatId, i)}>
                    <Layers /> <span className="min-w-0 truncate">{i < phase ? "Voltar à" : "Ir para a"} fase {i + 1}{phaseName(npc, i)}</span>
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={() => handleRemoveNPC(npc.combatId)}>
                  <Trash2 /> Tirar do encontro
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          {!npc.id && (
            <Button variant="ghost" size="icon-sm" onClick={() => handleRemoveNPC(npc.combatId)} aria-label="Tirar do encontro">
              <Trash2 />
            </Button>
          )}
        </div>
        {npc.id && turns.length > 0 && (
          <div className="flex max-w-[10.5rem] flex-wrap items-center justify-end gap-1" title="Turnos nesta rodada">
            {/* Mesma mãozinha dos jogadores: marca de quem é a vez. */}
            {onTurnOf && !down && (
              <button
                type="button"
                aria-pressed={!!onTheClock}
                onClick={() => onTurnOf(npc.combatId)}
                aria-label={`É a vez de ${npc.name || "este NPC"}`}
                title={onTheClock ? "Não é mais a vez" : "É a vez deste"}
                className={cn("aq-hit grid size-6 place-items-center rounded-md border", onTheClock ? "border-emerald-600 bg-emerald-600 text-white" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}
              >
                <Hand className="size-3.5" />
              </button>
            )}
            {turns.map((taken, i) => (
              <button
                key={i}
                type="button"
                aria-pressed={taken}
                aria-label={`Turno ${i + 1}${taken ? " (feito)" : ""}`}
                onClick={() => {
                  const next = [...turns];
                  next[i] = !next[i];
                  handleUpdateNpcTurns(npc.combatId, next);
                }}
                className={cn(
                  "aq-hit grid size-6 place-items-center rounded-md border text-[0.625rem] font-bold transition-colors",
                  taken ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                {taken ? "✓" : i + 1}
              </button>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}
