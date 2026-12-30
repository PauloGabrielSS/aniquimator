import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence } from "motion/react";
import { ChevronDown, HeartCrack, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useIslandNotice, useIslands } from "@/lib/islands";
import { battlePath } from "@local-db/battles";
import { useGroups } from "@local-db/groups";
import IslandShell, { Num } from "./IslandShell";

function CrisisLabel({ down, cur, max }) {
  return (
    <span className="flex shrink-0 items-center gap-2 whitespace-nowrap">
      <HeartCrack className="size-4 animate-pulse text-red-400" />
      <span className="uppercase tracking-wider">{down ? "Sem PV" : "Em crise"}</span>
      <span className="rounded-full bg-red-500/25 px-2 py-0.5 font-black tabular-nums"><Num value={cur} />/{max} PV</span>
    </span>
  );
}

/** Situação em uma linha: combate e crise. Na pílula solta e na faixa de cima da ilha de preparo. */
function StatusLine({ crisis, fight }) {
  return (
    <>
      {fight && (
        <span className="flex min-w-0 items-center gap-1.5">
          <Swords className={cn("size-4 shrink-0 text-emerald-400", fight.mine && "animate-pulse")} />
          <span className="min-w-0 truncate">Em combate · Rodada {fight.round}{fight.text && <> · <span className={cn(fight.mine && "text-emerald-300")}>{fight.text}</span></>}</span>
        </span>
      )}
      {crisis && <CrisisLabel {...crisis} />}
    </>
  );
}

/** Faixa de situação dentro da ilha de preparo. */
export function StatusStrip() {
  const { crisis, fight } = useIslands();
  if (!crisis && !fight) return null;
  return (
    <div className={cn("flex items-center justify-center gap-3 px-4 py-1 text-xs font-bold text-white", crisis ? "bg-red-950" : "bg-emerald-950")}>
      <StatusLine crisis={crisis} fight={fight} />
    </div>
  );
}

/** Rodada e de quem é a vez no combate em que o personagem está. */
export function fightNow(mine, charId, names) {
  const b = mine?.battle;
  if (!b) return null;
  const turn = b.turn;
  const me = !b.init && turn?.pc === charId;
  const text = b.init
    ? "Iniciativa"
    : me
      ? "Sua vez!"
      : turn?.pc
        ? `Vez de ${names.get(turn.pc) || "um aliado"}`
        : turn?.npc
          ? `Vez de ${b.npcs?.find((n) => n.key === turn.npc)?.name || "um adversário"}`
          : b.side === "pc"
            ? "Vez dos jogadores"
            : "";
  return { id: mine.groupId, title: b.title || "Combate", round: b.round || 1, text, mine: me };
}

/**
 * Ilha de situação da ficha, em todas as abas: avisa que o personagem está num
 * combate aberto (rodada, de quem é a vez e atalho) e que está em crise. Abre
 * sozinha ao entrar no combate e na vez do personagem, e depois encolhe. Com algo
 * em preparo, some e vira a faixa de cima daquela ilha.
 */
export default function StatusIsland({ player, battle, showCrisis = true, showBattle = true }) {
  const hp = player?.stats?.hp || {};
  const max = Number(hp.max) || 0;
  const cur = Number(hp.current) || 0;
  const inCrisis = showCrisis && !!max && cur <= max / 2;
  const { groups } = useGroups();
  const names = useMemo(() => new Map((groups || []).flatMap((g) => g.characters || []).map((c) => [c?.id, c?.name])), [groups]);
  const crisis = inCrisis ? { down: cur <= 0, cur, max } : null;
  const fight = showBattle ? fightNow(battle, player?.id, names) : null;
  useIslandNotice("crisis", crisis);
  useIslandNotice("fight", fight);
  const { prep } = useIslands();
  const [open, setOpen] = useState(false);
  // Entrar no combate ou chegar a vez abre o aviso; ele encolhe sozinho.
  const cue = fight ? `${fight.id}:${fight.mine ? `mine${fight.round}` : ""}` : "";
  useEffect(() => setOpen(!!cue), [cue]);
  useEffect(() => {
    if (!open || prep) return undefined;
    const id = setTimeout(() => setOpen(false), 9000);
    return () => clearTimeout(id);
  }, [open, prep, cue]);
  const wide = open && !!fight;
  return (
    <>
      {inCrisis && <div aria-hidden className="aq-crisis-vignette pointer-events-none fixed inset-0 z-[30]" />}
      <div className="tw aq-above-dock pointer-events-none fixed inset-x-0 z-[31] flex justify-center px-3">
        <AnimatePresence>
          {(crisis || fight) && !prep && (
            <IslandShell
              key="status"
              floor="status"
              face={wide ? "open" : "line"}
              aria-label={fight ? "Combate em andamento" : "Em crise"}
              className={cn("text-white", crisis ? "bg-red-950/90 shadow-[0_6px_24px_rgba(220,38,38,.45)]" : "bg-emerald-950/90")}
              style={{ borderColor: crisis ? "rgb(239 68 68 / .6)" : fight?.mine ? "rgb(52 211 153)" : "rgb(16 185 129 / .5)" }}
            >
              {wide ? (
                <div className="flex w-[25rem] max-w-full flex-col gap-1.5 p-2.5 pl-4">
                  <div className="flex items-center gap-3">
                    <Swords className={cn("size-5 shrink-0 text-emerald-400", fight.mine && "animate-pulse")} />
                    <div role="status" className="min-w-0 flex-1">
                      <p className="m-0 break-words text-sm font-bold leading-tight">{fight.mine ? `Sua vez, ${player.name || "aventureiro"}!` : `${player.name || "O personagem"} está em combate`}</p>
                      <p className="m-0 truncate text-xs text-white/75">{[fight.title, `Rodada ${fight.round}`, !fight.mine && fight.text].filter(Boolean).join(" · ")}</p>
                    </div>
                    <Button asChild size="sm" className="shrink-0 rounded-full bg-emerald-400 text-emerald-950 hover:bg-emerald-300"><a href={`#${battlePath(fight.id)}`}>Abrir combate</a></Button>
                    <Button size="icon-sm" variant="ghost" className="shrink-0 rounded-full text-white hover:bg-white/15 hover:text-white" aria-label="Encolher o aviso" onClick={() => setOpen(false)}><ChevronDown /></Button>
                  </div>
                  {crisis && <div className="flex text-xs font-bold"><CrisisLabel {...crisis} /></div>}
                </div>
              ) : fight ? (
                <button type="button" onClick={() => setOpen(true)} aria-label={`Em combate, rodada ${fight.round}${fight.text ? `, ${fight.text}` : ""}. Abrir o aviso`} className="flex min-h-10 max-w-full items-center gap-3 px-4 text-xs font-bold text-white outline-none focus-visible:underline">
                  <StatusLine crisis={crisis} fight={fight} />
                </button>
              ) : (
                <div className="flex min-h-8 items-center px-3.5 text-xs font-bold"><StatusLine crisis={crisis} /></div>
              )}
            </IslandShell>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
