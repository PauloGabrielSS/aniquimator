import { spellMp } from "@/libs/spellCost";
import React, { useEffect, useMemo, useState } from "react";
import { spellOwners } from "../../libs/spellCategories";
import { ChevronDown, Dices, Eye, Hand, MessageSquarePlus, Send, SkipForward, Target, Wand2, X, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { answerAction, sendAction } from "@local-db/battles";
import { useAutoSave } from "../../hooks/useAutoSave";
import { attrShort, getEquipment } from "../../libs/playerEquipment";
import { useTranslate } from "../../translation/translate";
import { useAttackRoll } from "../player/playerSheet/EquipmentPanel";
import DiscordRolls from "../player/playerSheet/DiscordRolls";
import { CastPanel } from "../player/playerSheet/PlayerSpells";
import { TypeIcon } from "../player/stats/types";
import { useTableRules } from "../../libs/tableRules";
import { SKIP_TITLE } from "../../libs/liveBattle";
import CheckForm from "./CheckForm";
import CompanionPanel from "./CompanionPanel";
import { ActionStatus, TargetPicker } from "./SendToBattle";
import { guard } from "@/components/shell/ConfirmHost";

function OtherAction({ player, battle, groupId, battleRef, onClose }) {
  const [text, setText] = useState("");
  const [targets, setTargets] = useState([]);
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await sendAction(battleRef || groupId, { charId: player.id, name: player.name, kind: "note", title: text.trim(), targets });
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };
  return (
    <form onSubmit={send} className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3">
      <Input autoFocus value={text} maxLength={120} onChange={(e) => setText(e.target.value)} placeholder="Ex.: guardo e protejo a Lia" aria-label="O que você faz" />
      {battle.npcs.length > 0 && <TargetPicker npcs={battle.npcs} value={targets} onChange={setTargets} />}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" size="sm" disabled={busy || !text.trim()}><Send /> Enviar ao mestre</Button>
      </div>
    </form>
  );
}

/** As ações de um personagem seu dentro do combate: atacar, lançar, encerrar o turno. */
export default function MyActions({ member, battle, groupId, battleRef, leaderName }) {
  const { t } = useTranslate();
  const ref = useMemo(() => doc(firestore, "player-personal", member.id), [member.id]);
  const [saved] = useDocumentData(ref, { idField: "id" });
  const [player, setPlayer] = useState(null);
  useAutoSave(ref, saved, player, setPlayer, true);
  const myTurn = battle.turn?.pc === member.id;
  const [open, setOpen] = useState(true);
  const [casting, setCasting] = useState(null);
  const [other, setOther] = useState(null); // "note" | "study" | "objective"
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (myTurn) setOpen(true);
  }, [myTurn]);
  const rules = useTableRules([groupId]);
  const eq = useMemo(() => (player ? getEquipment(player) : { weapons: [], mods: {} }), [player]);
  const attack = useAttackRoll(player || {}, setPlayer, true, eq);
  if (!player) return null;
  const spells = spellOwners(player).flatMap((c, i) => (c.spells || []).map((s, j) => ({ ...s, _key: `${i}-${j}` }))).filter((s) => s.spellType === "default" && s.showInPlayerSheet !== false);
  const actions = (battle.actions || []).filter((a) => a.charId === member.id && !["turn", "claim"].includes(a.kind)).slice(-4).reverse();
  // Regra opcional: quem está fora da luta ainda ajuda, uma vez por rodada.
  const rally = `rally-${battle.openedAt}-${member.id}-${battle.round}`;
  const rallied = (battle.actions || []).some((a) => a.ref === rally && a.status !== "cancelled");
  const tell = async (kind, title, own) => {
    setBusy(true);
    try {
      await sendAction(battleRef || groupId, { ref: kind === "turn" ? `turn-${battle.openedAt}-${member.id}-${battle.round}` : own, charId: member.id, name: player.name, kind, title });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  // Quando é a vez do lado dos jogadores e ninguém está agindo, quem quiser se oferece.
  const canClaim = battle.side === "pc" && !battle.turn && !member.acted;
  const claimed = (battle.actions || []).some((a) => a.kind === "claim" && a.charId === member.id && a.status === "pending");
  const leader = battle.init?.leader === member.id;
  const rolled = battle.init && (battle.init.rolls.some((r) => r.id === member.id) || (battle.actions || []).some((a) => a.kind === "init" && a.charId === member.id && a.status === "pending"));
  const row = "flex min-h-11 items-center gap-2.5 rounded-xl border bg-background/60 px-3 py-1.5";
  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card", myTurn && "border-emerald-500/60 ring-2 ring-emerald-500/30")}>
      <div className="flex flex-wrap items-center justify-end gap-2 px-3 py-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 min-w-0 flex-1 basis-40 items-center gap-2 text-left">
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <span className="min-w-0 break-words text-sm font-semibold">Ações de {player.name}</span>
        </button>
        {canClaim ? (
          <Button size="sm" disabled={busy || claimed} onClick={() => tell("claim", "Vai agir")}><Hand /> {claimed ? "Pedindo a vez…" : "Agir agora"}</Button>
        ) : (
          !member.acted && !battle.init && <>
          {myTurn && <Button size="sm" variant="ghost" disabled={busy} title="Não agir neste turno" data-shortcut="p" aria-keyshortcuts="P" onClick={() => guard({ title: "Pular o seu turno?", text: "Você não age neste turno e a vez passa adiante.", ok: "Pular" }, () => tell("turn", SKIP_TITLE))}><SkipForward /> Pular turno</Button>}
          <Button size="sm" variant={myTurn ? "default" : "outline"} disabled={busy} data-shortcut="e" aria-keyshortcuts="E" onClick={() => guard({ title: "Encerrar o seu turno?", ok: "Encerrar" }, () => tell("turn", "Fim do turno"))}><Hand /> Encerrar turno</Button>
          </>
        )}
      </div>
      {battle.init && (
        <div className="flex flex-col gap-2 border-t bg-amber-500/5 p-3">
          <p className="m-0 flex items-center gap-1.5 text-sm font-semibold"><Zap className="size-4 text-amber-500" /> {leader ? "Você lidera a Iniciativa" : `Ajude ${leaderName || "o líder"} na Iniciativa`}</p>
          {rolled ? (
            <p className="m-0 text-xs text-muted-foreground">Seu resultado já foi para o mestre.</p>
          ) : (
            <>
              <p className="m-0 text-xs text-muted-foreground">{leader ? "Os apoios que passarem somam ao seu resultado." : "Com 10 ou mais, você dá +1 ao líder. O seu Laço com ele também pode contar."}</p>
              <CheckForm key={battle.init.id} kind="init" player={player} setPlayer={setPlayer} battle={battle} groupId={groupId} battleRef={battleRef} leader={leader} leaderName={leaderName} />
            </>
          )}
        </div>
      )}
      {rules.on("outsiders") && (player.stats?.hp?.current ?? 1) <= 0 && (
        <div className="flex flex-wrap items-center gap-2 border-t bg-sky-500/5 p-3 text-xs">
          <span className="min-w-40 flex-1"><b className="block text-sm">Lutando em espírito</b>Uma vez por rodada, mande rolar de novo um dado do teste de qualquer um e conte como {player.name} ajuda.</span>
          <Button size="sm" variant="outline" disabled={busy || rallied} onClick={() => tell("note", "Manda rolar de novo um dado do último teste", rally)}><Dices /> {rallied ? "Usado nesta rodada" : "Rolar de novo um dado"}</Button>
        </div>
      )}
      {open && (
        <div className="flex flex-col gap-3 border-t p-3">
          <DiscordRolls player={player} setPlayer={setPlayer} className="self-start" />
          {eq.weapons.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="m-0 text-xs font-medium text-muted-foreground">Ataques</p>
              {eq.weapons.map((w) => (
                <div key={w.key} className={row}>
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold">{t(w.name)}</span>
                    <span className="flex items-center gap-1 text-xs text-muted-foreground">{attrShort(w.att1)} + {attrShort(w.att2)} · <TypeIcon type={w.type} /></span>
                  </span>
                  <Button size="sm" variant="outline" aria-label={`Atacar com ${t(w.name)}`} onClick={() => attack.doRoll(w)}><Dices /> Atacar</Button>
                </div>
              ))}
            </div>
          )}
          {spells.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <p className="m-0 text-xs font-medium text-muted-foreground">Feitiços</p>
              {spells.map((s) => (
                <div key={s._key} className="relative isolate rounded-xl">
                  <div className={row}>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold">{t(s.name)}</span>
                      <span className="block text-xs text-muted-foreground">{spellMp(s, player).mp} PM{s.targetDesc ? ` · ${t(s.targetDesc)}` : ""}</span>
                    </span>
                    <Button size="sm" variant={casting === s._key ? "secondary" : "outline"} aria-label={`Lançar ${t(s.name)}`} onClick={() => setCasting(casting === s._key ? null : s._key)}>
                      {casting === s._key ? <X /> : <Wand2 />} {casting === s._key ? "Fechar" : "Lançar"}
                    </Button>
                  </div>
                  {casting === s._key && <CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp useIp />}
                </div>
              ))}
            </div>
          )}
          <CompanionPanel player={player} setPlayer={setPlayer} className="bg-background/60" />
          {other === "note" ? (
            <OtherAction player={player} battle={battle} groupId={groupId} battleRef={battleRef} onClose={() => setOther(null)} />
          ) : other ? (
            <CheckForm key={other} kind={other} player={player} setPlayer={setPlayer} battle={battle} groupId={groupId} battleRef={battleRef} onDone={() => setOther(null)} />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {battle.npcs.length > 0 && <Button variant="outline" size="sm" onClick={() => setOther("study")}><Eye /> Estudar</Button>}
              {battle.clocks.length > 0 && <Button variant="outline" size="sm" onClick={() => setOther("objective")}><Target /> Objetivo</Button>}
              <Button variant="outline" size="sm" onClick={() => setOther("note")}><MessageSquarePlus /> Outra ação</Button>
            </div>
          )}
          {actions.length > 0 && (
            <ul className="m-0 flex flex-col gap-1 p-0" aria-live="polite">
              {actions.map((a) => (
                <li key={a.id} className="flex list-none flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <b className="break-words">{a.title}</b>
                  <ActionStatus action={a} npcs={battle.npcs} />
                  {a.status === "pending" && <button type="button" className="text-muted-foreground underline-offset-2 hover:underline" onClick={() => answerAction(battleRef || groupId, a.id, "cancelled").catch((e) => toast.error(e.message))}>Cancelar</button>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {attack.dialog}
    </section>
  );
}
