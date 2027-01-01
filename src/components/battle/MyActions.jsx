import { spellMp } from "@/libs/spellCost";
import { spellColor } from "../player/spells/CastFlash";
import { shake } from "@/lib/buttonFx";
import { SentTag, useSentTag } from "@/components/ui/fx-buttons";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { spellOwners } from "../../libs/spellCategories";
import { CalendarClock, ChevronDown, Dices, Eye, Hand, MessageSquarePlus, Send, Shield, SkipForward, Sparkle, Target, Wand2, X, Zap } from "lucide-react";
import { aimedIn } from "@/lib/aim";
import { appPrompt } from "@/components/shell/appDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { answerAction, sendAction } from "@local-db/battles";
import { useAutoSave } from "../../hooks/useAutoSave";
import { attrShort, currentDice, getEquipment } from "../../libs/playerEquipment";
import { useGroups } from "@local-db/groups";
import { useDiscordLinked } from "@local-db/profile";
import { useTranslate } from "../../translation/translate";
import { useAttackRoll } from "../player/playerSheet/EquipmentPanel";
import DiscordRolls from "../player/playerSheet/DiscordRolls";
import { CastPanel } from "../player/playerSheet/PlayerSpells";
import { TypeIcon } from "../player/stats/types";
import { useTableRules } from "../../libs/tableRules";
import { SKIP_TITLE } from "../../libs/liveBattle";
import CheckForm from "./CheckForm";
import CastIsland, { useOnlyOne } from "../player/playerSheet/CastIsland";
import { IslandChips } from "../player/playerSheet/PrepIsland";
import CompanionPanel from "./CompanionPanel";
import { ActionStatus, TargetPicker } from "./SendToBattle";
import { guard } from "@/components/shell/ConfirmHost";
import SheetTriggers from "../player/playerSheet/SheetTriggers";
import useReceivedEffects from "../../hooks/useReceivedEffects";
import { skillLevel } from "../../libs/passives";
import { applyHeal } from "../../libs/healing";
import { addSelfEffect } from "../../libs/selfEffects";
import { withstandHeal } from "../../libs/triggers";
import { ATTR_LABEL, withAttr } from "../../libs/effectBoosts";

// Ação planejada fora da vez: fica guardada nesta aba e é enviada sozinha quando a vez chega.
const planKey = (battle, id) => `aniq.plan.${battle.openedAt}.${id}`;
const readPlan = (battle, id) => {
  try {
    return JSON.parse(localStorage.getItem(planKey(battle, id)) || "null");
  } catch {
    return null;
  }
};
const writePlan = (battle, id, plan) => {
  try {
    if (plan) localStorage.setItem(planKey(battle, id), JSON.stringify(plan));
    else localStorage.removeItem(planKey(battle, id));
  } catch {
    /* sem armazenamento: o plano some ao fechar */
  }
};

/** Nome de um personagem da mesa: o combate só manda os ids. */
function useCharNames() {
  const { groups } = useGroups();
  return useMemo(() => new Map((groups || []).flatMap((g) => g.characters || []).map((c) => [c.id, c.name])), [groups]);
}
export const isDown = (m) => m.state?.v?.hp?.[0] === 0;

/** Guarda: escolhe quem proteger (ou só a si mesmo). */
function GuardForm({ player, setPlayer, battle, groupId, battleRef, onClose }) {
  const names = useCharNames();
  const allies = (battle.party || []).filter((m) => m.id !== player.id && !isDown(m)).map((m) => ({ ...m, name: names.get(m.id) || "Personagem" }));
  const [who, setWho] = useState(null);
  // Resistir: sem cobrir ninguém, recupera PV e sobe Vigor ou Vontade.
  const level = skillLevel(player, "Withstand");
  const back = withstandHeal(player);
  const [attr, setAttr] = useState("");
  const anchor = useRef(null);
  useOnlyOne(true, onClose);
  const [busy, setBusy] = useState(false);
  const send = async () => {
    setBusy(true);
    const name = allies.find((m) => m.id === who)?.name;
    try {
      await sendAction(battleRef || groupId, { charId: player.id, name: player.name, kind: "note", title: name ? `Guarda, protegendo ${name}` : "Guarda", targets: [] });
      if (!who && level && attr) {
        setPlayer((p) => applyHeal(p, { hp: back }).player);
        addSelfEffect(setPlayer, { kind: "skill", title: withAttr("Resistir", attr), text: `${ATTR_LABEL[attr]} um passo maior.`, duration: "Até o fim do seu próximo turno" });
      }
      onClose();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/30 p-3">
      <p className="m-0 text-xs font-medium text-muted-foreground">Proteger quem?</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Quem proteger">
        <button type="button" aria-pressed={who === null} onClick={() => setWho(null)} className={cn("min-h-8 rounded-lg border px-2.5 text-xs font-medium", who === null ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>Só eu</button>
        {allies.map((m) => (
          <button key={m.id} type="button" aria-pressed={who === m.id} onClick={() => setWho(m.id)} className={cn("min-h-8 max-w-[12rem] truncate rounded-lg border px-2.5 text-xs font-medium", who === m.id ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>{m.name}</button>
        ))}
      </div>
      <span ref={anchor} hidden />
      <CastIsland
        open
        anchor={anchor}
        player={player}
        color="#64748b"
        title={who ? `Guarda, protegendo ${allies.find((m) => m.id === who)?.name}` : "Guarda"}
        count={who ? "" : "Só você"}
        onCancel={onClose}
        top={(allies.length > 0 || level > 0) && <div className="flex flex-col gap-2 px-4 pt-3">{!who && level > 0 && <IslandChips label="Resistir" value={attr} onChange={(v) => setAttr(attr === v ? "" : v)} items={["VIG", "VON"].map((v) => ({ v, label: `Resistir: +${back} PV e ${ATTR_LABEL[v]} maior` }))} />}{allies.length > 0 && <IslandChips label="Proteger quem" value={who ?? ""} onChange={(v) => setWho(v || null)} items={[{ v: "", label: "Só eu" }, ...allies.map((m) => ({ v: m.id, label: m.name }))]} />}</div>}
      >
        <Button className="rounded-full" disabled={busy} onClick={send}><Shield className="size-4" /> Ficar em guarda</Button>
      </CastIsland>
    </div>
  );
}

function OtherAction({ player, battle, groupId, battleRef, onClose, myTurn }) {
  const [text, setText] = useState("");
  const [targets, setTargets] = useState(() => aimedIn(battle.npcs));
  const plan = () => {
    writePlan(battle, player.id, { title: text.trim(), targets, round: battle.round });
    toast("Planejado: vai ao mestre quando for a sua vez.", "success");
    onClose();
  };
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
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={onClose}>Cancelar</Button>
        {!myTurn && <Button type="button" size="sm" variant="outline" disabled={busy || !text.trim()} onClick={plan} title="Guarda a ação e manda sozinha quando chegar a sua vez"><CalendarClock /> Na minha vez</Button>}
        <Button type="submit" size="sm" disabled={busy || !text.trim()}><Send /> Enviar ao mestre</Button>
      </div>
    </form>
  );
}

/** Chegou a vez: manda a ação planejada. Pode estar em mais de uma tela aberta, porque o plano é apagado antes do envio. */
export function useSendPlan(battle, id, to, name, onSent) {
  const myTurn = battle.turn?.pc === id;
  useEffect(() => {
    if (!myTurn) return;
    const p = readPlan(battle, id);
    if (!p?.title) return;
    writePlan(battle, id, null);
    onSent?.();
    sendAction(to, { charId: id, name: name || "Personagem", kind: "note", title: p.title, targets: (p.targets || []).filter((k) => battle.npcs.some((n) => n.key === k)) })
      .then(() => toast(`Ação planejada enviada: ${p.title}`, "success"))
      .catch((e) => toast.error(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myTurn]);
}

/** Feitiços comuns que aparecem no combate, com a classe (`_cls`) e uma chave. */
export const combatSpells = (player) => spellOwners(player).flatMap((c, i) => (c.spells || []).map((s, j) => ({ ...s, _cls: c.name, _key: `${i}-${j}` }))).filter((s) => s.spellType === "default" && s.showInPlayerSheet !== false);
/** Chave do fim de turno. O mesmo personagem pode ter mais de um turno na rodada (ou a rodada recomeçar): ela leva quantas vezes ele já agiu. */
export const turnRef = (battle, id) => `turn-${battle.openedAt}-${id}-${battle.roundAt || battle.round}-${(battle.log || []).filter((x) => x.pc === id).length}`;

/** As ações de um personagem seu dentro do combate: atacar, lançar, encerrar o turno. `start` já abre numa ação ("guard", "study"…). */
export default function MyActions({ member, battle, groupId, battleRef, leaderName, start = null }) {
  const { t } = useTranslate();
  const ref = useMemo(() => doc(firestore, "player-personal", member.id), [member.id]);
  const [saved] = useDocumentData(ref, { idField: "id" });
  const [player, setPlayer] = useState(null);
  useAutoSave(ref, saved, player, setPlayer, true);
  const myTurn = battle.turn?.pc === member.id;
  const [open, setOpen] = useState(true);
  const [casting, setCasting] = useState(null);
  const [other, setOther] = useState(start); // "note" | "study" | "objective"
  const [busy, setBusy] = useState(false);
  const [plan, setPlan] = useState(() => readPlan(battle, member.id));
  const [sent, flashSent] = useSentTag();
  const names = useCharNames();
  useSendPlan(battle, member.id, battleRef || groupId, names.get(member.id) || saved?.name, () => setPlan(null));
  useEffect(() => {
    if (myTurn) setOpen(true);
  }, [myTurn]);
  const askFabula = async (e) => {
    const btn = e?.currentTarget;
    if (!(player?.info?.fabulapoints > 0)) {
      shake(btn);
      return toast("Você não tem Pontos de Fabula agora.", "info");
    }
    const why = await appPrompt({ title: "Usar um Ponto de Fabula", text: "Para quê? O mestre confirma e o ponto sai da sua ficha.", ok: "Pedir" }, "", "Ex.: rolar de novo os dois dados");
    if (why == null) return;
    sendAction(battleRef || groupId, { charId: member.id, name: player.name, kind: "fabula", title: (why.trim() || "Usar um Ponto de Fabula").slice(0, 80), targets: [] }).then(flashSent).catch((e) => toast.error(e.message));
  };
  const received = useReceivedEffects(member.id);
  const rules = useTableRules([groupId]);
  const eq = useMemo(() => (player ? getEquipment(player) : { weapons: [], mods: {} }), [player]);
  const attack = useAttackRoll(player || {}, setPlayer, true, eq);
  const discordLinked = useDiscordLinked();
  // Rolar no Discord: o pedido vai ao mestre esperando o resultado que o DRolling manda.
  const discordAttack = async (w) => {
    if (!discordLinked) return toast("Vincule sua conta do Discord ao DRolling em Contas conectadas para rolar por lá.", "info", 7000);
    const dice = currentDice(player);
    const prec = w.prec + (w.melee ? eq.mods.precMelee : eq.mods.precRanged) || 0;
    const base = w.damage + (w.melee ? eq.mods.dmgMelee : eq.mods.dmgRanged) || 0;
    const roll = `1d${dice[w.att1] || 8}+1d${dice[w.att2] || 8}${prec ? (prec > 0 ? `+${prec}` : prec) : ""}`;
    try {
      await sendAction(battleRef || groupId, { charId: member.id, name: player.name, kind: "attack", title: t(w.name) || "Ataque", discord: true, base, roll, type: w.type, vs: "def", targets: aimedIn(battle.npcs) });
      toast(`Role no Discord: ${roll}`, "success", 9000, { action: { label: "Copiar", run: () => navigator.clipboard?.writeText(roll) } });
    } catch (e) {
      toast.error(e.message);
    }
  };
  if (!player) return null;
  const spells = combatSpells(player);
  const actions = (battle.actions || []).filter((a) => a.charId === member.id && !["turn", "claim"].includes(a.kind)).slice(-4).reverse();
  // Regra opcional: quem está fora da luta ainda ajuda, uma vez por rodada.
  const rally = `rally-${battle.openedAt}-${member.id}-${battle.round}`;
  const rallied = (battle.actions || []).some((a) => a.ref === rally && a.status !== "cancelled");
  const tell = async (kind, title, own) => {
    setBusy(true);
    try {
      await sendAction(battleRef || groupId, { ref: kind === "turn" ? turnRef(battle, member.id) : own, charId: member.id, name: player.name, kind, title });
      flashSent();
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
      <SheetTriggers player={player} setPlayer={setPlayer} received={received} />
      <div className="flex flex-wrap items-center justify-end gap-2 px-3 py-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 min-w-0 flex-1 basis-40 items-center gap-2 text-left">
          <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", !open && "-rotate-90")} />
          <span className="min-w-0 break-words text-sm font-semibold">Ações de {player.name}</span>
        </button>
        <SentTag show={sent} />
        {canClaim ? (
          <Button size="sm" disabled={busy || claimed} onClick={() => tell("claim", "Vai agir")}><Hand /> {claimed ? "Pedindo a vez…" : "Agir agora"}</Button>
        ) : (
          !member.acted && !battle.init && <>
          {myTurn && <Button data-ripple size="sm" variant="ghost" disabled={busy} title="Não agir neste turno" data-shortcut="p" aria-keyshortcuts="P" onClick={() => guard({ title: "Pular o seu turno?", text: "Você não age neste turno e a vez passa adiante.", ok: "Pular" }, () => tell("turn", SKIP_TITLE))}><SkipForward /> Pular turno</Button>}
          <Button size="sm" data-ripple variant={myTurn ? "default" : "outline"} disabled={busy} data-shortcut="e" aria-keyshortcuts="E" onClick={() => guard({ title: "Encerrar o seu turno?", ok: "Encerrar" }, () => tell("turn", "Fim do turno"))}><Hand /> Encerrar turno</Button>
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
                  <Button size="sm" data-ripple variant="outline" aria-label={`Atacar com ${t(w.name)}`} onClick={() => attack.doRoll(w)}><Dices /> Atacar</Button>
                  {discordLinked && (
                    <Button size="sm" variant="ghost" aria-label={`Atacar com ${t(w.name)} rolando no Discord`} title="Rolar no Discord (DRolling): o resultado chega aqui sozinho" onClick={() => discordAttack(w)}>
                      <MessageSquarePlus /> No Discord
                    </Button>
                  )}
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
                    <Button size="sm" variant={casting === s._key ? "secondary" : "outline"} className="aq-spell" style={{ "--aq-spell": spellColor(s, t) }} aria-label={`${casting === s._key ? "Fechar" : "Preparar"} ${t(s.name)}`} onClick={() => setCasting(casting === s._key ? null : s._key)}>
                      {casting === s._key ? <X /> : <Wand2 />} {casting === s._key ? "Fechar" : "Preparar"}
                    </Button>
                  </div>
                  {casting === s._key && <CastPanel spell={s} player={player} setPlayer={setPlayer} onClose={() => setCasting(null)} useMp useIp />}
                </div>
              ))}
            </div>
          )}
          <CompanionPanel player={player} setPlayer={setPlayer} className="bg-background/60" />
          {other === "note" ? (
            <OtherAction player={player} battle={battle} groupId={groupId} battleRef={battleRef} myTurn={myTurn} onClose={() => (setOther(null), setPlan(readPlan(battle, member.id)))} />
          ) : other === "guard" ? (
            <GuardForm setPlayer={setPlayer} player={player} battle={battle} groupId={groupId} battleRef={battleRef} onClose={() => setOther(null)} />
          ) : other ? (
            <CheckForm key={other} kind={other} player={player} setPlayer={setPlayer} battle={battle} groupId={groupId} battleRef={battleRef} onDone={() => setOther(null)} />
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {battle.npcs.length > 0 && <Button variant="outline" size="sm" onClick={() => setOther("study")}><Eye /> Estudar</Button>}
              {battle.clocks.length > 0 && <Button variant="outline" size="sm" onClick={() => setOther("objective")}><Target /> Objetivo</Button>}
              <Button variant="outline" size="sm" onClick={() => setOther("guard")}><Shield /> Guarda</Button>
              <Button variant="outline" size="sm" onClick={() => setOther("note")}><MessageSquarePlus /> Outra ação</Button>
              <Button variant="outline" size="sm" className={cn(player.info?.fabulapoints > 0 && "aq-shimmer")} disabled={(battle.actions || []).some((a) => a.kind === "fabula" && a.charId === member.id && a.status === "pending")} onClick={askFabula} title={`Pedir ao mestre para gastar um Ponto de Fabula (você tem ${player.info?.fabulapoints || 0})`}>
                <Sparkle /> Ponto de Fabula <span className="tabular-nums text-muted-foreground">{player.info?.fabulapoints || 0}</span>
              </Button>
            </div>
          )}
          {plan?.title && (
            <p className="m-0 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-dashed px-2.5 py-1.5 text-xs">
              <CalendarClock className="size-3.5 text-primary" /> Na sua vez: <b className="min-w-0 break-words">{plan.title}</b>
              <button type="button" className="ml-auto text-muted-foreground underline-offset-2 hover:underline" onClick={() => (writePlan(battle, member.id, null), setPlan(null))}>Desfazer</button>
            </p>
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
