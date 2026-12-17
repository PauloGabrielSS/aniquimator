import React, { useEffect, useState } from "react";
import { Droplet, Heart, HeartPulse, ShieldHalf, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { damageAfterAffinity, npcLabel } from "../../libs/combat";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { calcHP, calcMP } from "../../libs/npcs";
import { Toggle } from "../player/equipment/GearEditor";
import { TypeIcon } from "../player/stats/types";

const AFF = { vu: "VU", rs: "RS", im: "IM", ab: "AB" };
const AFF_CLS = { vu: "bg-rose-500 text-white", rs: "bg-sky-500 text-white", im: "bg-violet-500 text-white", ab: "bg-emerald-500 text-white" };
const FRESH = { amount: "", type: "", guard: false, ignoreResistance: false, ignoreImmunity: false };

/** Causar dano ou curar PV; gastar ou recuperar PM. target = { npc, stat: "HP" | "MP" }. */
export default function DamageHealDialog({ target, onClose, onApply }) {
  const [f, setF] = useState(FRESH);
  const [heal, setHeal] = useState(false);
  const [last, setLast] = useState(target); // mantém o conteúdo enquanto a janela fecha
  useEffect(() => {
    if (!target) return;
    setLast(target);
    setF(FRESH);
    setHeal(false);
  }, [target]);
  if (!last) return null;
  const { npc, stat } = last;
  const hp = stat === "HP";
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const max = npc.id ? (hp ? calcHP(npc) : calcMP(npc)) : 0;
  const now = (hp ? npc.combatStats?.currentHp : npc.combatStats?.currentMp) ?? max;
  const amount = parseInt(f.amount, 10) || 0;
  const delta = heal ? amount : hp ? -damageAfterAffinity(npc, amount, f) : -amount;
  const after = Math.max(0, Math.min(max, now + delta));
  const aff = npc.affinities?.[f.type];
  const submit = (e) => {
    e.preventDefault();
    if (amount) onApply({ npc, stat, delta, type: heal || !hp ? "" : f.type });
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
            <Input autoFocus inputMode="numeric" value={f.amount} onChange={(e) => set({ amount: e.target.value.replace(/\D/g, "").slice(0, 4) })} aria-label="Quantidade" placeholder="0" className="h-14 text-center !text-3xl font-bold tabular-nums" />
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
                      <button key={d.key || "none"} type="button" role="radio" aria-checked={f.type === d.key} onClick={() => set({ type: d.key })} className={cn("relative flex min-h-12 flex-col items-center justify-center gap-0.5 rounded-xl border px-0.5 py-1 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", f.type === d.key ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                        {d.key ? <TypeIcon type={d.key} /> : <span className="text-base leading-5 text-muted-foreground">—</span>}
                        {d.label}
                        {a && <span className={cn("absolute -right-1 -top-1 rounded px-1 text-[9px] font-bold", AFF_CLS[a])}>{AFF[a]}</span>}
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
          <div role="status" className="flex items-center justify-between gap-3 rounded-xl border bg-muted/40 px-4 py-3">
            <span className="text-sm text-muted-foreground">{why ? <span className="inline-block first-letter:uppercase">{why}</span> : "Vai ficar com"}</span>
            <span className="text-xl font-bold tabular-nums">
              <span className={cn(delta < 0 ? "text-rose-600 dark:text-rose-400" : delta > 0 && "text-emerald-600 dark:text-emerald-400")}>{delta > 0 ? "+" : delta < 0 ? "−" : ""}{Math.abs(delta)}</span>
              <span className="px-1.5 text-sm font-normal text-muted-foreground">→</span>
              {after}
              {hp && after === 0 && now > 0 && <span className="ml-1.5 text-sm text-rose-600 dark:text-rose-400">cai</span>}
            </span>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={!amount}>Aplicar</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
