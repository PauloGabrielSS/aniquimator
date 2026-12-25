import React from "react";
import { UsersRound, ChevronLeft, ChevronRight, Crown, Dices, EyeOff, Flag, Hand, RotateCcw, SkipForward, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initiativeResult, npcLabel, beats, turnTrack } from "../../libs/combat";
import { Stepper } from "../npc/forms/NpcBasicsForm";

const SIDE0 = { pc: "Jogadores", npc: "Adversários" };
const Chip = ({ on, onClick, children, title }) => (
  <button type="button" aria-pressed={on} title={title} onClick={onClick} className={cn("inline-flex min-h-8 max-w-full items-center gap-1 rounded-lg border px-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-emerald-600 bg-emerald-600 text-white" : "bg-background hover:bg-muted")}>{children}</button>
);

/** Voltar, pular e avançar o turno. */
export function TurnButtons({ onBack, onSkip, onNext, current }) {
  return (
    <span className="ml-auto flex flex-wrap items-center justify-end gap-1" role="group" aria-label="Turnos">
      <Button size="sm" variant="outline" disabled={!onBack} onClick={onBack || undefined} data-shortcut="b" aria-keyshortcuts="B" title="Voltar ao turno anterior"><ChevronLeft /> Voltar</Button>
      {onSkip && <Button size="sm" variant="ghost" onClick={onSkip} title={`${current} não age neste turno`}><SkipForward /> Pular</Button>}
      <Button size="sm" onClick={onNext} data-shortcut="n" aria-keyshortcuts="N" title={current ? `Encerrar o turno de ${current} e chamar o próximo` : "Chamar o próximo a agir"}>Avançar <ChevronRight /></Button>
    </span>
  );
}

/** Quem começa, teste em grupo de Iniciativa e de que lado é a vez. */
export default function InitiativeBar({ enc, npcs, names, round, highest, canAsk, canSurprise, onFirst, onInit, onTurn, onNewRound, onNext, onSkip, onBack, current, bare, compact, noButtons, groupNames, onGroups }) {
  const SIDE = { ...SIDE0, ...groupNames };
  const groupsBtn = onGroups && <Button size="sm" variant="ghost" onClick={onGroups} title="Nomes dos grupos e quem está em cada um"><UsersRound /> Grupos</Button>;
  const init = enc.init;
  // `bare`: dentro do painel "Rodada e turnos" (sem o próprio card). `compact`: sem os nomes e a trilha, que o painel da rodada já mostra.
  const box = bare ? "flex flex-wrap items-center gap-2 text-sm" : "flex flex-wrap items-center gap-2 rounded-2xl border bg-card px-3 py-2 text-sm text-card-foreground";
  const buttons = noButtons ? null : <TurnButtons onBack={onBack} onSkip={onSkip} onNext={onNext} current={current} />;
  // Sem jogadores no encontro não há Iniciativa: só a fila dos NPCs.
  if (!enc.party?.length)
    return (
      <section aria-label="De quem é a vez" className={box}>
        <span className="flex min-w-0 items-center gap-1.5 font-semibold"><Hand className="size-4 shrink-0 text-rose-500" /> <span className="truncate">{current ? `Vez de ${current}` : round.npcLeft.length ? "Ninguém na vez" : "Todos agiram"}</span></span>
        {buttons}
      </section>
    );
  if (init) {
    const r = initiativeResult(init);
    return (
      <section aria-label="Teste de Iniciativa" className={cn(box, "border-amber-500/50")}>
        <span className="flex items-center gap-1.5 font-semibold"><Zap className="size-4 text-amber-500" /> Teste de Iniciativa</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">ND <Stepper className="w-28" label="dificuldade da Iniciativa" value={init.dl} min={0} max={40} onChange={(dl) => onInit({ ...init, dl })} /></span>
        <div className="flex basis-full flex-wrap gap-1.5">
          {(enc.party || []).map((m) => {
            const lead = m.id === init.leader;
            const x = init.rolls?.[m.id];
            return (
              <button key={m.id} type="button" aria-pressed={lead} title={lead ? "Líder do teste" : "Tocar para ser o líder"} disabled={!!x && !lead} onClick={() => !lead && onInit({ ...init, id: String(Date.now()), leader: m.id, rolls: {} })} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-2 text-xs", lead ? "border-amber-500/60 bg-amber-500/10 font-semibold" : "bg-background")}>
                {lead && <Crown className="size-3.5 text-amber-500" />} {names[m.id] || "Personagem"}
                <span className={cn("tabular-nums", x ? (lead || beats(x, 10) ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground") : "text-muted-foreground")}>{x ? (lead ? x.total : beats(x, 10) ? `${x.total} ajuda` : `${x.total} não ajuda`) : "esperando"}</span>
              </button>
            );
          })}
        </div>
        {r.total != null && (
          <p className="m-0 min-w-0 flex-1 text-xs">
            {init.rolls[init.leader].total}{r.helpers ? ` + ${r.helpers} de apoio` : ""}{r.bond ? ` + ${r.bond} de Laço` : ""} = <b className="text-sm tabular-nums">{r.total}</b> contra {init.dl}: <b>{r.win ? "os jogadores começam" : "os adversários começam"}</b>
          </p>
        )}
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => onInit(null)}><X /> Cancelar</Button>
          <Button size="sm" disabled={r.total == null} onClick={() => onFirst(r.win ? "pc" : "npc", r.total)}>Usar resultado</Button>
        </div>
      </section>
    );
  }
  if (!enc.first)
    return (
      <section aria-label="Iniciativa" className={box}>
        <span className="flex items-center gap-1.5 font-semibold"><Zap className="size-4 text-amber-500" /> Quem começa?</span>
        <div className="flex flex-wrap gap-1.5 sm:ml-auto">
          {canAsk && <Button size="sm" onClick={() => onInit({ id: String(Date.now()), leader: enc.party[0].id, dl: highest, rolls: {} })}><Dices /> Pedir teste</Button>}
          {groupsBtn}
          <Button size="sm" variant="outline" onClick={() => onFirst("pc")}>{SIDE.pc}</Button>
          <Button size="sm" variant="outline" onClick={() => onFirst("npc")}>{SIDE.npc}</Button>
          {canSurprise && (
            <span className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Rodada surpresa">
              <span className="text-xs text-muted-foreground">Surpresa:</span>
              <Button size="sm" variant="outline" title={`Só ${SIDE.pc} age nesta rodada`} onClick={() => onFirst("pc", undefined, true)}><EyeOff /> de {SIDE.pc}</Button>
              <Button size="sm" variant="outline" title={`Só ${SIDE.npc} age nesta rodada`} onClick={() => onFirst("npc", undefined, true)}><EyeOff /> de {SIDE.npc}</Button>
            </span>
          )}
        </div>
      </section>
    );
  const { side, pcLeft, npcLeft } = round;
  const track = turnTrack(enc.first, round);
  // Dentro do painel da rodada: só quem começou (e trocar), o resto o painel mostra.
  if (compact)
    return (
      <p className="m-0 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        <Zap className="size-3.5 text-amber-500" />
        {enc.surprise ? `Rodada surpresa: só ${SIDE[enc.surprise]} age` : `Começa: ${SIDE[enc.first]}`}
        <button type="button" onClick={() => onFirst(null)} className="font-medium text-foreground/80 underline-offset-2 hover:underline">Escolher de novo</button>
        {onGroups && <button type="button" onClick={onGroups} className="font-medium text-foreground/80 underline-offset-2 hover:underline">Grupos</button>}
      </p>
    );
  return (
    <section aria-label="De quem é a vez" className={cn(box, side === "pc" && "border-emerald-500/50", side === "npc" && "border-rose-500/40")}>
      <span className="flex items-center gap-1.5 font-semibold">
        {side === "end" ? <Flag className="size-4 text-primary" /> : <Hand className={cn("size-4", side === "pc" ? "text-emerald-600" : "text-rose-500")} />}
        {side === "end" ? "Todos agiram" : `Vez de ${SIDE[side]}`}
      </span>
      {!compact && side === "pc" && pcLeft.map((id) => <Chip key={id} title="Dar a vez" on={enc.turn?.pc === id} onClick={() => onTurn({ pc: id })}>{names[id] || "Personagem"}</Chip>)}
      {!compact && side === "npc" && npcLeft.map((id) => <Chip key={id} title="Dar a vez" on={enc.turn?.npc === id} onClick={() => onTurn({ npc: id })}><span className="truncate">{npcLabel(npcs.find((n) => n.combatId === id))}</span></Chip>)}
      {side === "end" && <Button size="sm" onClick={onNewRound}><RotateCcw /> Nova rodada</Button>}
      <button type="button" onClick={() => onFirst(null)} title="Escolher de novo quem começa" className="text-xs text-muted-foreground hover:text-foreground hover:underline">{enc.surprise ? `Rodada surpresa: só ${SIDE[enc.surprise]} age` : `Começa: ${SIDE[enc.first]}`}</button>
      {buttons}
      {!compact && track.done.length + track.next.length > 0 && (
        <div className="flex basis-full flex-wrap items-center gap-1" role="img" aria-label={`Turnos da rodada: ${track.done.length} feitos, ${track.next.length} por fazer`}>
          {[...track.done, ...track.next].map((who, i) => {
            const past = i < track.done.length;
            const current = i === track.done.length;
            return (
              <span key={i} title={`Turno ${i + 1}: ${SIDE[who].toLowerCase()}${past ? " (feito)" : current ? " (agora)" : ""}`} className={cn("grid h-5 min-w-5 place-items-center rounded-md px-1 text-[0.625rem] font-bold", who === "pc" ? "bg-emerald-600 text-white" : "bg-rose-600 text-white", past && "opacity-35", !past && !current && "opacity-75", current && (who === "pc" ? "ring-2 ring-emerald-500/50 ring-offset-1 ring-offset-card" : "ring-2 ring-rose-500/50 ring-offset-1 ring-offset-card"))}>
                {past ? "✓" : who === "pc" ? "J" : "A"}
              </span>
            );
          })}
        </div>
      )}
    </section>
  );
}
