import React, { useEffect, useMemo, useRef, useState } from "react";
import { confetti } from "@/lib/buttonFx";
import { StatefulButton } from "@/components/ui/fx-buttons";
import { hasNextPhase } from "../../libs/npcPhases";
import { BookOpen, Coins, Dices, Gift, Megaphone, RotateCcw, Skull, Trash2 } from "lucide-react";
import { saveEntry } from "@local-db/groups";
import { showToTable } from "@local-db/flashes";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { firestore } from "@/firebase";
import { collection, doc } from "@local-db/firestore";
import { useCollectionData, useDocumentData } from "@local-db/hooks-firestore";
import { markMoment, useGroups } from "@local-db/groups";
import { giveReward } from "@local-db/offers";
import { npcLabel } from "../../libs/combat";
import { reward, suggestTreasure } from "../../libs/gmTables";
import rareItems, { RARE_KINDS, toSheetItem } from "../../libs/rareItems";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { MomentInfo } from "@/components/shell/MomentAsk";
import { momentDetails } from "../../libs/momentDetails";
import { useTranslate } from "../../translation/translate";
import { Toggle } from "../player/equipment/GearEditor";

const POOL = rareItems.filter((x) => x.kind !== "module");

const Diff = ({ from, to, label }) => {
  if (from == null || to == null) return null;
  const d = to - from;
  return <span className="tabular-nums"><span className="text-muted-foreground">{label}</span> {from} → {to} {d !== 0 && <b className={d < 0 ? "text-rose-700 dark:text-rose-400" : "text-emerald-700 dark:text-emerald-400"}>({d > 0 ? "+" : "−"}{Math.abs(d)})</b>}</span>;
};

function Hero({ member, state, dealt }) {
  const [pc] = useDocumentData(doc(firestore, "player-personal", member.id), { idField: "id" });
  if (!pc) return null;
  const now = (k) => state?.v?.[k]?.[0] ?? pc.stats?.[k]?.current;
  const b = member.base || {};
  return (
    <li className="flex list-none items-start gap-2.5 py-2">
      <span className="size-9 shrink-0 rounded-lg bg-muted bg-cover bg-center" style={pc.info?.imgurl ? { backgroundImage: `url("${pc.info.imgurl}")` } : undefined} />
      <div className="min-w-0 flex-1 text-xs">
        <p className="m-0 break-words text-sm font-semibold">{pc.name} {now("hp") === 0 && <span className="text-xs text-rose-700 dark:text-rose-400">caído</span>}</p>
        <p className="m-0 flex flex-wrap gap-x-3 gap-y-0.5"><Diff label="PV" from={b.hp} to={now("hp")} /><Diff label="PM" from={b.mp} to={now("mp")} /><Diff label="PI" from={b.ip} to={now("ip")} /></p>
      </div>
      {dealt > 0 && <span className="shrink-0 text-right text-xs text-muted-foreground"><b className="block text-sm tabular-nums text-foreground">{dealt}</b> de dano</span>}
    </li>
  );
}

/** Fim da luta: o que aconteceu, recompensas para entregar e encerramento. */
export default function BattleSummaryDialog({ open, onClose, enc, npcs, states, onReset, onEndLive, blitz, onBlitz }) {
  const { groups } = useGroups();
  const { t } = useTranslate();
  const [sheets] = useCollectionData(useMemo(() => (open ? collection(firestore, "player-personal") : null), [open]), { idField: "id" });
  const party = enc.party || [];
  // Só dá para entregar a quem está em um grupo em que você é mestre.
  const heroes = party.map((m) => ({ ...m, group: groups.find((g) => g.id === m.groupId && g.isOwner) })).map((m) => ({ ...m, pc: m.group?.characters?.find((c) => c.id === m.id) })).filter((m) => m.pc);
  const level = Math.max(5, ...heroes.map((m) => Number(m.pc.lvl) || 5));
  const r = reward(level, Math.max(2, heroes.length));
  const fallen = npcs.filter((n) => n.id && n.combatStats.currentHp <= 0 && !hasNextPhase(n));
  const standing = npcs.filter((n) => n.id && (n.combatStats.currentHp > 0 || hasNextPhase(n)));
  const bonus = 5 - (enc.round || 1); // regra opcional Blitz
  const [budget, setBudget] = useState("");
  const [items, setItems] = useState([]); // { it, to }
  const [zenit, setZenit] = useState("");
  const paid = useRef(new Set()); // quem já recebeu os zênites desta leva, se a entrega cair no meio
  const [scene, setScene] = useState(true);
  const [end, setEnd] = useState(true);
  const [fast, setFast] = useState(false);
  const [busy, setBusy] = useState(false);
  // Resumo em texto: vai para o diário da mesa e, se o mestre quiser, para a tela dos jogadores.
  const tableId = enc.live?.groupId || heroes[0]?.groupId || null;
  const rounds = enc.round || 1;
  const nameOf = (m) => m.pc?.name || groups.flatMap((g) => g.characters || []).find((c) => c.id === m.id)?.name || "Personagem";
  const recap = [
    `${rounds} ${rounds === 1 ? "rodada" : "rodadas"}.`,
    fallen.length ? `Caíram: ${fallen.map(npcLabel).join(", ")}.` : "",
    standing.length ? `De pé: ${standing.map(npcLabel).join(", ")}.` : "",
    ...party.filter((m) => enc.tally?.[m.id]).map((m) => `- ${nameOf(m)}: ${enc.tally[m.id]} de dano causado`),
  ].filter(Boolean).join("\n\n");
  const [saved, setSaved] = useState(false);
  const saveRecap = async () => {
    try {
      await saveEntry(tableId, { kind: "session", title: `Luta: ${enc.name || "combate"}`.slice(0, 120), body: recap });
      setSaved(true);
    } catch (e) {
      toast.error(e.message);
      throw e;
    }
  };
  const showRecap = () =>
    showToTable(tableId, { kind: "summary", name: `Fim da luta: ${enc.name || "combate"}`, by: enc.name || "combate", facts: [["Rodadas", String(rounds)], ["Caídos", `${fallen.length} de ${fallen.length + standing.length}`]], text: recap })
      .then(() => toast("Resumo mostrado aos jogadores", "success"))
      .catch((e) => toast.error(e.message));
  useEffect(() => {
    if (!open) return;
    setSaved(false);
    setBudget(String(r.budget));
    setItems([]);
    setZenit("");
    paid.current.clear();
    setScene(true);
    setEnd(true);
    setFast(blitz && bonus > 0 && !standing.length && fallen.length > 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const suggest = () => {
    const loot = suggestTreasure(POOL, { max: r.max, budget: Number(budget) || 0 }, 2);
    // Cada item para uma pessoa diferente, em ordem sorteada.
    const order = [...heroes].sort(() => Math.random() - 0.5);
    setItems(loot.items.map((it, i) => ({ it, to: order[i % order.length]?.id || "" })));
    setZenit(String(loot.zenit));
  };
  const each = heroes.length ? Math.floor((Number(zenit) || 0) / heroes.length) : 0;
  const ready = items.filter((x) => x.to);
  const groupIds = [...new Set(heroes.map((m) => m.groupId))];
  const deliver = async () => {
    setBusy(true);
    const left = [];
    let sent = 0;
    try {
      for (const x of items) {
        const m = heroes.find((h) => h.id === x.to);
        if (!m) {
          left.push(x);
          continue;
        }
        await giveReward(m.groupId, m.id, x.it.kind, { item: toSheetItem(x.it) });
        sent++;
        setItems((v) => v.filter((y) => y !== x)); // o que já foi não vai de novo se algo falhar
      }
      if (each) {
        for (const m of heroes) {
          if (paid.current.has(m.id)) continue;
          await giveReward(m.groupId, m.id, "zenit", { amount: each });
          paid.current.add(m.id);
        }
        paid.current.clear();
        sent++;
        setZenit("");
      }
      setItems(left);
      if (sent) toast.success("Recompensas entregues. Cada um recebe ao abrir a ficha.");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const finish = async () => {
    setBusy(true);
    try {
      if (scene) for (const gid of groupIds) await markMoment(gid, "scene");
      if (blitz && fast && bonus > 0) onBlitz(bonus);
      if (end && onEndLive) await onEndLive();
      if (scene && groupIds.length) toast.success("Fim da cena marcado para a mesa");
      if (fallen.length && !standing.length) confetti(); // vitória: todos os adversários caíram
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[92vh] flex-col gap-4 overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Resumo da luta</DialogTitle>
          <DialogDescription>{enc.round || 1} {(enc.round || 1) === 1 ? "rodada" : "rodadas"} · {fallen.length} de {fallen.length + standing.length} NPCs caídos</DialogDescription>
        </DialogHeader>

        {npcs.some((n) => n.id) && (
          <div className="flex flex-wrap gap-1.5 text-xs">
            {fallen.map((n) => <span key={n.combatId} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-1 text-muted-foreground"><Skull className="size-3" /> {npcLabel(n)}</span>)}
            {standing.map((n) => <span key={n.combatId} className="rounded-md border px-1.5 py-1">{npcLabel(n)} <span className="tabular-nums text-muted-foreground">{n.combatStats.currentHp} PV</span></span>)}
          </div>
        )}

        {party.length > 0 && (
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-sm font-semibold">Personagens</h3>
              <button type="button" onClick={() => (onReset(), toast("Contagem recomeçada"))} className="inline-flex min-h-8 items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><RotateCcw className="size-3" /> Zerar contagem</button>
            </div>
            <ul className="m-0 divide-y p-0">{party.map((m) => <Hero key={m.id} member={m} state={states?.[m.id]} dealt={enc.tally?.[m.id] || 0} />)}</ul>
          </section>
        )}

        {tableId && (
          <div className="flex flex-wrap justify-end gap-2">
            <StatefulButton size="sm" variant="outline" disabled={saved} onClick={saveRecap} busy="Salvando…" done="Salvo no diário"><BookOpen /> {saved ? "Salvo no diário" : "Salvar no diário"}</StatefulButton>
            {enc.live && <Button size="sm" variant="outline" onClick={showRecap}><Megaphone /> Mostrar aos jogadores</Button>}
          </div>
        )}

        {heroes.length > 0 ? (
          <section className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-3">
            <div>
              <h3 className="m-0 text-sm font-semibold">Recompensas</h3>
              <p className="m-0 text-xs text-muted-foreground">O livro sugere {r.budget} z por sessão para este grupo, com itens de até {r.max === Infinity ? "qualquer valor" : `${r.max} z`}. Use menos se houver outros tesouros na sessão.</p>
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-xs text-muted-foreground">Valor total<Input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value.replace(/\D/g, "").slice(0, 6))} className="w-28 tabular-nums" /></label>
              <Button variant="outline" onClick={suggest}><Dices /> {items.length ? "Sugerir outro" : "Sugerir tesouro"}</Button>
            </div>
            {items.map((x, i) => (
              <div key={x.it.id} className="flex flex-col gap-2 rounded-xl border bg-background p-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1 text-sm">
                  <p className="m-0 break-words font-semibold">{x.it.name} <span className="text-xs font-normal text-muted-foreground">{RARE_KINDS[x.it.kind]} · {x.it.cost} z</span></p>
                  <p className="m-0 line-clamp-2 text-xs text-muted-foreground">{x.it.quality.replace(/\*\*/g, "")}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <NativeSelect value={x.to} onChange={(to) => setItems((v) => v.map((y, j) => (j === i ? { ...y, to } : y)))}>
                    <option value="">Ninguém ainda</option>
                    {heroes.map((m) => <option key={m.id} value={m.id}>{m.pc.name}</option>)}
                  </NativeSelect>
                  <Button size="icon-sm" variant="ghost" aria-label={`Tirar ${x.it.name}`} onClick={() => setItems((v) => v.filter((_, j) => j !== i))}><Trash2 /></Button>
                </div>
              </div>
            ))}
            <label className="flex flex-wrap items-center gap-2 text-sm">
              <Coins className="size-4 text-amber-500" /> Zênites para dividir
              <Input inputMode="numeric" value={zenit} placeholder="0" onChange={(e) => setZenit(e.target.value.replace(/\D/g, "").slice(0, 7))} className="w-28 tabular-nums" />
              {each > 0 && <span className="text-xs text-muted-foreground"><b className="text-foreground">{each} z</b> para cada um{Number(zenit) % heroes.length ? `, sobram ${Number(zenit) % heroes.length}` : ""}</span>}
            </label>
            <Button className="aq-shimmer self-end" disabled={busy || (!ready.length && !each)} onClick={deliver}><Gift /> {busy ? "Entregando…" : "Entregar"}</Button>
          </section>
        ) : (
          <p className="m-0 rounded-xl border border-dashed px-4 py-4 text-center text-xs text-muted-foreground">Para entregar recompensas, adicione à luta personagens de uma mesa em que você é o mestre.</p>
        )}

        {heroes.length > 0 && (
          <div className="flex flex-col gap-2 border-t pt-3">
            <Toggle checked={scene} onChange={setScene} label="Marcar fim da cena nas fichas da mesa" />
            {scene && <MomentInfo people={heroes.flatMap((m) => { const c = (sheets || []).find((x) => x.id === m.id); return c ? [{ id: c.id, name: c.name, sections: momentDetails(c, "scene", { t, effects: (m.group.effects || []).filter((e) => e.targetId === c.id) }) }] : []; })} />}
            {blitz && bonus > 0 && <Toggle checked={fast} onChange={setFast} label={`Blitz: todos os inimigos caíram ou fugiram (+${bonus} EXP para cada um no fim da sessão)`} />}
            {onEndLive && <Toggle checked={end} onChange={setEnd} label="Encerrar o combate para a mesa" />}
            <Button className="self-end" disabled={busy || (!scene && !(end && onEndLive) && !(blitz && fast && bonus > 0))} onClick={finish}>Concluir luta</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
