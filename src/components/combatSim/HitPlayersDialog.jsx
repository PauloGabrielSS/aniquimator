import React, { useEffect, useState } from "react";
import { Check, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { sendHit } from "@local-db/battles";
import { NPC_STATUS, beats } from "../../libs/combat";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { derivePlayer } from "../../libs/playerDerived";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { TypeIcon } from "../player/stats/types";

function Target({ id, state, preset, on, onToggle }) {
  const [sheet] = useDocumentData(doc(firestore, "player-personal", id), { idField: "id" });
  if (!sheet) return null;
  // O estado do combate chega antes da ficha: PV e condições (que mudam a Defesa) vêm dele.
  const conds = state && Object.fromEntries(NPC_STATUS.map(([k]) => [k.toLowerCase(), !!state.c?.includes(k.toLowerCase())]));
  const pc = { ...sheet, statuses: { ...sheet.statuses, ...conds } };
  const hp = state?.v?.hp?.[0] ?? sheet.stats?.hp?.current ?? 0;
  const d = derivePlayer(pc);
  const defense = preset?.vs === "mdef" ? d.mdef.value : d.def.value;
  const rolled = preset?.total != null;
  const hit = rolled && beats(preset, defense);
  return (
    <button type="button" aria-pressed={on} onClick={onToggle} className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
      <span className="size-8 shrink-0 rounded-lg bg-muted bg-cover bg-center" style={pc.info?.imgurl ? { backgroundImage: `url("${pc.info.imgurl}")` } : undefined} />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold leading-tight">{pc.name}</span>
        <span className="block text-xs tabular-nums text-muted-foreground">{hp} PV · DEF {d.def.value} · DEF M {d.mdef.value}</span>
      </span>
      {rolled && <span className={cn("shrink-0 text-xs font-semibold", hit ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{hit ? "acerta" : "erra"}</span>}
      {on && <Check className="size-4 shrink-0 text-primary" />}
    </button>
  );
}

const FRESH = { mode: "damage", amount: "", type: "", conds: [], ids: [] };

/** O mestre manda dano, cura ou condição; cada jogador aceita no aparelho dele. */
export default function HitPlayersDialog({ target, onClose, party, groupId, states }) {
  const [f, setF] = useState(FRESH);
  const [last, setLast] = useState(target);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!target) return;
    setLast(target);
    const p = target.preset;
    setF({ ...FRESH, amount: p?.damage != null ? String(p.damage) : "", type: p?.type || "", ids: target.id ? [target.id] : p?.ids?.length ? party.filter((m) => p.ids.includes(m.id)).map((m) => m.id) : party.length === 1 ? [party[0].id] : [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const flip = (key, v) => set({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] });
  const amount = Number(f.amount) || 0;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await sendHit(groupId, { charIds: f.ids, mode: f.mode, amount, type: f.mode === "damage" ? f.type || undefined : undefined, conds: f.conds, from: last?.preset?.from });
      toast.success("Enviado. O jogador aceita na tela dele.");
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-md">
        <form onSubmit={submit} className="flex flex-col gap-4">
          <DialogHeader>
            <DialogTitle>{last?.preset?.from || "Dano, cura ou condição"}</DialogTitle>
            <DialogDescription>{last?.preset?.total != null ? `Teste ${last.preset.total} contra ${last.preset.vs === "mdef" ? "Defesa Mágica" : "Defesa"}. Escolha quem foi alvo.` : "As afinidades do personagem entram na conta quando o jogador aceita."}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-1.5">{party.map((m) => <Target key={m.id} id={m.id} state={states?.[m.id]} preset={last?.preset} on={f.ids.includes(m.id)} onToggle={() => flip("ids", m.id)} />)}</div>
          <Segmented value={f.mode} onChange={(mode) => set({ mode })} options={[["damage", "Dano"], ["heal", "Curar PV"], ["mploss", "Tirar PM"], ["mpgain", "Dar PM"]]} />
          <div className="grid grid-cols-2 gap-2">
            <Input autoFocus inputMode="numeric" aria-label="Valor" placeholder="0" value={f.amount} onChange={(e) => set({ amount: e.target.value.replace(/\D/g, "").slice(0, 4) })} className="h-11 text-center !text-xl font-bold tabular-nums" />
            {f.mode === "damage" && (
              <div className="flex items-center gap-2">
                {f.type && <TypeIcon type={f.type} />}
                <NativeSelect value={f.type} onChange={(type) => set({ type })}>
                  <option value="">Sem tipo</option>
                  {DAMAGE_TYPES.map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}
                </NativeSelect>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <p className="m-0 text-xs font-medium text-muted-foreground">Condições (opcional)</p>
            <div className="flex flex-wrap gap-1.5">
              {NPC_STATUS.map(([k, name]) => {
                const key = k.toLowerCase();
                const on = f.conds.includes(key);
                return <button key={key} type="button" aria-pressed={on} onClick={() => flip("conds", key)} className={cn("min-h-9 rounded-lg border px-2.5 text-xs font-medium", on ? "border-rose-500/60 bg-rose-500/10 text-rose-700 dark:text-rose-300" : "text-muted-foreground hover:bg-muted")}>{name}</button>;
              })}
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy || !f.ids.length || (!amount && !f.conds.length)}><Send /> {busy ? "Enviando…" : "Enviar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
