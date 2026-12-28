import React, { useState } from "react";
import { Plus, Radio, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { goTo } from "@/lib/appUrl";
import { addDoc, collection, doc, getDoc, setDoc } from "@local-db/firestore";
import { firestore } from "../../firebase";
import { MAX_NPCS, blankEncounter, withNpcs } from "../../libs/encounters";
import { Stepper } from "./forms/NpcBasicsForm";

const when = (e) => new Date(e.updatedAt || 0).getTime() || 0;

function Body({ npc, encounters, uid, onClose }) {
  const list = [...(encounters || [])].sort((a, b) => when(b) - when(a));
  const [to, setTo] = useState(list[0]?.id || "new");
  const [count, setCount] = useState(1);
  const [name, setName] = useState(`Combate com ${npc.name || "NPC"}`);
  const [busy, setBusy] = useState(false);
  const room = MAX_NPCS - (list.find((e) => e.id === to)?.selectedNPCs?.length || 0);
  const n = Math.min(count, Math.max(0, room));
  const send = async () => {
    setBusy(true);
    try {
      let id = to;
      if (to === "new") id = (await addDoc(collection(firestore, "encounters"), withNpcs({ ...blankEncounter(name), uid }, npc, n))).id;
      else {
        // Relê o encontro na hora: ele pode ter mudado em outra aba.
        const ref = doc(firestore, "encounters", to);
        const now = (await getDoc(ref)).data();
        if (!now) throw new Error("Este encontro não existe mais.");
        await setDoc(ref, withNpcs(now, npc, n));
      }
      toast(n === 1 ? `${npc.name || "NPC"} entrou no combate` : `${n} × ${npc.name || "NPC"} no combate`, "success", 8000, { action: { label: "Abrir", run: () => goTo(`/combat-sim/${id}`) } });
      onClose();
    } catch (e) {
      toast.error(e.message);
      setBusy(false);
    }
  };
  const row = (on) => cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left outline-none transition-[background-color,border-color,transform] duration-150 active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-accent");
  return (
    <>
      <div role="radiogroup" aria-label="Encontro" className="-mx-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1 py-0.5">
        {list.map((e) => (
          <button key={e.id} type="button" role="radio" aria-checked={to === e.id} onClick={() => setTo(e.id)} className={row(to === e.id)}>
            <Swords className={cn("size-4 shrink-0", to === e.id ? "text-primary" : "text-muted-foreground")} />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-sm font-medium">{e.name || "Combate"}</span>
              <span className="text-xs tabular-nums text-muted-foreground">Rodada {e.round || 1} · {e.selectedNPCs?.length || 0} NPCs</span>
            </span>
            {e.live && <span className="inline-flex shrink-0 items-center gap-1 text-[0.6875rem] font-semibold text-emerald-700 dark:text-emerald-400"><Radio className="size-3" /> aberto para a mesa</span>}
          </button>
        ))}
        <button type="button" role="radio" aria-checked={to === "new"} onClick={() => setTo("new")} className={cn(row(to === "new"), "border-dashed")}>
          <Plus className="size-4 shrink-0 text-muted-foreground" /> <span className="text-sm font-medium">Encontro novo</span>
        </button>
        {to === "new" && <Input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} aria-label="Nome do encontro novo" placeholder="Nome do encontro" />}
      </div>
      {list.find((e) => e.id === to)?.live && <p className="m-0 text-xs text-muted-foreground">A mesa está vendo este combate: ele entra escondido, e você revela quando quiser.</p>}
      <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
        <label className="flex items-center gap-2 text-sm">Quantos <Stepper label="quantos" value={count} min={1} max={Math.max(1, Math.min(10, room))} onChange={setCount} className="w-28" /></label>
        <Button disabled={busy || n < 1 || (to === "new" && !name.trim())} onClick={send}><Swords /> {n < 1 ? "Encontro cheio" : busy ? "Levando…" : "Levar"}</Button>
      </DialogFooter>
    </>
  );
}

/** Pôr o NPC num encontro da pessoa, ou num novo, sem sair da lista. */
export default function SendToCombat({ npc, encounters, uid, onClose }) {
  return (
    <Dialog open={!!npc} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex max-h-[85vh] flex-col gap-3 sm:max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Levar {npc?.name || "NPC"} para o combate</DialogTitle>
          <DialogDescription>Escolha o encontro e quantos entram.</DialogDescription>
        </DialogHeader>
        {npc && <Body key={npc.id} npc={npc} encounters={encounters} uid={uid} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
}
