import { aimedIn } from "@/lib/aim";
import { showToTable } from "@local-db/flashes";
import { rollCard } from "@/libs/tableFlash";
import React, { useMemo, useState } from "react";
import { Dices, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { sendAction } from "@local-db/battles";
import { shareRoll } from "@local-db/groups";
import { bondStrength } from "../player/informations/EditPlayerBonds";
import { derivePlayer } from "../../libs/playerDerived";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { useTableRules } from "../../libs/tableRules";
import SuccessCost from "../player/playerSheet/SuccessCost";
import { BondPicker, RollResultDialog, addBondToRoll, rerollDice, rollDice } from "../player/playerSheet/AttributeRoller";
import { TargetPicker } from "./SendToBattle";
import { spendFabula } from "../../libs/fabula";
import { askFabula } from "@/components/shell/ConfirmHost";

const ATTRS = ["DES", "AST", "VIG", "VON"];
const same = (a, b) => String(a || "").trim().toLowerCase() === String(b || "").trim().toLowerCase();

/** Laços do personagem, com a força de cada um. */
export const bondsOf = (player) =>
  (player.info?.bonds || [])
    .map((b, i) => ({ name: (b.name || "").trim() || `Laço ${i + 1}`, value: bondStrength(b) }))
    .filter((b, i, all) => all.findIndex((x) => x.name === b.name) === i);

/**
 * Teste feito dentro do combate e mandado ao mestre.
 * kind: "study" (escolhe um adversário), "objective" (escolhe um relógio) ou
 * "init" (Iniciativa: DES + AST, como líder ou apoio).
 * `as` ({ name, dice, reroll, bonus }) rola com os dados do companheiro no lugar do personagem.
 */
export default function CheckForm({ kind, player, setPlayer, battle, groupId, battleRef, leader, leaderName, onDone, as }) {
  const own = useMemo(() => derivePlayer(player), [player]);
  const derived = as ? { attrs: as.dice, init: { value: 0 } } : own;
  const init = kind === "init";
  const [attrs, setAttrs] = useState(init ? ["DES", "AST"] : ["AST", "AST"]);
  const [mod, setMod] = useState(init ? derived.init.value : as?.bonus || 0);
  const [bondSel, setBondSel] = useState([]);
  const [targets, setTargets] = useState(() => aimedIn(battle.npcs, battle.npcs.length === 1 ? [battle.npcs[0].key] : []));
  const [clock, setClock] = useState(battle.clocks.length === 1 ? 0 : null);
  const [erase, setErase] = useState(false);
  const [roll, setRoll] = useState(null);
  const [busy, setBusy] = useState(false);
  const shared = useTableRules([groupId]).on("sharedAttr");
  const bonds = as ? [] : bondsOf(player);
  const fp = as && !as.reroll ? undefined : player.info?.fabulapoints ?? 0;
  const ready = init || (kind === "study" ? targets.length === 1 : clock !== null && battle.clocks[clock]);
  const doRoll = () => setRoll(rollDice(attrs.map((a) => ({ attr: a, size: derived.attrs[a].current })), mod, bonds.filter((b) => bondSel.includes(b.name))));
  const fabula = (indices) => askFabula(() => {
    if (!roll || !indices.length || fp < 1) return;
    setRoll(rerollDice(roll, indices));
    setPlayer((p) => spendFabula(p));
  }, "Para re-rolar os dados escolhidos.");
  const npc = battle.npcs.find((n) => n.key === targets[0]);
  const c = battle.clocks[clock];
  const title = (as ? `${as.name}: ` : "") + (init ? (leader ? "Iniciativa (líder)" : "Iniciativa (apoio)") : kind === "study" ? `Estudo: ${npc?.name || ""}` : `Objetivo: ${c?.name || ""}`);
  const send = async () => {
    setBusy(true);
    try {
      await sendAction(battleRef || groupId, {
        ref: init ? `init-${battle.init?.id}-${player.id}` : crypto.randomUUID(),
        charId: player.id,
        name: player.name,
        kind,
        title,
        total: roll.total,
        crit: roll.critSuccess,
        fumble: roll.critFail,
        ...(kind === "study" && { targets }),
        ...(kind === "objective" && { clock: { i: clock, name: c.name }, erase }),
        // Laço com o líder: o mais forte entre os apoios que passarem soma ao teste.
        ...(init && !leader && { bond: bonds.find((b) => same(b.name, leaderName))?.value || 0 }),
      });
      shareRoll(player, { title, dice: roll.dice, total: roll.total, totalLabel: "Resultado", critSuccess: roll.critSuccess, critFail: roll.critFail });
      setRoll(null);
      onDone?.(true);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3">
      {kind === "study" && (
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-xs font-medium text-muted-foreground">Quem você estuda?</p>
          <TargetPicker npcs={battle.npcs} value={targets} onChange={setTargets} max={1} />
        </div>
      )}
      {kind === "objective" && (
        <div className="flex flex-col gap-1.5">
          <p className="m-0 text-xs font-medium text-muted-foreground">Qual relógio?</p>
          <div className="flex flex-wrap gap-1.5">
            {battle.clocks.map((x, i) => (
              <button key={i} type="button" aria-pressed={clock === i} onClick={() => setClock(i)} className={cn("min-h-9 rounded-lg border px-2.5 text-xs font-medium", clock === i ? "border-primary bg-primary/12" : "bg-background hover:bg-muted")}>
                {x.name} <span className="tabular-nums text-muted-foreground">{x.filled}/{x.sections}</span>
              </button>
            ))}
          </div>
          <Segmented value={erase} onChange={setErase} options={[[false, "Preencher"], [true, "Apagar"]]} />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {!init &&
          [0, 1].map((k) => (
            <select key={k} aria-label={`Atributo ${k + 1}`} value={attrs[k]} onChange={(e) => setAttrs((v) => v.map((x, j) => (j === k ? e.target.value : x)))} className="h-9 rounded-lg border bg-background px-2 text-sm font-semibold">
              {ATTRS.map((a) => <option key={a} value={a}>{a} d{derived.attrs[a].current}</option>)}
            </select>
          ))}
        {init && <span className="text-sm font-semibold">DES d{derived.attrs.DES.current} + AST d{derived.attrs.AST.current}</span>}
        <label className="flex items-center gap-1.5 text-xs text-muted-foreground">Bônus <Stepper className="w-28" label="bônus" value={mod} min={-20} max={20} onChange={setMod} /></label>
        {(!init || leader) && <BondPicker bonds={bonds} value={bondSel} onChange={setBondSel} />}
      </div>
      {!init && shared ? <p className="m-0 text-xs text-muted-foreground"><b className="text-foreground">Regra da mesa:</b> você escolhe um atributo e o mestre, o outro.</p> : kind === "study" && <p className="m-0 text-xs text-muted-foreground">O mestre pode pedir outros atributos, conforme a sua abordagem.</p>}
      <div className="flex justify-end gap-2">
        {onDone && !init && <Button size="sm" variant="ghost" onClick={() => onDone()}>Cancelar</Button>}
        <Button size="sm" disabled={!ready} onClick={doRoll}><Dices /> {init ? "Rolar Iniciativa" : "Rolar"}</Button>
      </div>
      <RollResultDialog
        roll={roll}
        skin={player?.diceStyle}
        onClose={() => setRoll(null)}
        onReroll={doRoll}
        fp={fp}
        onFabula={as && !as.reroll ? undefined : fabula}
        bonds={!init || leader ? bonds : []}
        onAddBond={(b) => setRoll((r) => addBondToRoll(r, b))}
        extra={<>{!init && !as && <SuccessCost player={player} roll={roll} />}<Button className="w-full" disabled={busy} onClick={send}><Send /> {busy ? "Enviando…" : "Enviar ao mestre"}</Button>{roll && <Button className="w-full" variant="outline" onClick={() => showToTable(groupId, rollCard(roll, player?.name)).then(() => toast("Rolagem mostrada à mesa", "success")).catch((e) => toast.error(e.message))}><Dices /> Mostrar à mesa</Button>}</>}
      />
    </div>
  );
}
