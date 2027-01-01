import React, { useState } from "react";
import { Check, Inbox, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { STUDY_GIVES, beats, clockSections, damageAfterAffinity, npcDefenses, npcLabel, statusName, studyLevel } from "../../libs/combat";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { selectCls } from "../gm/MaterialGenerator";
import { FREE_STATUS } from "../../libs/npcs";
import AmountField from "../shell/AmountField";

const AFF = { vu: "vulnerável", rs: "resistente", im: "imune", ab: "absorve" };

function Request({ action: a, npcs, onApply, onDecline }) {
  const [damage, setDamage] = useState(a.damage ?? "");
  const [type, setType] = useState(a.type || "");
  const [pierce, setPierce] = useState(false);
  const [flip, setFlip] = useState({}); // o mestre pode mudar se acertou
  const [busy, setBusy] = useState(false);
  const rolled = a.total != null;
  const targets = a.targets.map((k) => npcs.find((n) => n.combatId === k && n.id)).filter(Boolean);
  const rows = targets.map((npc) => {
    const defense = npcDefenses(npc)[a.vs];
    const auto = !rolled || beats(a, defense);
    const hit = flip[npc.combatId] ?? auto;
    const dealt = hit && rolled ? damageAfterAffinity(npc, damage, { type, ignoreResistance: pierce }) : 0;
    // Condições e PM que o poder ou feitiço tira: só em quem foi atingido e não é imune.
    const free = (c) => npc.immunities?.[c] || (FREE_STATUS[npc.species] || []).includes(c);
    const conds = hit ? (a.conds || []).filter((c) => !free(c)) : [];
    const immune = hit ? (a.conds || []).filter(free) : [];
    return { npc, defense, hit, dealt, conds, immune, mploss: hit ? a.mploss || 0 : 0, aff: npc.affinities?.[type] };
  });
  const run = async (fn) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  const apply = () => onApply(a, rows, type);
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border bg-background/70 p-3">
      <p className="m-0 break-words text-sm leading-snug">
        <b>{a.name}</b>{rolled ? ": " : " quer: "}{a.title}
        {rolled && <span className="text-muted-foreground"> · {a.kind === "spell" ? "magia" : "precisão"} <b className="tabular-nums text-foreground">{a.total}</b></span>}
        {a.crit && <b className="ml-1.5 text-emerald-700 dark:text-emerald-300">Crítico</b>}
        {a.fumble && <b className="ml-1.5 text-rose-700 dark:text-rose-300">Falha crítica</b>}
      </p>
      {rolled && (
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="flex items-center gap-1.5">Dano <AmountField value={damage} onChange={setDamage} label="Dano" className="h-8 w-24 max-sm:w-36" inputClassName="text-sm" /></span>
          <select aria-label="Tipo de dano" value={type} onChange={(e) => setType(e.target.value)} className={cn(selectCls, "h-8 text-xs")}>
            <option value="">Sem tipo</option>
            {DAMAGE_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
          </select>
          {rows.some((r) => r.aff === "rs") && (
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={pierce} onChange={(e) => setPierce(e.target.checked)} className="size-4 accent-[var(--primary)]" /> Ignora Resistência</label>
          )}
        </div>
      )}
      {rows.map((r) => (
        <div key={r.npc.combatId} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="min-w-0 flex-1 break-words">{npcLabel(r.npc)}</span>
          {rolled && (
            <>
              <button type="button" aria-pressed={r.hit} onClick={() => setFlip((f) => ({ ...f, [r.npc.combatId]: !r.hit }))} title="Toque para trocar" className={cn("rounded-md px-2 py-1 text-xs font-semibold", r.hit ? "bg-emerald-500/15 text-emerald-800 dark:text-emerald-300" : "bg-muted text-muted-foreground")}>
                {r.hit ? "Acertou" : "Errou"} <span className="font-normal">({a.vs === "mdef" ? "DEF M" : "DEF"} {r.defense})</span>
              </button>
              {r.hit && <span className="text-xs tabular-nums">{r.dealt < 0 ? `+${-r.dealt}` : `−${r.dealt}`} PV{AFF[r.aff] ? <span className="text-muted-foreground"> · {AFF[r.aff]}</span> : ""}</span>}
            </>
          )}
          {(r.conds.length > 0 || r.immune.length > 0 || r.mploss > 0) && (
            <span className="basis-full text-xs">
              {[...r.conds.map((c) => `Fica ${statusName(c).toLowerCase()}`), r.mploss && `perde ${r.mploss} PM`].filter(Boolean).join(" e ")}
              {r.immune.length > 0 && <span className="text-muted-foreground"> Imune a {r.immune.map((c) => statusName(c).toLowerCase()).join(", ")}</span>}
            </span>
          )}
        </div>
      ))}
      {rolled && !rows.length && <p className="m-0 text-xs text-muted-foreground">O alvo não está mais no encontro.</p>}
      <div className="flex justify-end gap-2">
        <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(() => onDecline(a))}><X /> Recusar</Button>
        <Button size="sm" disabled={busy} onClick={() => run(apply)}><Check /> {rolled || a.conds || a.mploss ? "Aplicar" : "Feito"}</Button>
      </div>
    </li>
  );
}

function Head({ action: a, children }) {
  return (
    <p className="m-0 break-words text-sm leading-snug">
      <b>{a.name}</b> {children} <span className="text-muted-foreground">· resultado</span> <b className="tabular-nums">{a.total}</b>
      {a.crit && <b className="ml-1.5 text-emerald-700 dark:text-emerald-300">Crítico</b>}
      {a.fumble && <b className="ml-1.5 text-rose-700 dark:text-rose-300">Falha crítica</b>}
    </p>
  );
}

function Buttons({ onYes, onNo, yes = "Aplicar", off, yesClass }) {
  const [busy, setBusy] = useState(false);
  const run = async (fn) => {
    setBusy(true);
    await fn();
    setBusy(false);
  };
  return (
    <div className="flex justify-end gap-2">
      <Button size="sm" variant="ghost" disabled={busy} onClick={() => run(onNo)}><X /> Recusar</Button>
      <Button size="sm" className={yesClass} disabled={busy || off} onClick={() => run(onYes)}><Check /> {yes}</Button>
    </div>
  );
}

/** Estudo: o resultado sugere quanto revelar e o mestre pode mudar. */
function Study({ action: a, npcs, dls, onStudy, onDecline }) {
  const npc = npcs.find((n) => n.combatId === a.targets[0] && n.id);
  const [level, setLevel] = useState(a.fumble ? 0 : studyLevel(a.total, dls));
  const known = npc?.combatStats.known || 0;
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border bg-background/70 p-3">
      <Head action={a}>estuda {npc ? npcLabel(npc) : "um alvo que saiu"}</Head>
      <Segmented value={level} onChange={setLevel} options={[[0, "Nada"], ...dls.map((d, i) => [i + 1, `${d}+`])]} />
      <p className="m-0 text-xs text-muted-foreground">{STUDY_GIVES[level]}.{known ? ` A mesa já sabe o nível ${dls[known - 1]}+.` : ""}</p>
      <Buttons yes="Revelar à mesa" off={!npc} onYes={() => onStudy(a, npc, level)} onNo={() => onDecline(a)} />
    </li>
  );
}

/** Objetivo: a dificuldade decide quantas seções, com o ajuste final do mestre. */
function Objective({ action: a, clocks, onObjective, onDecline }) {
  const at = clocks[a.clock?.i]?.name === a.clock?.name ? a.clock?.i : clocks.findIndex((c) => c.name === a.clock?.name);
  const clock = clocks[at];
  const [dl, setDl] = useState(10);
  const [extra, setExtra] = useState(false);
  const [own, setOwn] = useState(null);
  const n = own ?? clockSections(a, dl) + (extra ? 2 : 0);
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border bg-background/70 p-3">
      <Head action={a}>quer {a.erase ? "apagar" : "preencher"} {clock ? `${clock.name} (${(clock.state || []).filter(Boolean).length}/${clock.sections})` : "um relógio que saiu"}</Head>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
        <span className="flex items-center gap-1.5">ND <Segmented value={dl} onChange={(v) => { setDl(v); setOwn(null); }} options={[7, 10, 13, 16].map((x) => [x, String(x)])} /></span>
        <span className="flex items-center gap-1.5">Seções <Stepper className="w-28" label="seções" value={n} min={0} max={12} onChange={setOwn} /></span>
        {a.crit && <label className="flex items-center gap-1.5"><input type="checkbox" checked={extra} onChange={(e) => { setExtra(e.target.checked); setOwn(null); }} className="size-4 accent-[var(--primary)]" /> Oportunidade: mais 2 seções</label>}
      </div>
      <Buttons yes={n ? "Aplicar" : "Falhou"} off={!clock} onYes={() => onObjective(a, at, n)} onNo={() => onDecline(a)} />
    </li>
  );
}

/** Um jogador pede para entrar no combate com um personagem da mesa: o mestre escolhe o grupo. */
function Join({ action: a, groups = [], onJoin, onDecline }) {
  const [g, setG] = useState(groups[0]?.[0] || "pc");
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border bg-background/70 p-3">
      <Head action={a}>quer entrar no combate</Head>
      {groups.length > 1 && (
        <span className="flex flex-wrap items-center gap-1.5 text-xs">Entra em <Segmented value={g} onChange={setG} options={groups} /></span>
      )}
      <Buttons yes="Colocar no combate" onYes={() => onJoin(a, g)} onNo={() => onDecline(a)} />
    </li>
  );
}

/** Pedido feito para "rolar no Discord": espera o DRolling mandar o resultado. */
function WaitingDiscord({ action: a, onDecline }) {
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border border-dashed border-indigo-500/50 bg-background/70 p-3">
      <p className="m-0 break-words text-sm leading-snug"><b>{a.name}</b> vai rolar <b>{a.title}</b> no Discord</p>
      <p className="m-0 flex items-center gap-1.5 text-xs text-muted-foreground"><Loader2 className="size-3.5 animate-spin" aria-hidden="true" /> Esperando a rolagem{a.roll ? <> (<code>{a.roll}</code>)</> : null}</p>
      <div className="flex justify-end"><Button size="sm" variant="ghost" onClick={() => onDecline(a)}>Cancelar o pedido</Button></div>
    </li>
  );
}

/** Um jogador pede para gastar um Ponto de Fabula: confirmar tira o ponto da ficha dele. */
function Fabula({ action: a, onFabula, onDecline }) {
  return (
    <li className="flex list-none flex-col gap-2 rounded-xl border border-amber-500/40 bg-background/70 p-3">
      <p className="m-0 break-words text-sm leading-snug"><b>{a.name}</b> quer usar um Ponto de Fabula{a.title && a.title !== "Usar um Ponto de Fabula" ? <>: <span className="text-muted-foreground">{a.title}</span></> : null}</p>
      <Buttons yes="Gastar 1 ponto" yesClass="aq-shimmer" onYes={() => onFabula(a)} onNo={() => onDecline(a)} />
    </li>
  );
}

/** Pedidos dos jogadores esperando o mestre, do mais antigo para o mais novo. */
export default function ActionInbox({ actions, npcs, clocks, dls, onApply, onStudy, onObjective, onDecline, onJoin, onFabula, groups }) {
  if (!actions.length) return null;
  return (
    <section aria-label="Pedidos dos jogadores" className="@container rounded-2xl border border-emerald-500/50 bg-emerald-500/5 p-3">
      <h2 className="m-0 mb-2 flex items-center gap-2 text-sm font-semibold"><Inbox className="size-4 text-emerald-700 dark:text-emerald-400" /> Pedidos dos jogadores <span className="rounded-md bg-emerald-600 px-1.5 text-[0.6875rem] tabular-nums text-white">{actions.length}</span></h2>
      <ul className="m-0 grid grid-cols-1 items-start gap-2 p-0 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {actions.map((a) => {
          const key = `${a.id}:${a.at}`;
          if (a.kind === "study") return <Study key={key} action={a} npcs={npcs} dls={dls} onStudy={onStudy} onDecline={onDecline} />;
          if (a.kind === "objective") return <Objective key={key} action={a} clocks={clocks} onObjective={onObjective} onDecline={onDecline} />;
          if (a.kind === "join") return <Join key={key} action={a} groups={groups} onJoin={onJoin} onDecline={onDecline} />;
          if (a.kind === "fabula") return <Fabula key={key} action={a} onFabula={onFabula} onDecline={onDecline} />;
          if (a.discord === true) return <WaitingDiscord key={key} action={a} onDecline={onDecline} />;
          return <Request key={key} action={a} npcs={npcs} onApply={onApply} onDecline={onDecline} />;
        })}
      </ul>
    </section>
  );
}
