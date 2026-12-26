import React, { useEffect, useState } from "react";
import { sparks } from "@/lib/buttonFx";
import { Check, Droplet, Heart, HeartPulse, ShieldHalf, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { damageAfterAffinity, npcLabel } from "../../libs/combat";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { calcHP, calcMP } from "../../libs/npcs";
import { Toggle } from "../player/equipment/GearEditor";
import { TypeIcon } from "../player/stats/types";
import AmountField from "../shell/AmountField";

const AFF = { vu: "VU", rs: "RS", im: "IM", ab: "AB" };
const AFF_CLS = { vu: "bg-rose-600 text-white", rs: "bg-sky-700 text-white", im: "bg-violet-600 text-white", ab: "bg-emerald-700 text-white" };
const FRESH = { amount: "", type: "", guard: false, ignoreResistance: false, ignoreImmunity: false };

/** Outros NPCs que recebem o mesmo golpe, cada um com a sua conta. */
function Others({ npcs, picked, onToggle, guards, onGuard, results, canGuard, areas = [] }) {
  const all = npcs.length > 0 && npcs.every((n) => picked.includes(n.combatId));
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <p className="m-0 text-xs font-medium text-muted-foreground">Também em</p>
        <span className="flex flex-wrap items-center justify-end gap-x-3">
          {/* Dano em área: marca de uma vez quem está na mesma zona ou no mesmo grupo do alvo. */}
          {areas.map((a) => {
            const ids = a.ids.filter((id) => npcs.some((n) => n.combatId === id));
            if (!ids.length) return null;
            const on = ids.every((id) => picked.includes(id));
            return (
              <button key={a.label} type="button" aria-pressed={on} className="min-h-8 text-xs font-medium text-primary hover:underline" onClick={() => ids.forEach((id) => picked.includes(id) === on && onToggle(id))}>
                {a.label} ({ids.length})
              </button>
            );
          })}
          <button type="button" className="min-h-8 text-xs font-medium text-primary hover:underline" onClick={() => npcs.forEach((n) => picked.includes(n.combatId) === all && onToggle(n.combatId))}>{all ? "Nenhum" : "Todos"}</button>
        </span>
      </div>
      <ul className="m-0 flex max-h-52 flex-col gap-1 overflow-y-auto p-0">
        {npcs.map((n) => {
          const on = picked.includes(n.combatId);
          const r = results[n.combatId];
          return (
            <li key={n.combatId} className={cn("flex list-none items-center gap-1.5 rounded-lg border pr-1.5", on && "border-primary/50 bg-primary/5")}>
              <button type="button" aria-pressed={on} onClick={() => onToggle(n.combatId)} className="flex min-h-10 min-w-0 flex-1 items-center gap-2 px-2.5 text-left text-sm">
                <span className={cn("grid size-4 shrink-0 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>{on && <Check className="size-3" />}</span>
                <span className="min-w-0 flex-1 break-words leading-tight">{npcLabel(n)}</span>
                {on && r && <span className="shrink-0 text-xs tabular-nums"><b className={cn(r.delta < 0 ? "text-rose-700 dark:text-rose-400" : r.delta > 0 && "text-emerald-700 dark:text-emerald-400")}>{r.delta > 0 ? "+" : r.delta < 0 ? "−" : ""}{Math.abs(r.delta)}</b> → {r.after}</span>}
              </button>
              {on && canGuard && (
                <button type="button" aria-pressed={guards.includes(n.combatId)} title="Está guardando" aria-label={`${n.name} está guardando`} onClick={() => onGuard(n.combatId)} className={cn("grid size-8 shrink-0 place-items-center rounded-md", guards.includes(n.combatId) ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}><ShieldHalf className="size-4" /></button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Causar dano ou curar PV; gastar ou recuperar PM. target = { npc, stat: "HP" | "MP", many? }.
 * `npcs` são os outros do encontro, que podem receber o mesmo golpe.
 */
export default function DamageHealDialog({ target, onClose, onApply, npcs = [], areasOf }) {
  const [f, setF] = useState(FRESH);
  const [heal, setHeal] = useState(false);
  const [picked, setPicked] = useState([]);
  const [guards, setGuards] = useState([]);
  const [last, setLast] = useState(target); // mantém o conteúdo enquanto a janela fecha
  useEffect(() => {
    if (!target) return;
    setLast(target);
    setF(FRESH);
    setHeal(false);
    setPicked([]);
    setGuards([]);
  }, [target]);
  if (!last) return null;
  const { npc, stat } = last;
  const hp = stat === "HP";
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const amount = parseInt(f.amount, 10) || 0;
  const outcome = (n, guard) => {
    const top = n.id ? (hp ? calcHP(n) : calcMP(n)) : 0;
    const from = (hp ? n.combatStats?.currentHp : n.combatStats?.currentMp) ?? top;
    const d = heal ? amount : hp ? -damageAfterAffinity(n, amount, { ...f, guard }) : -amount;
    return { max: top, now: from, delta: d, after: Math.max(0, Math.min(top, from + d)) };
  };
  const { max, now, delta, after } = outcome(npc, f.guard);
  const others = npcs.filter((n) => n.id && n.combatId !== npc.combatId && (heal || !hp || picked.includes(n.combatId) || n.combatStats.currentHp > 0));
  const chosen = others.filter((n) => picked.includes(n.combatId));
  const results = Object.fromEntries(chosen.map((n) => [n.combatId, outcome(n, guards.includes(n.combatId))]));
  const flip = (set) => (id) => set((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  const aff = npc.affinities?.[f.type];
  const submit = (e) => {
    e.preventDefault();
    const type = heal || !hp ? "" : f.type;
    if (amount) onApply([{ npc, stat, delta, type }, ...chosen.map((n) => ({ npc: n, stat, delta: results[n.combatId].delta, type }))]);
    if (amount && heal) sparks(e.nativeEvent?.submitter || null);
    onClose();
  };
  const why = !heal && hp && amount > 0 && -delta !== amount ? (delta > 0 ? "absorve o dano" : aff === "vu" && !f.guard ? "vulnerável, dobro do dano" : aff === "im" ? "imune" : "resistente, metade do dano") : "";
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{hp ? "Pontos de Vida" : "Pontos de Mente"}</DialogTitle>
            <DialogDescription>{npcLabel(npc)}: {now} de {max} {hp ? "PV" : "PM"}</DialogDescription>
          </DialogHeader>
          <div role="radiogroup" aria-label="Operação" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {[[false, hp ? "Dano" : "Gastar", hp ? Swords : Droplet], [true, hp ? "Curar" : "Recuperar", hp ? Heart : HeartPulse]].map(([v, label, Icon]) => (
              <button key={label} type="button" role="radio" aria-checked={heal === v} onClick={() => setHeal(v)} className={cn("flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", heal === v ? (v ? "bg-emerald-600 text-white" : hp ? "bg-rose-600 text-white" : "bg-sky-600 text-white") : "text-muted-foreground hover:text-foreground")}>
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
          <div className="space-y-2">
            <AmountField autoFocus value={f.amount} onChange={(v) => set({ amount: v })} label="Quantidade" className="h-14" inputClassName="text-3xl" />
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 5, 10, 20].map((n) => <Button key={n} type="button" size="sm" variant="outline" onClick={() => set({ amount: String(amount + n) })}>+{n}</Button>)}
              <Button type="button" size="sm" variant="ghost" onClick={() => set({ amount: "" })}>Limpar</Button>
            </div>
          </div>
          {hp && !heal && (
            <>
              <div className="space-y-1.5">
                <p className="m-0 text-xs font-medium text-muted-foreground">Tipo de dano</p>
                <div role="radiogroup" aria-label="Tipo de dano" className="grid grid-cols-5 gap-1.5">
                  {[{ key: "", label: "Nenhum" }, ...DAMAGE_TYPES].map((d) => {
                    const a = npc.affinities?.[d.key];
                    return (
                      <button key={d.key || "none"} type="button" role="radio" aria-checked={f.type === d.key} onClick={() => set({ type: d.key })} className={cn("relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1 text-[0.6875rem] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", f.type === d.key ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                        {d.key ? <TypeIcon type={d.key} /> : <span className="text-base leading-5 text-muted-foreground">—</span>}
                        {d.label}
                        {a && <span className={cn("absolute -right-1 -top-1 rounded px-1 text-[0.5625rem] font-bold", AFF_CLS[a])}>{AFF[a]}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1.5">
                <Toggle checked={f.guard} onChange={(guard) => set({ guard })} label={<span className="inline-flex items-center gap-1.5"><ShieldHalf className="size-3.5" /> Está guardando</span>} />
                {(aff === "rs" || f.guard) && <Toggle checked={f.ignoreResistance} onChange={(ignoreResistance) => set({ ignoreResistance })} label="O dano ignora Resistência" />}
                {aff === "im" && <Toggle checked={f.ignoreImmunity} onChange={(ignoreImmunity) => set({ ignoreImmunity })} label="O dano ignora Imunidade" />}
              </div>
            </>
          )}
          {others.length > 0 && <Others npcs={others} picked={picked} onToggle={flip(setPicked)} guards={guards} onGuard={flip(setGuards)} results={results} canGuard={hp && !heal} areas={areasOf ? areasOf(npc) : []} />}
          <div role="status" className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-3">
            <span className="text-sm text-muted-foreground">{why ? <span className="inline-block first-letter:uppercase">{why}</span> : chosen.length ? npcLabel(npc) : "Vai ficar com"}</span>
            <span className="text-xl font-bold tabular-nums">
              <span className={cn(delta < 0 ? "text-rose-700 dark:text-rose-400" : delta > 0 && "text-emerald-700 dark:text-emerald-400")}>{delta > 0 ? "+" : delta < 0 ? "−" : ""}{Math.abs(delta)}</span>
              <span className="px-1.5 text-sm font-normal text-muted-foreground">→</span>
              {after}
              {hp && after === 0 && now > 0 && <span className="ml-1.5 text-sm text-rose-700 dark:text-rose-400">cai</span>}
            </span>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" data-ripple disabled={!amount}>{chosen.length ? `Aplicar em ${chosen.length + 1}` : "Aplicar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
