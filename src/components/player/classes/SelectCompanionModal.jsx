import React, { useMemo, useState } from "react";
import { Check, PawPrint, Plus, TriangleAlert } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { companionIssues, companionPerks } from "../../../libs/companion";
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

function List({ player, current, onPick, onClose }) {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const [user] = useAuthState(auth);
  const [npcs, loading] = useCollectionData(useMemo(() => (user ? query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)) : null), [user]), { idField: "id" });
  const list = (npcs || []).filter((n) => n.rank === "companion").sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"));
  const [picked, setPicked] = useState(current?.id || null);
  const chosen = list.find((n) => n.id === picked);
  return (
    <>
      <DialogHeader>
        <DialogTitle>Companheiro Fiel</DialogTitle>
        <DialogDescription>Construto, elemental, fera ou planta de nível 5, com até dois ataques básicos. Livro Básico, p. 177.</DialogDescription>
      </DialogHeader>
      {list.length ? (
        <ul className="m-0 flex max-h-[50vh] flex-col gap-1.5 overflow-y-auto p-0.5">
          {list.map((n) => {
            const on = picked === n.id;
            return (
              <li key={n.id} className="list-none">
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
        <p className="m-0 rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">{loading ? "Carregando…" : "Nenhum companheiro ainda. Crie um NPC e escolha a patente Companheiro."}</p>
      )}
      <p className="m-0 text-xs text-muted-foreground">O que você mudar nele em NPC's chega à ficha sozinho.</p>
      <DialogFooter>
        <Button variant="ghost" className="sm:mr-auto" onClick={() => navigate("/npc-gallery", { state: { from: `/pc-gallery/${player?.id}` } })}><Plus /> Criar em NPC's</Button>
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button disabled={!chosen} onClick={() => (onPick(chosen), onClose())}>Escolher</Button>
      </DialogFooter>
    </>
  );
}

/** Escolha do Companheiro Fiel entre os NPCs com a patente Companheiro. */
export default function SelectCompanionModal({ open, onClose, ...rest }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-md">{open && <List onClose={onClose} {...rest} />}</DialogContent>
    </Dialog>
  );
}
