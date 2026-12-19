import React, { useEffect, useState } from "react";
import { Check, PawPrint, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { doc, getDoc, updateDoc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { sendHit } from "@local-db/battles";
import { NPC_STATUS, beats, npcDefenses } from "../../libs/combat";
import { companionHit, companionOf, companionState } from "../../libs/companion";
import { DAMAGE_TYPES } from "../../libs/damageTypes";
import { derivePlayer } from "../../libs/playerDerived";
import { NativeSelect } from "../npc/forms/NpcBasicsForm";
import { Segmented } from "../player/equipment/GearEditor";
import { TypeIcon } from "../player/stats/types";

const PET = ":pet"; // sufixo do alvo que é o companheiro do personagem
/** Companheiro do Andarilho como alvo: o golpe entra direto na ficha do dono. */
function PetTarget({ sheet, preset, on, onToggle }) {
  const pet = companionOf(sheet);
  if (!pet?.on || pet.hp <= 0) return null;
  const d = npcDefenses(pet.npc);
  const hit = preset?.total != null && beats(preset, preset.vs === "mdef" ? d.mdef : d.def);
  return (
    <button type="button" aria-pressed={on} onClick={onToggle} className={cn("ml-6 flex min-h-11 items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
      <PawPrint className="size-5 shrink-0 text-emerald-600" />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold leading-tight">{pet.npc.name}{pet.guard && <span className="font-normal text-muted-foreground"> (guardando)</span>}</span>
        <span className="block text-xs tabular-nums text-muted-foreground">{pet.hp} PV · DEF {d.def} · DEF M {d.mdef}</span>
      </span>
      {preset?.total != null && <span className={cn("shrink-0 text-xs font-semibold", hit ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{hit ? "acerta" : "erra"}</span>}
      {on && <Check className="size-4 shrink-0 text-primary" />}
    </button>
  );
}

function Target({ id, state, preset, on, onToggle, petOn, onPet }) {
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
    <>
    <button type="button" aria-pressed={on} onClick={onToggle} className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-xl border px-2.5 py-1.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
      <span className="size-8 shrink-0 rounded-lg bg-muted bg-cover bg-center" style={pc.info?.imgurl ? { backgroundImage: `url("${pc.info.imgurl}")` } : undefined} />
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold leading-tight">{pc.name}</span>
        <span className="block text-xs tabular-nums text-muted-foreground">{hp} PV · DEF {d.def.value} · DEF M {d.mdef.value}</span>
      </span>
      {rolled && <span className={cn("shrink-0 text-xs font-semibold", hit ? "text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>{hit ? "acerta" : "erra"}</span>}
      {on && <Check className="size-4 shrink-0 text-primary" />}
    </button>
    <PetTarget sheet={sheet} preset={preset} on={petOn} onToggle={onPet} />
    </>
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
    setF({ ...FRESH, amount: p?.damage != null ? String(p.damage) : "", type: p?.type || "", ids: target.id ? [target.id] : p?.ids?.length ? p.ids.filter((x) => party.some((m) => x === m.id || x === m.id + PET)) : party.length === 1 ? [party[0].id] : [] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  const set = (patch) => setF((s) => ({ ...s, ...patch }));
  const flip = (key, v) => set({ [key]: f[key].includes(v) ? f[key].filter((x) => x !== v) : [...f[key], v] });
  const amount = Number(f.amount) || 0;
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const people = f.ids.filter((x) => !x.endsWith(PET));
      const told = [];
      if (people.length) await sendHit(groupId, { charIds: people, mode: f.mode, amount, type: f.mode === "damage" ? f.type || undefined : undefined, conds: f.conds, from: last?.preset?.from });
      if (people.length) told.push("Enviado. O jogador aceita na tela dele.");
      for (const x of f.ids.filter((y) => y.endsWith(PET))) {
        const ref = doc(firestore, "player-personal", x.slice(0, -PET.length));
        const sheet = (await getDoc(ref)).data();
        const pet = companionOf(sheet);
        if (!pet) continue;
        const r = companionHit(pet, { mode: f.mode, amount, type: f.type, conds: f.conds });
        await updateDoc(ref, { companionCombat: companionState(sheet, r.patch) });
        told.push(amount ? `${pet.npc.name}: ${r.before} → ${r.after} ${r.pool === "hp" ? "PV" : "PM"}.` : `${pet.npc.name} recebeu a condição.`);
      }
      toast.success(told.join(" "));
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
          <div className="flex flex-col gap-1.5">{party.map((m) => <Target key={m.id} id={m.id} state={states?.[m.id]} preset={last?.preset} on={f.ids.includes(m.id)} onToggle={() => flip("ids", m.id)} petOn={f.ids.includes(m.id + PET)} onPet={() => flip("ids", m.id + PET)} />)}</div>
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
