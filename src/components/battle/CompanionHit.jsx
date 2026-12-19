import React, { useState } from "react";
import { HeartPulse, ShieldHalf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { companionHit } from "../../libs/companion";
import { npcDefenses } from "../../libs/combat";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { AFFINITY } from "../player/playerSheet/CharacterOverview";
import { TypeIcon } from "../player/stats/types";

/** Dano, cura ou PM do companheiro, com as afinidades e a guarda dele na conta. */
export default function CompanionHit({ c, onApply, className }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ mode: "damage", amount: "", type: "", guard: false });
  const set = (p) => setF((v) => ({ ...v, ...p }));
  const r = companionHit(c, f);
  const aff = f.mode === "damage" && c.npc.affinities?.[f.type];
  const d = npcDefenses(c.npc);
  const unit = r.pool === "hp" ? "PV" : "PM";
  const start = () => {
    setF({ mode: "damage", amount: "", type: "", guard: !!c.guard });
    setOpen(true);
  };
  const submit = (e) => {
    e.preventDefault();
    e.stopPropagation();
    onApply(f);
    setOpen(false);
  };
  return (
    <span className={cn("inline-flex", className)} onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
      <Button type="button" size="sm" variant="outline" aria-label={`Dano ou cura em ${c.npc.name}`} onClick={start}><HeartPulse /> Dano ou cura</Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw sm:max-w-sm">
          <form onSubmit={submit} className="flex flex-col gap-3">
            <DialogHeader>
              <DialogTitle>{c.npc.name}</DialogTitle>
              <DialogDescription>Defesa {d.def} · Defesa Mágica {d.mdef}. As afinidades dele entram na conta.</DialogDescription>
            </DialogHeader>
            <Segmented value={f.mode} onChange={(mode) => set({ mode })} options={[["damage", "Dano"], ["heal", "Curar"], ["mploss", "Tirar PM"], ["mpgain", "Dar PM"]]} />
            <div className="grid grid-cols-2 gap-2">
              <Input autoFocus inputMode="numeric" aria-label="Valor" placeholder="0" value={f.amount} onChange={(e) => set({ amount: e.target.value.replace(/\D/g, "").slice(0, 4) })} className="h-11 text-center !text-xl font-bold tabular-nums" />
              {f.mode === "damage" && (
                <span className="flex items-center gap-2">
                  {f.type && <TypeIcon type={f.type} />}
                  <NativeSelect value={f.type} aria-label="Tipo de dano" onChange={(type) => set({ type })}>
                    <option value="">Sem tipo</option>
                    {DAMAGE_TYPES.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
                  </NativeSelect>
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {f.mode === "damage" && <button type="button" aria-pressed={f.guard} onClick={() => set({ guard: !f.guard })} className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium", f.guard ? "border-primary bg-primary/12" : "text-muted-foreground hover:bg-muted")}><ShieldHalf className="size-3.5" /> Está guardando</button>}
              {AFFINITY[aff] && <span className={cn("rounded-md px-1.5 py-0.5 text-xs font-semibold", AFFINITY[aff].tone)}>{AFFINITY[aff].name}</span>}
              <span className="ml-auto font-bold tabular-nums">{r.before} → <span className={cn(r.after < r.before ? "text-rose-600 dark:text-rose-400" : r.after > r.before && "text-emerald-600 dark:text-emerald-400")}>{r.after}</span> <span className="text-xs font-normal text-muted-foreground">{unit}</span></span>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>Cancelar</Button>
              <Button type="submit" disabled={!Number(f.amount)}>Aplicar</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </span>
  );
}
