import useDerived from "@/hooks/useDerived";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Check, Crown, Dices, Handshake, Hourglass, Link2, Send, X } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { closeAlert, popAlert } from "@/components/shell/alertStore";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { GROUPS_AVAILABLE, shareRoll, useGroups } from "@local-db/groups";
import { closeCheck, leadCheck, openGroupCheck, startCheck, supportCheck, useChecks, useCheckView } from "@local-db/checks";
import { beats, groupCheckResult } from "../../libs/combat";
import { fabulaPoints, spendFabula } from "../../libs/fabula";
import { NativeSelect, Stepper } from "../npc/forms/NpcBasicsForm";
import { ruleOn } from "../../libs/tableRules";
import { BondPicker, RollResultDialog, addBondToRoll, rerollDice, rollDice } from "../player/playerSheet/AttributeRoller";
import { bondsOf } from "./CheckForm";
import { askFabula } from "@/components/shell/ConfirmHost";

const ATTRS = [["DES", "Destreza"], ["AST", "Astúcia"], ["VIG", "Vigor"], ["VON", "Vontade"]];
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Chamar o teste: quem lidera, atributos, dificuldade e motivo. */
function Start({ group, mine, charId }) {
  const options = (group.isOwner ? group.characters || [] : mine).map((c) => [c.id, c.name || "Sem nome"]);
  const [leader, setLeader] = useState(charId && options.some(([id]) => id === charId) ? charId : options[0]?.[0] || "");
  const [attrs, setAttrs] = useState(["AST", "VON"]);
  const [hasDl, setHasDl] = useState(group.isOwner);
  const [dl, setDl] = useState(10);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await startCheck(group.id, { charId: leader, attrs, dl: hasDl ? dl : null, text });
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };
  if (!options.length) return <p className="m-0 text-sm text-muted-foreground">Coloque um personagem na mesa para chamar um teste.</p>;
  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="block space-y-1 text-sm font-medium">O que vocês tentam?
        <Input value={text} maxLength={160} placeholder="Convencer a guardiã a abrir a biblioteca" onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="block space-y-1 text-sm font-medium">Quem lidera?
        <NativeSelect value={leader} onChange={setLeader} aria-label="Quem lidera">{options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</NativeSelect>
      </label>
      <div className="grid grid-cols-2 gap-2">
        {[0, 1].map((k) => (
          <label key={k} className="block space-y-1 text-sm font-medium">Atributo {k + 1}
            <NativeSelect value={attrs[k]} onChange={(a) => setAttrs((v) => v.map((x, j) => (j === k ? a : x)))} aria-label={`Atributo ${k + 1}`}>{ATTRS.map(([a, name]) => <option key={a} value={a}>{name}</option>)}</NativeSelect>
          </label>
        ))}
      </div>
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm"><Switch checked={hasDl} onCheckedChange={setHasDl} aria-label="Mostrar a dificuldade" /> {hasDl ? "Dificuldade à vista" : "Sem dificuldade à vista"}</label>
        {hasDl && <Stepper className="w-28" label="dificuldade" value={dl} min={1} max={40} onChange={setDl} />}
      </div>
      {ruleOn(group, "sharedAttr") && <p className="m-0 text-xs"><b>Regra da mesa:</b> quem lidera escolhe um atributo e o mestre, o outro.</p>}
      <p className="m-0 text-xs text-muted-foreground">Quem apoia rola os mesmos atributos contra 10. Cada sucesso dá +1, e o Laço mais forte com o líder, entre quem passou, também soma.</p>
      <Button type="submit" className="w-full" disabled={busy || !leader}><Handshake /> {busy ? "Chamando…" : "Chamar a mesa"}</Button>
    </form>
  );
}

/** Rolagem de um personagem meu, como líder ou apoio. */
function MyRoll({ check, char, lead, groupId, helpers }) {
  const d = useDerived(char);
  const [mod, setMod] = useState(0);
  const [bondSel, setBondSel] = useState([]);
  const [roll, setRoll] = useState(null);
  const [busy, setBusy] = useState(false);
  const bonds = bondsOf(char);
  const bond = bonds.find((b) => same(b.name, check.leader.name))?.value || 0;
  const title = `Teste em grupo (${lead ? "líder" : "apoio"})${check.text ? `: ${check.text}` : ""}`;
  // Ponto de Fabula: vai direto para a ficha salva.
  const spend = () => {
    const next = spendFabula(char);
    updateDoc(doc(firestore, "player-personal", char.id), { "info.fabulapoints": next.info.fabulapoints, fabulaLog: next.fabulaLog }).catch((e) => toast.error(e.message));
  };
  const doRoll = () => {
    const chosen = bonds.filter((b) => bondSel.includes(b.name));
    const go = () => {
      setRoll(rollDice(check.attrs.map((a) => ({ attr: a, size: d.attrs[a].current })), mod, chosen));
      setBondSel([]);
      if (chosen.length) spend();
    };
    return chosen.length ? askFabula(go, "Para somar o Laço ao teste.") : go();
  };
  const addBond = (b) => askFabula(() => {
    if (!roll || fabulaPoints(char) < 1) return;
    setRoll(addBondToRoll(roll, b));
    spend();
  }, `Para somar o Laço com ${b.name} (+${b.value}).`);
  const fabula = (indices) => askFabula(() => {
    if (!indices.length || fabulaPoints(char) < 1 || roll.critFail) return;
    spend();
    setRoll(rerollDice(roll, indices));
  }, "Para re-rolar os dados escolhidos.");
  const send = async () => {
    setBusy(true);
    const body = { id: check.id, charId: char.id, total: roll.total, crit: roll.critSuccess, fumble: roll.critFail, ...(!lead && { bond }) };
    try {
      await (lead ? leadCheck : supportCheck)(groupId, body);
      const r = lead && groupCheckResult({ ...check, lead: body });
      shareRoll(char, { title, dice: roll.dice, total: lead ? r.total : roll.total, totalLabel: "Resultado", ...(lead && r.total !== roll.total && { text: `${roll.total} + ${r.helpers} de apoio${r.bond ? ` + ${r.bond} de Laço` : ""}` }), critSuccess: roll.critSuccess, critFail: roll.critFail });
      setRoll(null);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
      <p className="m-0 flex items-center gap-1.5 text-sm font-semibold">{lead ? <Crown className="size-4 text-amber-500" /> : <Handshake className="size-4 text-primary" />} {char.name} {lead ? "lidera" : "apoia"}</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm tabular-nums">{check.attrs.map((a) => `${a} d${d.attrs[a].current}`).join(" + ")}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">Bônus <Stepper className="w-24" label={`bônus de ${char.name}`} value={mod} min={-20} max={20} onChange={setMod} /></span>
        {lead && <BondPicker bonds={bonds} value={bondSel} onChange={setBondSel} fp={fabulaPoints(char)} />}
        <Button data-ripple size="sm" className="ml-auto" onClick={doRoll}><Dices /> Rolar</Button>
      </div>
      {!lead && bond > 0 && <p className="m-0 flex items-center gap-1 text-xs text-muted-foreground"><Link2 className="size-3.5 text-primary" /> Laço com {check.leader.name}: força {bond}, se você passar.</p>}
      {lead && <p className="m-0 text-xs text-muted-foreground">{helpers ? `${helpers} já ${helpers === 1 ? "rolou" : "rolaram"}.` : "Ninguém apoiou ainda."} Seu envio encerra os apoios.</p>}
      <RollResultDialog
        roll={roll}
        skin={char?.diceStyle}
        onClose={() => setRoll(null)}
        onReroll={doRoll}
        fp={fabulaPoints(char)}
        onFabula={fabula}
        bonds={lead ? bonds : []}
        onAddBond={addBond}
        extra={<Button className="w-full" disabled={busy} onClick={send}><Send /> {busy ? "Enviando…" : lead ? "Fechar o teste" : "Enviar apoio"}</Button>}
      />
    </div>
  );
}

function Running({ check, mine, group, uid }) {
  const r = groupCheckResult(check);
  const helpers = Object.entries(check.supports);
  const leaderChar = mine.find((c) => c.id === check.leader.charId);
  const canHelp = check.lead ? [] : mine.filter((c) => c.id !== check.leader.charId && !check.supports[c.id]);
  const canClose = group.isOwner || [check.by, check.leader.uid].includes(uid);
  const stop = async (again) => {
    try {
      await closeCheck(group.id);
      if (!again) openGroupCheck(null);
    } catch (e) {
      toast.error(e.message);
    }
  };
  const good = r.win === true;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5 text-xs">
        <span className="rounded-md bg-muted px-2 py-1 font-semibold">{check.attrs.join(" + ")}</span>
        {check.dl != null && <span className="rounded-md bg-muted px-2 py-1">Dificuldade <b>{check.dl}</b></span>}
        <span className="rounded-md bg-muted px-2 py-1">Apoio contra <b>10</b></span>
      </div>
      <ul className="m-0 divide-y rounded-xl border p-0" aria-live="polite">
        <li className="flex min-h-11 list-none items-center gap-2 px-3 text-sm">
          <Crown className="size-4 shrink-0 text-amber-500" /> <b className="min-w-0 flex-1 break-words">{check.leader.name}</b>
          {check.lead ? <b className="tabular-nums">{check.lead.total}</b> : <span className="flex items-center gap-1 text-xs text-muted-foreground"><Hourglass className="size-3.5" /> vai rolar por último</span>}
        </li>
        {helpers.map(([id, s]) => {
          const ok = beats(s, 10);
          return (
            <li key={id} className="aq-pop flex min-h-11 list-none items-center gap-2 px-3 text-sm">
              {ok ? <Check className="size-4 shrink-0 text-emerald-600" /> : <X className="size-4 shrink-0 text-muted-foreground" />}
              <span className="min-w-0 flex-1 break-words">{s.name}</span>
              {ok && s.bond > 0 && <span className="inline-flex items-center gap-1 text-xs text-primary"><Link2 className="size-3" /> {s.bond}</span>}
              <span className={cn("text-xs tabular-nums", ok ? "font-semibold text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{s.total} {ok ? "ajuda" : "não ajuda"}</span>
            </li>
          );
        })}
        {!helpers.length && <li className="list-none px-3 py-2.5 text-xs text-muted-foreground">{check.lead ? "Ninguém apoiou." : "Esperando quem vai apoiar…"}</li>}
      </ul>
      {check.lead ? (
        <div role="status" className={cn("rounded-xl border p-3 text-center", r.win == null ? "border-primary/40 bg-primary/5" : good ? "border-emerald-500/50 bg-emerald-500/10" : "border-rose-500/50 bg-rose-500/10")}>
          <p className="aq-pop m-0 text-4xl font-bold tabular-nums">{r.total}</p>
          <p className="m-0 text-xs tabular-nums text-muted-foreground">{check.lead.total}{r.helpers ? ` + ${r.helpers} de apoio` : ""}{r.bond ? ` + ${r.bond} de Laço` : ""}</p>
          <p className="m-0 mt-1 text-sm font-semibold">{check.lead.crit ? "Sucesso crítico!" : check.lead.fumble ? "Falha crítica" : r.win == null ? "O mestre diz se basta" : good ? "O grupo conseguiu!" : "O grupo falhou"}</p>
        </div>
      ) : (
        <p className="m-0 text-center text-xs tabular-nums text-muted-foreground">Até agora, o líder ganha <b className="text-foreground">+{r.helpers + r.bond}</b></p>
      )}
      {!check.lead && leaderChar && <MyRoll key={`l${check.id}`} check={check} char={leaderChar} lead groupId={group.id} helpers={helpers.length} />}
      {canHelp.map((c) => <MyRoll key={c.id + check.id} check={check} char={c} groupId={group.id} />)}
      {canClose && (
        <div className="flex flex-wrap justify-end gap-2">
          {check.lead ? <><Button variant="ghost" size="sm" onClick={() => stop(false)}>Encerrar</Button><Button variant="outline" size="sm" onClick={() => stop(true)}>Novo teste</Button></> : <Button variant="ghost" size="sm" onClick={() => stop(false)}><X /> Cancelar o teste</Button>}
        </div>
      )}
    </div>
  );
}

function Watch({ uid }) {
  const checks = useChecks();
  const view = useCheckView();
  const { groups } = useGroups();
  const { pathname } = useLocation();
  const [docs = []] = useCollectionData(useMemo(() => query(collection(firestore, "player-personal"), where("uid", "==", uid)), [uid]), { idField: "id" });
  const told = useRef(new Set());
  const mineIn = (gid) => (docs || []).filter((c) => (c.groups || []).includes(gid));
  // Teste novo na mesa: avisa quem pode rolar e ainda não está com a janela aberta.
  useEffect(() => {
    Object.entries(checks).forEach(([gid, c]) => {
      const g = groups.find((x) => x.id === gid);
      const key = `check:${gid}`;
      if (c.lead || view?.groupId === gid) closeAlert(key);
      if (!g || c.lead || told.current.has(c.id)) return;
      if (!g.isOwner && !mineIn(gid).length) return; // as fichas ainda podem estar chegando
      told.current.add(c.id);
      if (c.by === uid || view?.groupId === gid) return;
      popAlert({ key, icon: Handshake, title: c.leader.uid === uid ? `${c.leader.name} lidera um teste em grupo` : `${c.leader.name} pede apoio`, text: `${c.text || c.attrs.join(" + ")} · ${g.name}`, ms: 30000, open: () => openGroupCheck({ groupId: gid }) });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [checks, groups, docs, view]);
  const group = view && groups.find((g) => g.id === view.groupId);
  const check = group && checks[group.id];
  // Fechou a janela com o teste em andamento: um botão discreto traz de volta.
  const waiting = !group && Object.entries(checks).find(([gid, c]) => !c.lead && groups.some((g) => g.id === gid) && (c.by === uid || mineIn(gid).length));
  return (
    <>
      {waiting && !pathname.startsWith("/combat-sim/") && (
        <Button size="sm" className="tw fixed left-3 z-[1100] shadow-lg" style={{ bottom: "calc(0.75rem + var(--aniq-dock-left-h, 0px) + var(--aniq-player-h, 0px) + var(--aniq-corner-h, 0px))" }} onClick={() => openGroupCheck({ groupId: waiting[0] })}><Handshake /> Teste em grupo</Button>
      )}
      <Dialog open={!!group} onOpenChange={(v) => !v && openGroupCheck(null)}>
        <DialogContent className="tw max-h-[92vh] gap-3 overflow-y-auto sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2"><Handshake className="size-5 text-primary" /> Teste em grupo</DialogTitle>
            <DialogDescription>{check?.text || (group ? `${group.name} · Livro Básico, p. 50` : "")}</DialogDescription>
          </DialogHeader>
          {group && (check ? <Running check={check} mine={mineIn(group.id)} group={group} uid={uid} /> : <Start group={group} mine={mineIn(group.id)} charId={view.charId} />)}
        </DialogContent>
      </Dialog>
    </>
  );
}

/** Teste em grupo, disponível em qualquer tela. */
export default function GroupCheck() {
  const [user] = useAuthState(auth);
  return GROUPS_AVAILABLE && user ? <Watch key={user.uid} uid={user.uid} /> : null;
}
