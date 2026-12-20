import React, { useMemo, useState } from "react";
import { Check, PawPrint, Plus, TriangleAlert } from "lucide-react";
import NpcCreateDialog from "../../npc/NpcCreateDialog";
import { toast } from "@/components/shell/toast";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { addDoc, collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { companionIssues, companionPerks, isCompanionSkill } from "../../../libs/companion";
import { useTranslate } from "../../../translation/translate";

/** Avisos de regra do Companheiro Fiel. Não impedem nada: a mesa pode ter combinado diferente. */
export function CompanionIssues({ npc, player }) {
  const list = companionIssues(npc, companionPerks(player), Number(player?.lvl) || 5);
  if (!list.length) return null;
  return (
    <ul className="m-0 mt-1 space-y-0.5 p-0 text-xs text-amber-700 dark:text-amber-300">
      {list.map((x) => <li key={x} className="flex list-none items-start gap-1"><TriangleAlert className="mt-px size-3.5 shrink-0" /> {x}</li>)}
    </ul>
  );
}

function List({ player, current, onPick, onClose, onCreate }) {
  const { t } = useTranslate();
  const [user] = useAuthState(auth);
  const [npcs, loading] = useCollectionData(useMemo(() => (user ? query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)) : null), [user]), { idField: "id" });
  const [q, setQ] = useState("");
  // Os de patente Companheiro vêm primeiro; qualquer outro NPC seu também serve.
  const other = (n) => Number(n.rank !== "companion");
  const all = (npcs || []).slice().sort((a, b) => other(a) - other(b) || (a.name || "").localeCompare(b.name || "", "pt-BR"));
  const list = all.filter((n) => (n.name || "").toLowerCase().includes(q.trim().toLowerCase()));
  const [picked, setPicked] = useState(current?.id || null);
  const chosen = all.find((n) => n.id === picked);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Companheiro Fiel</DialogTitle>
        <DialogDescription>Construto, elemental, fera ou planta de nível 5, com até dois ataques básicos. Livro Básico, p. 177.</DialogDescription>
      </DialogHeader>
      {all.length > 6 && <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar nos seus NPCs" aria-label="Buscar nos seus NPCs" />}
      {list.length ? (
        <ul className="m-0 flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto p-0.5">
          {list.map((n, i) => {
            const on = picked === n.id;
            return (
              <li key={n.id} className="list-none">
                {other(n) > 0 && (i === 0 || !other(list[i - 1])) && <p className="m-0 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">Outros NPCs seus</p>}
                <button type="button" aria-pressed={on} onClick={() => setPicked(n.id)} className={cn("flex min-h-14 w-full items-center gap-3 rounded-xl border p-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                  {n.imgurl ? <span className="size-11 shrink-0 rounded-lg bg-cover bg-center" style={{ backgroundImage: `url("${n.imgurl}")` }} /> : <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-muted text-muted-foreground"><PawPrint className="size-5" /></span>}
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-sm font-semibold">{n.name || "Sem nome"}</span>
                    <span className="block text-xs text-muted-foreground">{[t(n.species || ""), `Nv ${n.lvl}`].filter(Boolean).join(" · ")}</span>
                    <CompanionIssues npc={n} player={player} />
                  </span>
                  {on && <Check className="size-4 shrink-0 text-primary" />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="m-0 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{loading ? "Carregando…" : q ? "Nenhum NPC com esse nome." : "Você ainda não tem NPCs. Crie o companheiro aqui mesmo."}</p>
      )}
      <p className="m-0 text-xs text-muted-foreground">O que você mudar nele em NPC's chega à ficha sozinho.</p>
      <DialogFooter>
        <Button variant="outline" className="sm:mr-auto" onClick={onCreate}><Plus /> Criar companheiro</Button>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button disabled={!chosen} onClick={() => (onPick(chosen), onClose())}>Escolher</Button>
      </DialogFooter>
    </>
  );
}

/** Escolha do Companheiro Fiel entre os NPCs com a patente Companheiro. */
export default function SelectCompanionModal({ open, onClose, ...rest }) {
  const [creating, setCreating] = useState(false);
  const [user] = useAuthState(auth);
  const skill = (rest.player?.classes || []).flatMap((c) => c.skills || []).find(isCompanionSkill);
  const create = async (data) => {
    const npc = { ...data, uid: user.uid };
    const { id } = await addDoc(collection(firestore, "npc-personal"), npc);
    rest.onPick({ ...npc, id });
    toast("Companheiro criado. Os ataques dele você adiciona em NPC's.", "success");
    onClose();
  };
  if (open && creating) return <NpcCreateDialog open onOpenChange={(v) => !v && setCreating(false)} onCreate={create} companion={{ level: Number(skill?.currentLvl) || 1, pcLevel: Number(rest.player?.lvl) || 5 }} />;
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-md">{open && <List onClose={onClose} onCreate={() => setCreating(true)} {...rest} />}</DialogContent>
    </Dialog>
  );
}
