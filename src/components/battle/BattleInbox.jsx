import React, { useEffect, useRef, useState } from "react";
import { sparks } from "@/lib/buttonFx";
import { useLocation, useNavigate } from "react-router-dom";
import { osNotify } from "@/lib/desktopNotify";
import { playSfx } from "@/lib/sfx";
import { ShieldHalf, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useFloor } from "@/lib/floor";
import { useIslands } from "@/lib/islands";
import { firestore } from "@/firebase";
import { doc, updateDoc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { answerHit, battlePath, liveKey, useBattle, useOpenBattles } from "@local-db/battles";
import { damageAfterAffinity, statusName } from "../../libs/combat";
import { effectiveAffinities, effectiveImmunities, passives } from "../../libs/passives";
import useReceivedEffects from "../../hooks/useReceivedEffects";
import { lastStand, tellHit } from "../../libs/triggers";
import { removeGroupEffect } from "@local-db/groups";
import { damageType } from "../../libs/damageTypes";
import { AFFINITY } from "../../libs/affinity";
import { TypeIcon } from "../player/stats/types";
import AmountField from "../shell/AmountField";

const POOL = { damage: "hp", heal: "hp", mploss: "mp", mpgain: "mp" };
const UNIT = { hp: "PV", mp: "PM" };

/** Um golpe, cura ou condição que o mestre mandou: o dono aceita e a ficha muda. */
export function Hit({ hit, groupId, queue }) {
  const [pc] = useDocumentData(doc(firestore, "player-personal", hit.charId), { idField: "id" });
  return pc ? <HitCard hit={hit} groupId={groupId} queue={queue} pc={pc} /> : null;
}

function HitCard({ hit, groupId, queue, pc }) {
  const ref = doc(firestore, "player-personal", hit.charId);
  const box = useRef(null);
  useFloor("card", box);
  const [amount, setAmount] = useState(String(hit.amount));
  const [guard, setGuard] = useState(false);
  const [busy, setBusy] = useState(false);
  const received = useReceivedEffects(hit.charId);
  const pool = POOL[hit.mode];
  const st = pc.stats?.[pool] || { current: 0, max: 0 };
  const n = Number(amount) || 0;
  const auto = passives(pc, received);
  const affs = effectiveAffinities(pc, received, auto);
  const imms = effectiveImmunities(pc, auto);
  // Redução de dano (Maestria Defensiva) vale antes das afinidades.
  const cut = hit.mode === "damage" && n > 0 ? auto.reduce : null;
  const delta = hit.mode === "damage" ? -damageAfterAffinity({ affinities: affs }, Math.max(0, n - (cut?.value || 0)), { type: hit.type, guard }) : hit.mode === "mploss" ? -n : n;
  const raw = Math.max(0, Math.min(st.max, st.current + delta));
  // Piedade e Imbatível: quem ia a 0 PV fica com 1.
  const save = pool === "hp" && raw === 0 && st.current > 0 && hit.amount > 0 ? lastStand(pc, received) : null;
  const after = save ? 1 : raw;
  const conds = hit.conds.filter((c) => !imms[c]);
  const immune = hit.conds.filter((c) => imms[c]);
  const aff = hit.mode === "damage" && affs[hit.type];
  const answer = async (status, el) => {
    setBusy(true);
    if (status === "accepted" && el && (hit.mode === "heal" || after > st.current)) sparks(el);
    const diff = after - st.current;
    const taken = [hit.amount ? `${diff > 0 ? "+" : diff < 0 ? "−" : ""}${Math.abs(diff)} ${UNIT[pool]}` : "", ...conds.map(statusName)].filter(Boolean).join(", ");
    try {
      // Primeiro o servidor: se já foi respondido em outro aparelho, a ficha não muda de novo.
      await answerHit(groupId, hit.id, status, status === "accepted" ? taken : "");
      if (status === "accepted") {
        const kept = save?.apply(pc);
        if (save?.received) removeGroupEffect(save.received.groupId, save.received.id).catch(() => {});
        await updateDoc(ref, { ...(kept?.uses !== pc.uses && kept?.uses && { uses: kept.uses }), ...(kept?.selfEffects !== pc.selfEffects && kept?.selfEffects && { selfEffects: kept.selfEffects }), ...(hit.amount && { [`stats.${pool}.current`]: after }), ...Object.fromEntries(conds.map((c) => [`statuses.${c}`, true])) });
        if (hit.mode === "damage" && hit.type && hit.amount) tellHit(hit.charId, hit.type);
        if (save) toast.success(`${save.name}: ${pc.name} fica com 1 PV`);
      }
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };
  const label = { damage: "de dano", heal: "PV de cura", mploss: "PM a menos", mpgain: "PM a mais" }[hit.mode];
  return (
    <div ref={box} role="alertdialog" aria-label={`O mestre mandou algo para ${pc.name}`} data-slot="battle-hit" className={cn("tw aq-above-island fixed left-1/2 z-[1210] flex w-[min(94vw,420px)] -translate-x-1/2 flex-col gap-2.5 rounded-2xl border bg-popover p-3.5 text-sm text-popover-foreground shadow-[0_16px_48px_-12px_rgb(0_0_0/0.45)]", delta < 0 || conds.length ? "border-rose-500/50" : "border-emerald-500/50")}>
      <div className="flex items-center gap-2.5">
        <span className="size-10 shrink-0 rounded-xl bg-muted bg-cover bg-center" style={pc.info?.imgurl ? { backgroundImage: `url("${pc.info.imgurl}")` } : undefined} />
        <div className="min-w-0 flex-1">
          <p className="m-0 break-words font-semibold leading-tight">{pc.name}</p>
          <p className="m-0 break-words text-xs text-muted-foreground">{hit.from || "Do mestre"}{queue > 1 ? ` · mais ${queue - 1} na fila` : ""}</p>
        </div>
      </div>
      {hit.amount > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <AmountField value={amount} onChange={setAmount} className="h-10 w-24 max-sm:w-36" inputClassName="text-lg" />
          <span className="inline-flex items-center gap-1">{label}{hit.type && <><TypeIcon type={hit.type} /> {damageType(hit.type)?.label}</>}</span>
          {cut && <span className="rounded-md bg-sky-500/10 px-1.5 py-0.5 text-xs font-semibold text-sky-700 dark:text-sky-300">{cut.name} −{cut.value}</span>}
          {save && <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300">{save.name}</span>}
          {AFFINITY[aff] && <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold", AFFINITY[aff].tone)}>{AFFINITY[aff].name}</span>}
          <span className="ml-auto font-bold tabular-nums">{st.current} → <span className={cn(after < st.current ? "text-rose-700 dark:text-rose-400" : after > st.current && "text-emerald-700 dark:text-emerald-400")}>{after}</span> <span className="text-xs font-normal text-muted-foreground">{UNIT[pool]}</span></span>
        </div>
      )}
      {(conds.length > 0 || immune.length > 0) && (
        <p className="m-0">
          {conds.length > 0 && <>Você fica <b>{conds.map((c) => statusName(c).toLowerCase()).join(", ")}</b>. </>}
          {immune.length > 0 && <span className="text-muted-foreground">Imune a {immune.map((c) => statusName(c).toLowerCase()).join(", ")}.</span>}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {hit.mode === "damage" && hit.amount > 0 && (
          <button type="button" aria-pressed={guard} onClick={() => setGuard(!guard)} className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium", guard ? "border-primary bg-primary/12" : "text-muted-foreground hover:bg-muted")}>
            <ShieldHalf className="size-3.5" /> Estou guardando
          </button>
        )}
        <div className="ml-auto flex gap-2">
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => answer("declined")}>Recusar</Button>
          <Button size="sm" data-ripple disabled={busy} onClick={(e) => answer("accepted", e.currentTarget)}>Aceitar</Button>
        </div>
      </div>
    </div>
  );
}

/** Aviso de "sua vez" fora do combate e da ficha. */
function TurnNotice({ onSeen, onOpen }) {
  const box = useRef(null);
  useFloor("card", box);
  return (
    <div ref={box} role="status" data-slot="battle-turn" className="tw aq-above-island fixed left-1/2 z-[1205] flex w-[min(94vw,400px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-emerald-500/50 bg-popover p-3 text-sm text-popover-foreground shadow-[0_12px_40px_-12px_rgb(0_0_0/0.35)]">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Swords className="size-4" /></span>
      <p className="m-0 min-w-0 flex-1 font-semibold">É a sua vez no combate!</p>
      <Button size="sm" variant="ghost" onClick={onSeen}>Já vi</Button>
      <Button size="sm" onClick={onOpen}>Abrir</Button>
    </div>
  );
}

function Watcher({ groupId }) {
  const { battle } = useBattle(groupId);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { fight } = useIslands();
  const mine = battle?.party.filter((m) => m.mine).map((m) => m.id) || [];
  const hits = (battle?.hits || []).filter((h) => h.status === "pending" && mine.includes(h.charId));
  // Avisa uma vez quando chega a vez de um personagem seu.
  const myTurn = mine.includes(battle?.turn?.pc) ? `${battle.round}:${battle.turn.pc}` : "";
  const [notice, setNotice] = useState("");
  const told = useRef("");
  useEffect(() => {
    if (!myTurn) {
      setNotice("");
      told.current = "";
      return;
    }
    if (told.current === myTurn) return;
    told.current = myTurn;
    setNotice(myTurn);
    // Aviso, som e vibração no mesmo instante.
    playSfx("notice");
    navigator.vibrate?.(200);
    osNotify({ key: `turn:${groupId}`, title: "É a sua vez no combate!", body: battle?.title || "", flash: true, open: () => (setNotice(""), navigate(battlePath(groupId))) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myTurn]);
  // Golpe, cura ou condição do mestre esperando você aceitar.
  const hitsTold = useRef(new Set());
  useEffect(() => {
    hits.filter((h) => !hitsTold.current.has(h.id)).forEach((h) => {
      hitsTold.current.add(h.id);
      const what = { damage: `${h.amount} de dano`, heal: `${h.amount} PV de cura`, mploss: `${h.amount} PM a menos`, mpgain: `${h.amount} PM a mais` }[h.mode];
      const conds = (h.conds || []).map(statusName).join(", ");
      osNotify({ key: `hit:${h.id}`, title: `${h.from || "O mestre"} mandou algo para você aceitar`, body: [h.amount ? what : "", conds].filter(Boolean).join(" · "), flash: true, open: () => navigate(battlePath(groupId)) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hits.map((h) => h.id).join()]);
  const here = pathname.startsWith("/battle/") || pathname.startsWith("/combat-sim/");
  if (hits.length) return <Hit key={hits[0].id} hit={hits[0]} groupId={groupId} queue={hits.length} />;
  // Na ficha desse personagem, a ilha de situação já diz que é a vez dele.
  if (notice && !here && fight?.id !== groupId)
    return (
      <TurnNotice onSeen={() => setNotice("")} onOpen={() => (setNotice(""), navigate(battlePath(groupId)))} />
    );
  return null;
}

/** Em qualquer tela: golpes do mestre para aceitar e aviso de "sua vez". */
export default function BattleInbox() {
  const battles = useOpenBattles();
  return battles.filter((b) => !b.own).map((b) => <Watcher key={liveKey(b)} groupId={liveKey(b)} />);
}
