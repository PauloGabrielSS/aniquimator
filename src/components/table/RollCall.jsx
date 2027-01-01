import useDerived from "@/hooks/useDerived";
import React, { useMemo, useState } from "react";
import { Check, Dices, Hourglass, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { shareRoll } from "@local-db/groups";
import { closeCall, rollCall, startCall } from "@local-db/table";
import { beats } from "../../libs/combat";
import { fabulaPoints, spendFabula } from "../../libs/fabula";
import { NativeSelect, Stepper } from "../npc/forms/NpcBasicsForm";
import { BondPicker, RollResultDialog, addBondToRoll, rerollDice, rollDice } from "../player/playerSheet/AttributeRoller";
import { bondsOf } from "../battle/CheckForm";
import { askFabula } from "@/components/shell/ConfirmHost";

const ATTRS = [["DES", "Destreza"], ["AST", "Astúcia"], ["VIG", "Vigor"], ["VON", "Vontade"]];
const LEVELS = [[7, "Fácil"], [10, "Normal"], [13, "Difícil"], [16, "Muito difícil"]];

/** O mestre pede um teste a um ou mais personagens. */
export function CallDialog({ group, open, onClose }) {
  const chars = group.characters || [];
  const [off, setOff] = useState([]);
  const [attrs, setAttrs] = useState(["DES", "AST"]);
  const [hasDl, setHasDl] = useState(true);
  const [dl, setDl] = useState(10);
  const [showDl, setShowDl] = useState(true);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const who = chars.filter((c) => !off.includes(c.id));
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await startCall(group.id, { charIds: who.map((c) => c.id), attrs, dl: hasDl ? dl : null, showDl, text });
      toast.success("Teste pedido");
      setText("");
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Dices className="size-5 text-primary" /> Pedir teste</DialogTitle>
          <DialogDescription>Cada um rola no próprio aparelho, e os resultados chegam juntos para você.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <label className="block space-y-1 text-sm font-medium">Para quê?
            <Input value={text} maxLength={160} placeholder="Perceber que o chão cede" onChange={(e) => setText(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-2">
            {[0, 1].map((k) => (
              <label key={k} className="block space-y-1 text-sm font-medium">Atributo {k + 1}
                <NativeSelect value={attrs[k]} aria-label={`Atributo ${k + 1}`} onChange={(a) => setAttrs((v) => v.map((x, j) => (j === k ? a : x)))}>{ATTRS.map(([a, name]) => <option key={a} value={a}>{name}</option>)}</NativeSelect>
              </label>
            ))}
          </div>
          <div className="flex flex-col gap-2.5 rounded-xl border p-3">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium"><Switch checked={hasDl} onCheckedChange={setHasDl} /> Comparar com uma dificuldade</label>
            {hasDl && (
              <>
                <div className="flex flex-wrap items-center gap-1.5">
                  {LEVELS.map(([n, name]) => <button key={n} type="button" aria-pressed={dl === n} onClick={() => setDl(n)} className={cn("min-h-9 rounded-lg border px-2.5 text-xs font-medium", dl === n ? "border-primary bg-primary text-primary-foreground" : "hover:border-primary/50")}>{name} <b className="tabular-nums">{n}</b></button>)}
                  <Stepper className="w-28" label="dificuldade" value={dl} min={1} max={40} onChange={setDl} />
                </div>
                <label className="flex cursor-pointer items-center gap-2.5 text-sm"><Switch checked={showDl} onCheckedChange={setShowDl} /> Jogadores veem a dificuldade</label>
              </>
            )}
          </div>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-1.5 p-0 text-sm font-medium">Quem rola</legend>
            <div className="flex flex-wrap gap-1.5">
              {chars.map((c) => {
                const on = !off.includes(c.id);
                return <button key={c.id} type="button" aria-pressed={on} onClick={() => setOff(on ? [...off, c.id] : off.filter((x) => x !== c.id))} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-sm", on ? "border-primary bg-primary/10 font-medium" : "text-muted-foreground")}>{on && <Check className="size-3.5 text-primary" />}{c.name || "Sem nome"}</button>;
              })}
              {!chars.length && <p className="m-0 text-sm text-muted-foreground">Nenhum personagem na mesa ainda.</p>}
            </div>
          </fieldset>
          <Button type="submit" disabled={busy || !who.length || who.length > 12}><Send /> {busy ? "Pedindo…" : who.length > 12 ? "Escolha até 12" : "Pedir"}</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Rolagem de um personagem meu. */
function MyRoll({ call, char, groupId }) {
  const d = useDerived(char);
  const [mod, setMod] = useState(0);
  const [bondSel, setBondSel] = useState([]);
  const [roll, setRoll] = useState(null);
  const [busy, setBusy] = useState(false);
  const bonds = bondsOf(char);
  // Ponto de Fabula: vai direto para a ficha salva.
  const spend = () => {
    const next = spendFabula(char);
    updateDoc(doc(firestore, "player-personal", char.id), { "info.fabulapoints": next.info.fabulapoints, fabulaLog: next.fabulaLog }).catch((e) => toast.error(e.message));
  };
  const doRoll = () => {
    const chosen = bonds.filter((b) => bondSel.includes(b.name));
    const go = () => {
      setRoll(rollDice(call.attrs.map((a) => ({ attr: a, size: d.attrs[a].current })), mod, chosen));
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
  const submit = async () => {
    setBusy(true);
    try {
      await rollCall(groupId, { id: call.id, charId: char.id, total: roll.total, crit: roll.critSuccess, fumble: roll.critFail });
      shareRoll(char, { title: call.text || "Teste pedido pelo mestre", dice: roll.dice, mod: roll.mod, total: roll.total, totalLabel: "Resultado", critSuccess: roll.critSuccess, critFail: roll.critFail });
      setRoll(null);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-primary/40 bg-primary/5 p-3">
      <p className="m-0 text-sm font-semibold">{char.name || "Seu personagem"} rola</p>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm tabular-nums">{call.attrs.map((a) => `${a} d${d.attrs[a].current}`).join(" + ")}</span>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">Bônus <Stepper className="w-24" label={`bônus de ${char.name}`} value={mod} min={-20} max={20} onChange={setMod} /></span>
        <BondPicker bonds={bonds} value={bondSel} onChange={setBondSel} fp={fabulaPoints(char)} />
        <Button data-ripple size="sm" className="ml-auto" onClick={doRoll}><Dices /> Rolar</Button>
      </div>
      <RollResultDialog skin={char?.diceStyle} roll={roll} onClose={() => setRoll(null)} onReroll={doRoll} fp={fabulaPoints(char)} onFabula={fabula} bonds={bonds} onAddBond={addBond} extra={<Button className="w-full" disabled={busy} onClick={submit}><Send /> {busy ? "Enviando…" : "Enviar ao mestre"}</Button>} />
    </div>
  );
}

/** Teste pedido: quem já rolou, o resultado de cada um e a minha vez. */
export default function CallCard({ call, groupId, master }) {
  const [user] = useAuthState(auth);
  const [docs = []] = useCollectionData(useMemo(() => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user?.uid]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const mine = (docs || []).filter((c) => call.targets.some((x) => x.id === c.id && x.uid === user?.uid) && !call.rolls[c.id]);
  const done = call.targets.filter((c) => call.rolls[c.id]).length;
  return (
    <section aria-label="Teste pedido" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold"><Dices className="size-4 shrink-0 text-primary" /> <span className="min-w-0 break-words">{call.text || "Teste pedido"}</span></h3>
        {master && <Button size="sm" variant="ghost" onClick={() => closeCall(groupId).catch((e) => toast.error(e.message))}><X /> Encerrar</Button>}
      </div>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <span className="rounded-md bg-muted px-2 py-1 font-semibold">{call.attrs.join(" + ")}</span>
        {call.dl != null && <span className="rounded-md bg-muted px-2 py-1">Dificuldade <b>{call.dl}</b>{master && !call.showDl && " (só você vê)"}</span>}
        <span className="rounded-md bg-muted px-2 py-1 tabular-nums">{done} de {call.targets.length} rolaram</span>
      </div>
      {mine.map((c) => <MyRoll key={c.id + call.id} call={call} char={c} groupId={groupId} />)}
      <ul aria-live="polite" className="m-0 divide-y rounded-xl border p-0">
        {call.targets.map((c) => {
          const r = call.rolls[c.id];
          const win = r && (call.dl != null ? beats(r, call.dl) : r.crit ? true : r.fumble ? false : null);
          return (
            <li key={c.id} className="flex min-h-11 list-none items-center gap-2 px-3 text-sm">
              <span className="min-w-0 flex-1 break-words">{c.name}</span>
              {r ? (
                <span className={cn("aq-pop flex items-center gap-1.5 text-xs", win === true && "font-semibold text-emerald-700 dark:text-emerald-300", win === false && "font-semibold text-rose-700 dark:text-rose-300")}>
                  {r.crit ? "Sucesso crítico" : r.fumble ? "Falha crítica" : win === true ? "Passou" : win === false ? "Falhou" : ""}
                  <b className="text-lg tabular-nums">{r.total}</b>
                </span>
              ) : (
                <span className="flex items-center gap-1 text-xs text-muted-foreground"><Hourglass className="size-3.5" /> falta rolar</span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
