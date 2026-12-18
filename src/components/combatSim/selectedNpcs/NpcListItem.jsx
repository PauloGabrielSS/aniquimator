import React from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Droplet, Eye, EyeOff, GripVertical, Hand, Heart, HeartCrack, MoreHorizontal, Skull, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { HitSpot, TrailFill } from "../../battle/HitFx";
import { calcHP, calcMP } from "../../../libs/npcs";
import { t } from "../../../translation/translate";
import { statusName, turnCount as turnsOf } from "../../../libs/combat";


function MiniBar({ icon: Icon, value, max, color, onClick, label, alert }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="group flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1 py-0.5 text-left hover:bg-muted"
      title={`${label}: ${value}/${max} · clique para causar dano ou curar`}
    >
      <Icon className="size-3.5 shrink-0" style={{ color }} />
      <span className="h-2 min-w-10 flex-1 overflow-hidden rounded-full bg-muted group-hover:bg-background">
        <TrailFill pct={pct} color={color} />
      </span>
      <span className={cn("shrink-0 text-xs font-semibold tabular-nums", alert)}>
        {value}
        <span className="font-normal text-muted-foreground">/{max}</span>
      </span>
    </button>
  );
}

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
  onTheClock,
  onTurnOf,
  hitTypes,
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: npc.combatId });
  const turns = npc.combatStats.turns || new Array(turnsOf(npc.rank)).fill(false);
  const maxHp = npc.id ? calcHP(npc) : 0;
  const maxMp = npc.id ? calcMP(npc) : 0;
  const hp = npc.combatStats?.currentHp ?? maxHp;
  const mp = npc.combatStats?.currentMp ?? maxMp;
  const down = npc.id && hp <= 0;
  const crisis = !down && hp <= Math.floor(maxHp / 2);
  const done = turns.length > 0 && turns.every(Boolean);
  const selected = selectedNpcID && selectedNpcID === npc.combatId;
  const hidden = !!npc.combatStats?.hidden;
  const statuses = (npc.combatStats?.statusEffects || []).filter(Boolean);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, zIndex: isDragging ? 50 : undefined }}
      onClick={(e) => npc.id && handleListItemClick(e, npc.combatId)}
      className={cn(
        "tw group relative flex items-stretch gap-2 rounded-xl border bg-card p-2 text-card-foreground transition-[background-color,border-color,box-shadow,opacity]",
        npc.id ? "cursor-pointer hover:border-primary/40" : "opacity-60",
        selected && "border-primary ring-2 ring-primary/25",
        down && "border-rose-500/40 bg-rose-500/5",
        done && !down && "opacity-70",
        onTheClock && "border-emerald-500/60 ring-2 ring-emerald-500/40",
        isDragging && "shadow-lg"
      )}
    >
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
        {npc.imgurl ? (
          <span className={cn("absolute inset-0 bg-cover bg-center transition-[filter] duration-1000", down && "grayscale")} style={{ backgroundImage: `url("${npc.imgurl}")` }} />
        ) : (
          <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">{(npc.name || "?").slice(0, 2).toUpperCase()}</span>
        )}
        <span className="absolute left-0.5 top-0.5 grid min-w-4 place-items-center rounded bg-background/85 px-1 text-[10px] font-bold tabular-nums backdrop-blur">
          {index + 1}
        </span>
        {down && (
          <span className="aq-fall absolute inset-0 grid place-items-center bg-rose-950/50 text-rose-200">
            <Skull className="size-5" />
          </span>
        )}
      </div>
      </HitSpot>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-1.5 sm:flex-nowrap">
          <p className="m-0 min-w-0 break-words text-sm font-semibold sm:truncate">{npc.id ? npc.name || "Sem nome" : t("combat_sim_deleted_npc")}</p>
          {npc.combatStats?.combatNotes && (
            <span className="truncate rounded bg-primary/10 px-1 text-[10px] font-semibold text-primary">【{npc.combatStats.combatNotes}】</span>
          )}
          {live && npc.id && hidden && (
            <button type="button" onClick={(e) => (e.stopPropagation(), onToggleHidden?.(npc))} title="Os jogadores não veem este NPC. Clique para mostrar." className="inline-flex shrink-0 items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground hover:bg-primary/15 hover:text-primary">
              <EyeOff className="size-3" /> Escondido
            </button>
          )}
          {crisis && (
            <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              <HeartCrack className="size-3" /> Crise
            </span>
          )}
        </div>
        <p className="m-0 break-words text-[11px] text-muted-foreground sm:truncate">
          Nv {npc.lvl ?? "?"} · {t(npc.species || "")}
          {statuses.length > 0 && <span className="text-amber-600 dark:text-amber-400"> · {statuses.map(statusName).join(", ")}</span>}
        </p>
        {npc.id && (
          <div className={cn("mt-1 flex gap-1", isMobile ? "flex-col" : "flex-row")}>
            <MiniBar
              icon={Heart}
              label="PV"
              value={hp}
              max={maxHp}
              color={crisis || down ? "#e11d48" : "#16a34a"}
              alert={crisis || down ? "text-rose-600 dark:text-rose-400" : ""}
              onClick={() => handleHpMpClick("HP", npc)}
            />
            <MiniBar icon={Droplet} label="PM" value={mp} max={maxMp} color="#0284c7" onClick={() => handleHpMpClick("MP", npc)} />
          </div>
        )}
      </div>

      {/* Turnos */}
      <div className="flex shrink-0 flex-col items-end justify-between gap-1" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-1">
          {npc.id && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label="Mais ações">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem disabled={index === 0} onSelect={() => handleMoveUp(npc.combatId)}>
                  <ArrowUp /> Subir na ordem
                </DropdownMenuItem>
                <DropdownMenuItem disabled={index === selectedNPCs.length - 1} onSelect={() => handleMoveDown(npc.combatId)}>
                  <ArrowDown /> Descer na ordem
                </DropdownMenuItem>
                {live && onTurnOf && (
                  <DropdownMenuItem onSelect={() => onTurnOf(npc.combatId)}>
                    <Hand /> {onTheClock ? "Não é mais a vez" : "É a vez deste"}
                  </DropdownMenuItem>
                )}
                {live && onToggleHidden && (
                  <DropdownMenuItem onSelect={() => onToggleHidden(npc)}>
                    {hidden ? <Eye /> : <EyeOff />} {hidden ? "Mostrar aos jogadores" : "Esconder dos jogadores"}
                  </DropdownMenuItem>
                )}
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
          <div className="flex items-center gap-1" title="Turnos nesta rodada">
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
                  "grid size-6 place-items-center rounded-md border text-[10px] font-bold transition-colors",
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
