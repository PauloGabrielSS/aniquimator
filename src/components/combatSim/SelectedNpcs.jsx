import React, { useCallback, useMemo, useState } from "react";
import { snapCenterToCursor } from "@dnd-kit/modifiers";
import { DndContext, DragOverlay, pointerWithin, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors } from "@dnd-kit/core";
import { Crown, Eye, EyeOff, Feather, FileText, Pencil, Skull, Trash2, UserPlus, Users } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useCombatView } from "@/lib/combatView";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useGroups } from "@local-db/groups";
import NpcListItem from "./selectedNpcs/NpcListItem";
import SelectedNpcsHeader from "./selectedNpcs/SelectedNpcsHeader";
import AddParty from "./order/AddParty";
import PartyRow from "./order/PartyRow";

/** Lista do grupo. A ordem vem de quem está agindo, quem falta, quem agiu e quem caiu. */
function StaticList({ children }) {
  return <ul className="m-0 flex flex-col gap-2 p-0">{children}</ul>;
}

/** Alvo de soltar no pé da tela enquanto um cartão é arrastado. */
function DropTarget({ id, icon: Icon, label, tone }) {
  const { setNodeRef, isOver } = useDroppable({ id });
  return (
    <div ref={setNodeRef} className={cn("flex min-h-14 min-w-40 items-center justify-center gap-2 rounded-2xl border-2 border-dashed bg-background/95 px-4 text-sm font-semibold shadow-lg backdrop-blur transition-colors", tone, isOver && "scale-105 border-solid")}>
      <Icon className="size-5" /> {label}
    </div>
  );
}

const PLAIN = { pc: { Icon: Users, text: "text-emerald-700 dark:text-emerald-300", on: "border-emerald-500/60 bg-emerald-500/5" }, npc: { Icon: Skull, text: "text-rose-700 dark:text-rose-300", on: "border-rose-500/50 bg-rose-500/5" } };

/** Regra resumida dos pontos, com a página do livro (resumo próprio, nunca o texto do livro). */
const POINT_RULES = {
  fp: {
    title: "Pontos de Fabula",
    lines: [
      ["Evocar um Traço", "depois de um teste, gaste 1 para rolar de novo um ou os dois dados, usando a Identidade, o Tema ou a Origem (p. 46)."],
      ["Evocar um Laço", "gaste 1 para somar ao teste a força de um Laço ligado à situação (p. 47)."],
      ["Mudar a história", "gaste para pôr na cena um detalhe a favor do grupo, com o mestre de acordo (p. 96–98)."],
      ["Poderes", "alguns feitiços, habilidades e Artes cobram Pontos de Fabula."],
      ["Como ganha", "cada personagem começa a sessão com 3, e ganha 1 a cada falha crítica."],
      ["Fim da sessão", "os pontos gastos pela mesa, divididos pelos personagens, viram EXP (p. 226)."],
    ],
  },
  up: {
    title: "Pontos de Ultima",
    lines: [
      ["O que são", "os Pontos de Fabula dos vilões: 5 para um vilão menor, 10 para um maior e 15 para um supremo."],
      ["Como gasta", "o vilão tem três jeitos de gastar Pontos de Ultima (p. 101)."],
      ["Escapar", "1 ponto: sai da cena em segurança, e o mestre narra como."],
      ["Recuperar-se", "1 ponto: se livra de todas as condições."],
      ["Como os PF", "também servem para rolar de novo e para alguns poderes que aceitam 1 Ponto de Ultima no lugar de 1 de Fabula."],
      ["Fim da sessão", "cada Ponto de Ultima gasto pelos vilões vira EXP para cada personagem (p. 226)."],
    ],
  },
};

function PointChip({ kind, total, people }) {
  const r = POINT_RULES[kind];
  const fp = kind === "fp";
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" title={`${r.title}: como funcionam`} className={cn("inline-flex items-center gap-1 rounded-md border px-1.5 text-[0.6875rem] font-semibold tabular-nums outline-none hover:brightness-110 focus-visible:ring-2 focus-visible:ring-ring", fp ? "border-teal-500/40 bg-teal-500/10 text-teal-800 dark:text-teal-300" : "border-violet-500/40 bg-violet-500/10 text-violet-800 dark:text-violet-300")}>
          {fp ? <Feather className="size-3" /> : <Crown className="size-3" />} {total} {fp ? "PF" : "PU"}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw flex w-80 flex-col gap-2.5 p-3 text-sm">
        <p className={cn("m-0 flex items-center gap-1.5 font-semibold", fp ? "text-teal-800 dark:text-teal-300" : "text-violet-800 dark:text-violet-300")}>
          {fp ? <Feather className="size-4" /> : <Crown className="size-4" />} {r.title} do grupo: {total}
        </p>
        {people.length > 0 && (
          <ul className="m-0 flex list-none flex-col gap-0.5 rounded-lg bg-muted/50 p-2 text-xs">
            {people.map(([name, n], i) => (
              <li key={i} className="flex justify-between gap-2"><span className="truncate">{name}</span><b className="tabular-nums">{n}</b></li>
            ))}
          </ul>
        )}
        <dl className="m-0 flex flex-col gap-1.5 text-xs">
          {r.lines.map(([t, d]) => (
            <div key={t}>
              <dt className="inline font-semibold">{t}: </dt>
              <dd className="m-0 inline text-muted-foreground">{d}</dd>
            </div>
          ))}
        </dl>
        <p className="m-0 text-[0.625rem] text-muted-foreground">Resumo do Livro Básico de Fabula Ultima.</p>
      </PopoverContent>
    </Popover>
  );
}

/** Pontos de Fabula (jogadores) e de Ultima (vilões) que o grupo tem agora; tocar explica. */
function GroupPoints({ fp, up, fpPeople = [], upPeople = [] }) {
  const view = useCombatView();
  if (!view.fp) fp = null;
  if (!view.up) up = null;
  return (
    <>
      {fp != null && <PointChip kind="fp" total={fp} people={fpPeople} />}
      {up != null && <PointChip kind="up" total={up} people={upPeople} />}
    </>
  );
}

const STATE_LABEL = { 0: "Agindo agora", 1: "Ainda pode agir", 2: "Já agiu", 3: "Caído" };
const STATE_TONE = { 0: "text-primary", 1: "text-foreground", 2: "text-muted-foreground", 3: "text-rose-700 dark:text-rose-400" };

/** "Turnos 1/2": tocar mostra quem já agiu, quem ainda pode agir e quantos turnos cada um ainda tem. */
function TurnsChip({ taken, total, who }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" title="Quem já agiu e quem ainda pode agir" className="rounded-md bg-background px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
          Turnos {taken}/{total}
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-72 p-2">
        <p className="m-0 px-1 pb-1.5 text-xs font-semibold text-muted-foreground">Turnos nesta rodada: {taken} de {total}</p>
        <ul className="m-0 flex list-none flex-col gap-1 p-0">
          {who.map((w) => (
            <li key={w.key} className={cn("flex items-center gap-2 rounded-lg px-1.5 py-1 text-sm", w.state === 0 && "bg-primary/10", w.state >= 2 && "opacity-70")}>
              <span className="grid size-7 shrink-0 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold text-muted-foreground" style={w.img ? { backgroundImage: `url("${w.img}")` } : undefined}>{!w.img && (w.name || "?").slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{w.name}</span>
                <span className={cn("block text-[0.6875rem]", STATE_TONE[w.state])}>{STATE_LABEL[w.state]}</span>
              </span>
              {/* Bolinhas: cada turno da rodada, cheio = já usado. */}
              <span className="flex shrink-0 flex-col items-end gap-0.5" aria-label={`${w.left} de ${w.total} turnos restantes`}>
                <span className="flex gap-0.5">{Array.from({ length: w.total }, (_, i) => <span key={i} className={cn("size-2 rounded-full border", i < w.total - w.left ? "border-muted-foreground/40 bg-muted-foreground/40" : "border-primary bg-primary/20")} />)}</span>
                <span className="text-[0.625rem] tabular-nums text-muted-foreground">{w.state === 3 ? "—" : w.left === 1 ? "falta 1" : w.left ? `faltam ${w.left}` : "nenhum"}</span>
              </span>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

/** Nome do grupo: tocar abre nome, cor e ícone desse grupo. */
function GroupTitle({ look, name, editor }) {
  const { Icon, text } = look;
  const label = <><Icon className="size-4" /> {name}</>;
  if (!editor) return <h3 className={cn("m-0 flex items-center gap-1.5 text-sm font-semibold", text)}>{label}</h3>;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button type="button" title="Nome, cor e ícone do grupo" className={cn("group/t m-0 flex items-center gap-1.5 rounded-md text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-ring", text)}>
          {label}
          <Pencil className="size-3 opacity-0 transition-opacity group-hover/t:opacity-60" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="tw w-80 p-3">{editor}</PopoverContent>
    </Popover>
  );
}

/** Um grupo do combate: nome, turnos da rodada e quem luta nele. */
function Side({ side, look, name, round, extra, editor, points, who = [], dropping, children }) {
  const { on, text } = look;
  const { setNodeRef, isOver } = useDroppable({ id: `group:${side}` });
  const total = round.taken[side] + round.left[side];
  const active = round.side === side;
  return (
    <section ref={setNodeRef} aria-label={name} data-side={side} className={cn("flex min-w-0 flex-col gap-2 rounded-2xl border p-2 transition-colors", active ? on : "border-transparent bg-muted/30", dropping && "border-2 border-dashed border-primary/50", dropping && isOver && "border-solid border-primary bg-primary/5")}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2 gap-y-1 px-1">
        <GroupTitle look={look} name={name} editor={editor} />
        {points}
        {total > 0 && <TurnsChip taken={round.taken[side]} total={total} who={who} />}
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
  npcs, selectedId, isMobile, useDragAndDrop = true, onOpen, onSort, onRemove, onTurns, onStat, onNewRound, onClocks, onNotes, live, onToggleHidden, onRevealAll, onMemo, onAnon, onPhase, turn, onTurnOf, pcs, hitTypes,
  party = [], first, skipped = [], round, readOnly, pcLive, onHidePc, onParty, onBase, onPcTurn, onOpenSheet, pickedPc, onPickPc, orient = "auto", tools, onAddParty, top, timeline, info, downPcs = [], groupOf = (ref) => (ref.pc ? "pc" : "npc"), groupNames = { pc: "Jogadores", npc: "Adversários" }, onSwitchGroup, groupEditor, groupStyles = PLAIN, onConds, pcNames = {}, pcImgs = {}, groupList = ["pc", "npc"],
}) {
  const [dragged, setDragged] = useState(null); // { kind, id, g, name, img, hidden }
  // Mouse: arrastar começa ao mover 8 px com o botão apertado (clicar continua abrindo a ficha).
  // Toque: segurar um instante, para não brigar com a rolagem da página.
  const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 8 } }), useSensor(TouchSensor, { activationConstraint: { delay: 300, tolerance: 8 } }));
  const [fabula, setFabula] = useState({}); // Pontos de Fabula de cada personagem, lidos da ficha pela linha dele
  const onFabula = useCallback((id, n) => setFabula((f) => (f[id] === n ? f : { ...f, [id]: n })), []);
  const { groups } = useGroups();
  const mastered = useMemo(() => (groups || []).filter((g) => g.isOwner), [groups]);

  // Com a lateral do combate, o botão abre a aba Jogadores dela; sem ela, a janelinha de sempre.
  // Nos dois grupos, só o ícone (o nome aparece ao passar o mouse). Abre a aba Jogadores já mirando este grupo.
  const add = (g) =>
    !readOnly && mastered.length > 0 && (onAddParty ? (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button size="icon-sm" variant="outline" className="size-7" onClick={() => onAddParty(g)} aria-label={`Adicionar da mesa em ${groupNames[g]}`}><UserPlus className="size-3.5" /></Button>
        </TooltipTrigger>
        <TooltipContent>Adicionar da mesa em {groupNames[g]}</TooltipContent>
      </Tooltip>
    ) : g === "pc" ? <AddParty party={party} mastered={mastered} onChange={onParty} /> : null);

  // Fabula não tem ordem de iniciativa: em cada grupo vem quem está agindo, depois quem
  // ainda não agiu, depois quem já agiu e por último quem caiu (a ordem da lista desempata).
  const rank = (x) => (x.now ? 0 : x.down ? 3 : x.done ? 2 : 1);
  // Lados para a dificuldade e a Iniciativa: os grupos com jogadores são o lado do grupo
  // (sem jogadores na luta, o grupo "pc"); NPCs nesses grupos são aliados, os outros adversários.
  const heroSide = new Set(party.length ? party.map((m) => groupOf({ pc: m.id })) : ["pc"]);
  const foes = npcs.filter((n) => n.id && !heroSide.has(groupOf({ npc: n.combatId })));
  const allies = npcs.filter((n) => n.id && heroSide.has(groupOf({ npc: n.combatId })));
  const members = [
    ...party.map((m, i) => ({ key: `pc:${m.id}`, pc: m, i, g: groupOf({ pc: m.id }), now: turn?.pc === m.id, done: !!m.acted, down: downPcs.includes(m.id) })),
    ...npcs.map((n, i) => {
      const turns = n.combatStats?.turns || [];
      return { key: n.combatId, npc: n, i: 1000 + i, g: groupOf({ npc: n.combatId }), now: turn?.npc === n.combatId, hid: !!live && !!n.id && !!n.combatStats?.hidden && turn?.npc !== n.combatId, done: turns.length > 0 && turns.every(Boolean), down: !n.id || (n.combatStats?.currentHp ?? 1) <= 0 };
    }),
  ].sort((a, b) => (a.hid ? 1 : 0) - (b.hid ? 1 : 0) || rank(a) - rank(b) || a.i - b.i);
  const switchesOf = (ref, g) => (onSwitchGroup ? groupList.filter((o) => o !== g).map((o) => ({ label: groupNames[o], onSelect: () => onSwitchGroup(ref, o) })) : []);
  const row = (x) =>
    x.pc ? (
      <PartyRow
        key={x.key}
        member={x.pc}
        readOnly={readOnly}
        onTheClock={x.now}
        skipped={skipped.includes(x.pc.id)}
        live={pcLive && x.pc.groupId === pcLive.groupId ? { state: pcLive.states[x.pc.id], hit: pcLive.hits.filter((h) => h.charId === x.pc.id && h.status !== "cancelled").at(-1), votes: pcLive.votes?.count?.[x.pc.id] || 0, onHit: () => pcLive.onHit(x.pc.id), onCancel: pcLive.onCancel } : null}
        onBase={onBase}
        onTurn={() => onPcTurn(x.pc.id)}
        onActed={() => onParty(party.map((y) => (y.id === x.pc.id ? { ...y, acted: !y.acted } : y)))}
        onRemove={() => onParty(party.filter((y) => y.id !== x.pc.id))}
        onOpenSheet={() => onOpenSheet(x.pc.id)}
        picked={pickedPc === x.pc.id}
        onPick={onPickPc ? () => onPickPc(x.pc.id) : null}
        onFabula={onFabula}
        onConds={onConds}
        onToggleHidden={readOnly || !x.pc.groupId ? null : onHidePc}
        switches={switchesOf({ pc: x.pc.id }, x.g)}
      />
    ) : (
      <NpcListItem
        key={x.key}
        npc={x.npc}
        selectedNpcID={selectedId}
        handleListItemClick={(_e, id) => onOpen(id)}
        handleUpdateNpcTurns={onTurns}
        handleRemoveNPC={onRemove}
        isMobile={isMobile}
        handleHpMpClick={onStat}
        selectedNPCs={npcs}
        live={live}
        onToggleHidden={onToggleHidden}
        onAnon={onAnon}
        onMemo={onMemo}
        onPhase={onPhase}
        onTheClock={x.now}
        skipped={skipped.includes(x.npc.combatId)}
        onTurnOf={onTurnOf}
        hitTypes={hitTypes}
        switches={switchesOf({ npc: x.npc.combatId }, x.g)}
      />
    );
  const group = (g) => {
    const list = members.filter((x) => x.g === g);
    const pcsIn = list.filter((x) => x.pc);
    const villains = list.filter((x) => x.npc?.id && x.npc.villain && x.npc.combatStats?.ultima !== undefined);
    const fp = pcsIn.length && pcsIn.some((x) => fabula[x.pc.id] != null) ? pcsIn.reduce((t, x) => t + (fabula[x.pc.id] || 0), 0) : null;
    const up = villains.length ? villains.reduce((t, x) => t + (Number(x.npc.combatStats.ultima) || 0), 0) : null;
    return (
      <Side key={g} side={g} look={groupStyles[g]} points={<GroupPoints fp={fp} up={up} fpPeople={pcsIn.filter((x) => fabula[x.pc.id] != null).map((x) => [pcNames[x.pc.id] || "Personagem", fabula[x.pc.id]])} upPeople={villains.map((x) => [x.npc.name, Number(x.npc.combatStats.ultima) || 0])} />} name={groupNames[g]} round={round} editor={groupEditor ? groupEditor(g) : null} extra={add(g)}
        dropping={dragged && dragged.g !== g}
        who={list.map((x) => {
          const turns = x.npc ? x.npc.combatStats?.turns || [] : [!!x.pc.acted];
          const total = Math.max(1, turns.length);
          return { key: x.key, name: x.pc ? pcNames[x.pc.id] || "Personagem" : x.npc.name, img: x.pc ? pcImgs[x.pc.id] : x.npc.imgurl, state: rank(x), total, left: x.down ? 0 : total - turns.filter(Boolean).length };
        })}>
        {list.length ? (
          <StaticList>
            {list.map((x, i) => (
              <React.Fragment key={x.key}>
                {/* Traço leve entre quem ainda vai agir e quem já agiu (ou caiu); e outro antes dos escondidos dos jogadores. */}
                {(() => {
                  const prev = list[i - 1];
                  const label = !prev ? null : x.hid ? (!prev.hid ? "escondidos" : null) : rank(x) >= 2 && rank(x) !== rank(prev) ? (rank(x) === 2 ? "já agiram" : "caídos") : null;
                  return label && (
                    <li role="separator" aria-label={label} className="flex list-none items-center gap-2 px-1 text-[0.625rem] font-medium uppercase tracking-wide text-muted-foreground/70">
                      <span className="h-px flex-1 bg-border" /> {label === "escondidos" && <EyeOff className="size-3" />}{label}
                      {/* Reforços preparados: revelar todos os escondidos deste grupo de uma vez. */}
                      {label === "escondidos" && onRevealAll && list.filter((y) => y.hid).length > 1 && (
                        <button type="button" onClick={() => onRevealAll(list.filter((y) => y.hid).map((y) => y.npc).filter(Boolean))} className="aq-spin-border rounded bg-background px-1.5 py-0.5 normal-case tracking-normal text-primary hover:bg-primary/10">
                          Revelar todos
                        </button>
                      )}
                      <span className="h-px flex-1 bg-border" />
                    </li>
                  );
                })()}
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
      <SelectedNpcsHeader selectedNPCs={npcs} foes={foes} allies={allies} isMobile={isMobile} onNotesClick={onNotes} onClockClick={onClocks} handleResetTurns={onNewRound} pcs={pcs} tools={tools} info={info} />
      {top}
      {timeline}
      <div data-npc-scroll className="tw @container min-h-0 flex-1 overflow-y-auto pt-2">
        {/* Quem começa a rodada vem primeiro. Com espaço e jogadores na luta, os lados ficam frente a frente. */}
        {/* Vertical: um lado embaixo do outro; horizontal: lado a lado; automático: decide pela largura do painel. */}
        <DndContext
        sensors={readOnly ? [] : sensors}
        collisionDetection={pointerWithin}
        onDragStart={({ active }) => {
          const d = active.data.current || {};
          const x = members.find((m) => (d.kind === "pc" ? m.pc?.id === d.id : m.npc?.combatId === d.id));
          if (!x) return;
          setDragged({ ...d, g: x.g, name: x.pc ? pcNames[x.pc.id] || "Personagem" : x.npc.name, img: x.pc ? pcImgs[x.pc.id] : x.npc.imgurl, hidden: x.pc ? !!d.hidden : !!x.npc?.combatStats?.hidden, npc: x.npc });
        }}
        onDragCancel={() => setDragged(null)}
        onDragEnd={({ over }) => {
          const d = dragged;
          setDragged(null);
          if (!d || !over) return;
          const ref = d.kind === "pc" ? { pc: d.id } : { npc: d.id };
          if (String(over.id).startsWith("group:")) {
            const to = String(over.id).slice(6);
            if (to !== d.g) onSwitchGroup?.(ref, to);
          } else if (over.id === "drop:remove") {
            if (d.kind === "pc") onParty(party.filter((m) => m.id !== d.id));
            else onRemove(d.id);
          } else if (over.id === "drop:hide") d.npc ? onToggleHidden?.(d.npc) : onHidePc?.(d.id, !d.hidden);
          else if (over.id === "drop:sheet") d.kind === "pc" ? onPickPc?.(d.id) : onOpen(d.id);
        }}
      >
        {/* Os grupos lado a lado, começando por quem começou a rodada. Com mais de dois (experimental), quantos couberem. */}
        <div
          className={cn("grid grid-cols-1 items-start gap-2", groupList.length === 2 && both && (orient === "h" ? "grid-cols-2" : orient === "auto" && "@3xl:grid-cols-2"))}
          style={groupList.length > 2 && orient !== "v" ? { gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))" } : undefined}
        >
          {(groupList.includes(first) ? [...groupList.slice(groupList.indexOf(first)), ...groupList.slice(0, groupList.indexOf(first))] : groupList).filter((g) => g !== "pc" || both || !readOnly).map(group)}
        </div>
        <DragOverlay dropAnimation={null} modifiers={[snapCenterToCursor]}>
          {dragged && (
            <div className="tw pointer-events-none inline-flex w-max max-w-64 items-center gap-2 rounded-full border bg-background py-1 pl-1 pr-3 text-sm font-semibold shadow-xl">
              <span className="grid size-7 place-items-center overflow-hidden rounded-full bg-muted bg-cover bg-center text-[0.625rem] font-bold" style={dragged.img ? { backgroundImage: `url("${dragged.img}")` } : undefined}>{!dragged.img && (dragged.name || "?").slice(0, 2).toUpperCase()}</span>
              {dragged.name}
            </div>
          )}
        </DragOverlay>
        {dragged && (
          <div className="tw pointer-events-auto fixed inset-x-0 bottom-20 z-50 flex flex-wrap justify-center gap-3 px-3">
            {(dragged.kind === "npc" || onPickPc) && <DropTarget id="drop:sheet" icon={FileText} label="Ver a ficha" tone="border-primary/60 text-primary" />}
            <DropTarget id="drop:remove" icon={Trash2} label="Tirar do combate" tone="border-rose-500/60 text-rose-700 dark:text-rose-300" />
            {(dragged.kind === "npc" ? live && onToggleHidden : onHidePc) && <DropTarget id="drop:hide" icon={dragged.hidden ? Eye : EyeOff} label={dragged.hidden ? "Revelar aos jogadores" : "Esconder dos jogadores"} tone="border-muted-foreground/50 text-foreground" />}
            <p className="m-0 w-full text-center text-xs font-medium text-muted-foreground">ou solte no outro grupo para mudar de time</p>
          </div>
        )}
      </DndContext>
      </div>
    </>
  );
}
