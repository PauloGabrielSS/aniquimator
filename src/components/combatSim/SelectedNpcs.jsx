import React, { useCallback, useMemo, useState } from "react";
import { DndContext } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Crown, Pencil, Skull, Sparkle, UserPlus, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useGroups } from "@local-db/groups";
import NpcListItem from "./selectedNpcs/NpcListItem";
import SelectedNpcsHeader from "./selectedNpcs/SelectedNpcsHeader";
import AddParty from "./order/AddParty";
import PartyRow from "./order/PartyRow";

/** Lista do grupo. Sem arrastar: a ordem vem de quem está agindo, quem falta, quem agiu e quem caiu. */
function StaticList({ ids, children }) {
  return (
    <DndContext>
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="m-0 flex flex-col gap-2 p-0">{children}</ul>
      </SortableContext>
    </DndContext>
  );
}

const PLAIN = { pc: { Icon: Users, text: "text-emerald-700 dark:text-emerald-300", on: "border-emerald-500/60 bg-emerald-500/5" }, npc: { Icon: Skull, text: "text-rose-700 dark:text-rose-300", on: "border-rose-500/50 bg-rose-500/5" } };

/** Pontos de Fabula (jogadores) e de Ultima (vilões) que o grupo tem agora. */
function GroupPoints({ fp, up }) {
  return (
    <>
      {fp != null && (
        <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/40 bg-amber-500/10 px-1.5 text-[0.6875rem] font-semibold tabular-nums text-amber-800 dark:text-amber-300" title="Pontos de Fabula dos jogadores deste grupo">
          <Sparkle className="size-3" /> {fp} PF
        </span>
      )}
      {up != null && (
        <span className="inline-flex items-center gap-1 rounded-md border border-violet-500/40 bg-violet-500/10 px-1.5 text-[0.6875rem] font-semibold tabular-nums text-violet-800 dark:text-violet-300" title="Pontos de Ultima dos vilões deste grupo">
          <Crown className="size-3" /> {up} PU
        </span>
      )}
    </>
  );
}

/** Nome do grupo: clicar troca por um campo para renomear (Enter ou sair do campo grava). */
function GroupTitle({ look, name, onRename }) {
  const [draft, setDraft] = useState(null);
  const { Icon, text } = look;
  if (draft !== null)
    return (
      <input
        autoFocus
        value={draft}
        maxLength={30}
        aria-label="Nome do grupo"
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          onRename(draft.trim());
          setDraft(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.currentTarget.blur();
          if (e.key === "Escape") setDraft(null);
        }}
        className="h-7 w-40 rounded-md border bg-background px-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
    );
  const label = <><Icon className="size-4" /> {name}</>;
  return onRename ? (
    <button type="button" onClick={() => setDraft(name)} title="Renomear o grupo" className={cn("group/t m-0 flex items-center gap-1.5 rounded-md text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring", text)}>
      {label}
      <Pencil className="size-3 opacity-0 transition-opacity group-hover/t:opacity-60" />
    </button>
  ) : (
    <h3 className={cn("m-0 flex items-center gap-1.5 text-sm font-semibold", text)}>{label}</h3>
  );
}

/** Um grupo do combate: nome, turnos da rodada e quem luta nele. */
function Side({ side, look, name, round, extra, onRename, points, children }) {
  const { on, text } = look;
  const total = round.taken[side] + round.left[side];
  const active = round.side === side;
  return (
    <section aria-label={name} data-side={side} className={cn("flex min-w-0 flex-col gap-2 rounded-2xl border p-2 transition-colors", active ? on : "border-transparent bg-muted/30")}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1 px-1">
        <GroupTitle look={look} name={name} onRename={onRename} />
        {points}
        {total > 0 && <span className="rounded-md bg-background px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground" title="Turnos feitos nesta rodada">Turnos {round.taken[side]}/{total}</span>}
        {active && <span className={cn("text-[0.6875rem] font-bold", text)}>É a vez deles</span>}
        {extra && <span className="ml-auto">{extra}</span>}
      </div>
      {children}
    </section>
  );
}

/**
 * Ordem do combate: jogadores e adversários, cada lado com os seus turnos. No
 * Fabula os lados alternam, e quem age dentro de cada um é a mesa que decide.
 */
export default function SelectedNpcs({
  npcs, selectedId, isMobile, useDragAndDrop = true, onOpen, onSort, onRemove, onTurns, onStat, onNewRound, onClocks, onNotes, live, onToggleHidden, onPhase, turn, onTurnOf, pcs, hitTypes,
  party = [], first, skipped = [], round, readOnly, pcLive, onParty, onBase, onPcTurn, onOpenSheet, pickedPc, onPickPc, orient = "auto", tools, onAddParty, top, info, downPcs = [], groupOf = (ref) => (ref.pc ? "pc" : "npc"), groupNames = { pc: "Jogadores", npc: "Adversários" }, onSwitchGroup, onRenameGroup, groupStyles = PLAIN, onConds,
}) {
  const [fabula, setFabula] = useState({}); // Pontos de Fabula de cada personagem, lidos da ficha pela linha dele
  const onFabula = useCallback((id, n) => setFabula((f) => (f[id] === n ? f : { ...f, [id]: n })), []);
  const { groups } = useGroups();
  const mastered = useMemo(() => (groups || []).filter((g) => g.isOwner), [groups]);

  // Com a lateral do combate, o botão abre a aba Jogadores dela; sem ela, a janelinha de sempre.
  const add = !readOnly && mastered.length > 0 && (onAddParty ? (
    <Button size="sm" variant="outline" className="h-7" onClick={onAddParty}><UserPlus className="size-3.5" /> Adicionar da mesa</Button>
  ) : <AddParty party={party} mastered={mastered} onChange={onParty} />);

  // Fabula não tem ordem de iniciativa: em cada grupo vem quem está agindo, depois quem
  // ainda não agiu, depois quem já agiu e por último quem caiu (a ordem da lista desempata).
  const rank = (x) => (x.now ? 0 : x.down ? 3 : x.done ? 2 : 1);
  const members = [
    ...party.map((m, i) => ({ key: `pc:${m.id}`, pc: m, i, g: groupOf({ pc: m.id }), now: turn?.pc === m.id, done: !!m.acted, down: downPcs.includes(m.id) })),
    ...npcs.map((n, i) => {
      const turns = n.combatStats?.turns || [];
      return { key: n.combatId, npc: n, i: 1000 + i, g: groupOf({ npc: n.combatId }), now: turn?.npc === n.combatId, done: turns.length > 0 && turns.every(Boolean), down: !n.id || (n.combatStats?.currentHp ?? 1) <= 0 };
    }),
  ].sort((a, b) => rank(a) - rank(b) || a.i - b.i);
  const other = (g) => (g === "pc" ? "npc" : "pc");
  const row = (x) =>
    x.pc ? (
      <PartyRow
        key={x.key}
        member={x.pc}
        readOnly={readOnly}
        onTheClock={x.now}
        skipped={skipped.includes(x.pc.id)}
        live={pcLive && x.pc.groupId === pcLive.groupId ? { state: pcLive.states[x.pc.id], hit: pcLive.hits.filter((h) => h.charId === x.pc.id && h.status !== "cancelled").at(-1), onHit: () => pcLive.onHit(x.pc.id), onCancel: pcLive.onCancel } : null}
        onBase={onBase}
        onTurn={() => onPcTurn(x.pc.id)}
        onActed={() => onParty(party.map((y) => (y.id === x.pc.id ? { ...y, acted: !y.acted } : y)))}
        onRemove={() => onParty(party.filter((y) => y.id !== x.pc.id))}
        onOpenSheet={() => onOpenSheet(x.pc.id)}
        picked={pickedPc === x.pc.id}
        onPick={onPickPc ? () => onPickPc(x.pc.id) : null}
        onFabula={onFabula}
        onConds={onConds}
        switchLabel={onSwitchGroup ? groupNames[other(x.g)] : null}
        onSwitchGroup={onSwitchGroup ? () => onSwitchGroup({ pc: x.pc.id }, other(x.g)) : null}
      />
    ) : (
      <NpcListItem
        key={x.key}
        npc={x.npc}
        selectedNPCID={selectedId}
        handleListItemClick={(_e, id) => onOpen(id)}
        handleUpdateNpcTurns={onTurns}
        handleRemoveNPC={onRemove}
        isMobile={isMobile}
        handleHpMpClick={onStat}
        selectedNPCs={npcs}
        live={live}
        onToggleHidden={onToggleHidden}
        onPhase={onPhase}
        onTheClock={x.now}
        skipped={skipped.includes(x.npc.combatId)}
        onTurnOf={onTurnOf}
        hitTypes={hitTypes}
        switchLabel={onSwitchGroup ? groupNames[other(x.g)] : null}
        onSwitchGroup={onSwitchGroup ? () => onSwitchGroup({ npc: x.npc.combatId }, other(x.g)) : null}
      />
    );
  const group = (g) => {
    const list = members.filter((x) => x.g === g);
    const pcsIn = list.filter((x) => x.pc);
    const villains = list.filter((x) => x.npc?.id && x.npc.villain && x.npc.combatStats?.ultima !== undefined);
    const fp = pcsIn.length && pcsIn.some((x) => fabula[x.pc.id] != null) ? pcsIn.reduce((t, x) => t + (fabula[x.pc.id] || 0), 0) : null;
    const up = villains.length ? villains.reduce((t, x) => t + (Number(x.npc.combatStats.ultima) || 0), 0) : null;
    return (
      <Side key={g} side={g} look={groupStyles[g]} points={<GroupPoints fp={fp} up={up} />} name={groupNames[g]} round={round} onRename={onRenameGroup ? (name) => onRenameGroup(g, name) : null} extra={g === "pc" ? add : null}>
        {list.length ? (
          <StaticList ids={list.map((x) => x.key)}>
            {list.map((x, i) => (
              <React.Fragment key={x.key}>
                {/* Traço leve entre quem ainda vai agir e quem já agiu (ou caiu). */}
                {i > 0 && rank(x) >= 2 && rank(list[i - 1]) < 2 && (
                  <li role="separator" aria-label={rank(x) === 2 ? "Já agiram" : "Caídos"} className="flex list-none items-center gap-2 px-1 text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground/70">
                    <span className="h-px flex-1 bg-border" /> {rank(x) === 2 ? "já agiram" : "caídos"} <span className="h-px flex-1 bg-border" />
                  </li>
                )}
                {row(x)}
              </React.Fragment>
            ))}
          </StaticList>
        ) : (
          <p className="m-0 px-1 pb-1 text-xs text-muted-foreground">
            {g === "pc"
              ? mastered.length ? "Ninguém neste grupo. Adicione os personagens da sua mesa, ou mude alguém de grupo pelo menu \"…\" da ficha." : "Ninguém neste grupo. Para trazer jogadores, você precisa ser o mestre de uma mesa (página Mesas)."
              : npcs.length ? "Ninguém neste grupo. Mude alguém de grupo pelo menu \"…\" da ficha." : isMobile ? "Toque em NPCs para escolher quem entra na luta." : "Clique ou arraste da aba NPCs, na lateral, quem entra na luta."}
          </p>
        )}
      </Side>
    );
  };
  const both = party.length > 0 || members.some((x) => x.g === "pc");
  return (
    <>
      <SelectedNpcsHeader selectedNPCs={npcs} isMobile={isMobile} onNotesClick={onNotes} onClockClick={onClocks} handleResetTurns={onNewRound} pcs={pcs} tools={tools} info={info} />
      {top}
      <div data-npc-scroll className="tw @container min-h-0 flex-1 overflow-y-auto pt-2">
        {/* Quem começa a rodada vem primeiro. Com espaço e jogadores na luta, os lados ficam frente a frente. */}
        {/* Vertical: um lado embaixo do outro; horizontal: lado a lado; automático: decide pela largura do painel. */}
        <div className={cn("grid grid-cols-1 items-start gap-2", both && (orient === "h" ? "grid-cols-2" : orient === "auto" && "@3xl:grid-cols-2"))}>{(first === "npc" ? ["npc", "pc"] : ["pc", "npc"]).filter((g) => g === "npc" || both || !readOnly).map(group)}</div>
      </div>
    </>
  );
}
