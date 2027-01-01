import useDerived from "@/hooks/useDerived";
import { aimedIn } from "@/lib/aim";
import { showToTable } from "@local-db/flashes";
import { rollCard } from "@/libs/tableFlash";
import React, { useRef, useState } from "react";
import { Dices, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { sendAction } from "@local-db/battles";
import { shareRoll } from "@local-db/groups";
import { bondStrength } from "../player/informations/EditPlayerBonds";
import { Stepper } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { useTableRules } from "../../libs/tableRules";
import SuccessCost from "../player/playerSheet/SuccessCost";
import { BondPicker, RollResultDialog, addBondToRoll, rerollDice, rollDice } from "../player/playerSheet/AttributeRoller";
import { ActionStatus, TargetPicker } from "./SendToBattle";
import CastIsland, { useOnlyOne } from "../player/playerSheet/CastIsland";
import { IslandChips } from "../player/playerSheet/PrepIsland";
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
  const own = useDerived(player);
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
  const [details, setDetails] = useState(false); // janela com Ponto de Fabula, Laço e Sucesso com custo
  const [sentRef, setSentRef] = useState(""); // já enviado: a ilha fica até a resposta do mestre
  const anchor = useRef(null);
  useOnlyOne(!init, () => onDone?.(sentRef ? true : undefined));
  const answer = sentRef && battle.actions?.find((a) => a.ref === sentRef);
  const shared = useTableRules([groupId]).on("sharedAttr");
  const bonds = as ? [] : bondsOf(player);
  const fp = as && !as.reroll ? undefined : player.info?.fabulapoints ?? 0;
  const ready = init || (kind === "study" ? targets.length === 1 : clock !== null && battle.clocks[clock]);
  // O Laço (antes ou depois de rolar) gasta 1 Ponto de Fabula e vale para aquela rolagem.
  const doRoll = () => {
    const chosen = bonds.filter((b) => bondSel.includes(b.name));
    const go = () => {
      setRoll(rollDice(attrs.map((a) => ({ attr: a, size: derived.attrs[a].current })), mod, chosen));
      setBondSel([]);
      if (chosen.length) setPlayer((p) => spendFabula(p));
    };
    return chosen.length ? askFabula(go, "Para somar o Laço ao teste.") : go();
  };
  const addBond = (b) => askFabula(() => {
    if (!roll || fp < 1) return;
    setRoll(addBondToRoll(roll, b));
    setPlayer((p) => spendFabula(p));
  }, `Para somar o Laço com ${b.name} (+${b.value}).`);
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
    const ref = init ? `init-${battle.init?.id}-${player.id}` : crypto.randomUUID();
    try {
      await sendAction(battleRef || groupId, {
        ref,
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
      setDetails(false);
      // O companheiro marca o turno na hora; os outros veem a resposta na ilha.
      if (init || as) {
        setRoll(null);
        onDone?.(true);
      } else setSentRef(ref);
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
        {(!init || leader) && <BondPicker bonds={bonds} value={bondSel} onChange={setBondSel} fp={fp} />}
      </div>
      {!init && shared ? <p className="m-0 text-xs text-muted-foreground"><b className="text-foreground">Regra da mesa:</b> você escolhe um atributo e o mestre, o outro.</p> : kind === "study" && <p className="m-0 text-xs text-muted-foreground">O mestre pode pedir outros atributos, conforme a sua abordagem.</p>}
      {init ? (
        <div className="flex justify-end gap-2"><Button size="sm" onClick={doRoll}><Dices /> Rolar Iniciativa</Button></div>
      ) : (
        <>
          <span ref={anchor} hidden />
          <CastIsland
            open={!details}
            anchor={anchor}
            player={as || sentRef ? undefined : player}
            color={kind === "study" ? "#0ea5e9" : "#f59e0b"}
            title={title}
            preview={`${attrs.map((a) => `${a} d${derived.attrs[a].current}`).join(" + ")}${mod ? ` ${mod > 0 ? "+" : "−"} ${Math.abs(mod)}` : ""}`}
            count={kind === "study" ? (npc ? "" : "Marque quem você estuda") : c ? `${erase ? "Apagar" : "Preencher"} · ${c.filled}/${c.sections}` : "Escolha o relógio"}
            pill={roll ? `Resultado ${roll.total}` : ""}
            restAfter={sentRef ? 12000 : undefined}
            onCancel={() => onDone?.(sentRef ? true : undefined)}
            top={kind === "study" ? (
              <div className="max-h-28 overflow-y-auto px-4 pt-3"><TargetPicker npcs={battle.npcs} value={targets} onChange={setTargets} max={1} /></div>
            ) : (
              <div className="px-4 pt-3"><IslandChips label="Relógio" value={clock} onChange={setClock} items={battle.clocks.map((x, i) => ({ v: i, label: `${x.name} ${x.filled}/${x.sections}` }))} /></div>
            )}
            result={roll ? (
              <>
                <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-sm">
                  <b className="text-xl font-black leading-none tabular-nums">{roll.total}</b>
                  <span className="text-xs text-muted-foreground">{roll.dice.map((x) => `${x.attr} ${x.value}`).join(" + ")}</span>
                  {roll.critSuccess && <b className="text-amber-700 dark:text-amber-300">Crítico!</b>}
                  {roll.critFail && <b className="text-red-600 dark:text-red-400">Falha crítica</b>}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  {sentRef ? (answer ? <ActionStatus action={answer} npcs={battle.npcs} /> : "Enviado ao mestre") : (
                    <>
                      <Button size="sm" className="h-8 rounded-full" disabled={busy} onClick={send}><Send /> {busy ? "Enviando…" : "Enviar ao mestre"}</Button>
                      <Button size="sm" variant="outline" className="h-8 rounded-full" onClick={() => setDetails(true)}>Fabula, Laço e detalhes</Button>
                    </>
                  )}
                </div>
              </>
            ) : null}
          >
            <Button data-ripple className="rounded-full" disabled={!ready} onClick={doRoll}><Dices className="size-4" /> Rolar</Button>
          </CastIsland>
        </>
      )}
      <RollResultDialog
        roll={init || details ? roll : null}
        skin={player?.diceStyle}
        onClose={() => (init ? setRoll(null) : setDetails(false))}
        onReroll={doRoll}
        fp={fp}
        onFabula={as && !as.reroll ? undefined : fabula}
        bonds={!init || leader ? bonds : []}
        onAddBond={addBond}
        extra={<>{!init && !as && <SuccessCost player={player} roll={roll} />}<Button className="w-full" disabled={busy} onClick={send}><Send /> {busy ? "Enviando…" : "Enviar ao mestre"}</Button>{roll && <Button className="w-full" variant="outline" onClick={() => showToTable(groupId, rollCard(roll, player?.name)).then(() => toast("Rolagem mostrada à mesa", "success")).catch((e) => toast.error(e.message))}><Dices /> Mostrar à mesa</Button>}</>}
      />
    </div>
  );
}
