import React, { useEffect, useMemo, useState } from "react";
import { ChevronDown, Dices, Hand, MessageSquarePlus, Send, Wand2, X } from "lucide-react";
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
import { CastPanel } from "../player/playerSheet/PlayerSpells";
import { TypeIcon } from "../player/stats/types";
import { ActionStatus, TargetPicker } from "./SendToBattle";

function OtherAction({ player, battle, groupId, onClose }) {
  const [text, setText] = useState("");
  const [targets, setTargets] = useState([]);
  const [busy, setBusy] = useState(false);
  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await sendAction(groupId, { charId: player.id, name: player.name, kind: "note", title: text.trim(), targets });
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
export default function MyActions({ member, battle, groupId }) {
  const { t } = useTranslate();
  const ref = useMemo(() => doc(firestore, "player-personal", member.id), [member.id]);
  const [saved] = useDocumentData(ref, { idField: "id" });
  const [player, setPlayer] = useState(null);
  useAutoSave(ref, saved, player, setPlayer, true);
  const myTurn = battle.turn?.pc === member.id;
  const [open, setOpen] = useState(true);
  const [casting, setCasting] = useState(null);
  const [other, setOther] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (myTurn) setOpen(true);
  }, [myTurn]);
  const eq = useMemo(() => (player ? getEquipment(player) : { weapons: [], mods: {} }), [player]);
  const attack = useAttackRoll(player || {}, setPlayer, true, eq);
  if (!player) return null;
  const spells = (player.classes || []).flatMap((c, i) => (c.spells || []).map((s, j) => ({ ...s, _key: `${i}-${j}` }))).filter((s) => s.spellType === "default" && s.showInPlayerSheet !== false);
  const actions = (battle.actions || []).filter((a) => a.charId === member.id && a.kind !== "turn").slice(-4).reverse();
  const endTurn = async () => {
    setBusy(true);
    try {
      await sendAction(groupId, { ref: `turn-${member.id}-${battle.round}`, charId: member.id, name: player.name, kind: "turn", title: "Fim do turno" });
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const row = "flex min-h-11 items-center gap-2.5 rounded-xl border bg-background/60 px-3 py-1.5";
  return (
    <section className={cn("overflow-hidden rounded-2xl border bg-card", myTurn && "border-emerald-500/60 ring-2 ring-emerald-500/30")}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 min-w-0 flex-1 items-center gap-2 text-left">
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <span className="min-w-0 break-words text-sm font-semibold">Ações de {player.name}</span>
        </button>
        {!member.acted && (
          <Button size="sm" variant={myTurn ? "default" : "outline"} disabled={busy} onClick={endTurn}><Hand /> Encerrar turno</Button>
        )}
      </div>
      {open && (
        <div className="flex flex-col gap-3 border-t p-3">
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
                <div key={s._key}>
                  <div className={row}>
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold">{t(s.name)}</span>
                      <span className="block text-xs text-muted-foreground">{s.mp || 0} PM{s.targetDesc ? ` · ${t(s.targetDesc)}` : ""}</span>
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
          {other ? <OtherAction player={player} battle={battle} groupId={groupId} onClose={() => setOther(false)} /> : (
            <Button variant="outline" size="sm" className="self-start" onClick={() => setOther(true)}><MessageSquarePlus /> Outra ação</Button>
          )}
          {actions.length > 0 && (
            <ul className="m-0 flex flex-col gap-1 p-0" aria-live="polite">
              {actions.map((a) => (
                <li key={a.id} className="flex list-none flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <b className="break-words">{a.title}</b>
                  <ActionStatus action={a} npcs={battle.npcs} />
                  {a.status === "pending" && <button type="button" className="text-muted-foreground underline-offset-2 hover:underline" onClick={() => answerAction(groupId, a.id, "cancelled").catch((e) => toast.error(e.message))}>Cancelar</button>}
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
