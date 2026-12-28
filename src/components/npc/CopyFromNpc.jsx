import React, { useMemo, useState } from "react";
import { Check, Plus, Skull } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { collection, query, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { auth, firestore } from "../../firebase";
import { phaseCount, phaseNpc } from "../../libs/npcPhases";
import { SearchBox, norm } from "../player/informations/QuirkPicker";

const LABEL = { attacks: "ataque", weaponattacks: "ataque com arma", spells: "magia", actions: "ação", special: "regra", raregear: "equipamento", notes: "nota" };

/** Cada item de cada fase dos NPCs, sem repetir o que é igual entre fases. */
function itemsOf(npc, lists) {
  const seen = new Set();
  return Array.from({ length: phaseCount(npc) }, (_, i) => phaseNpc(npc, i)).flatMap((form) =>
    lists.flatMap((list) =>
      (form[list] || []).flatMap((item) => {
        const key = `${list}${JSON.stringify(item)}`;
        if (seen.has(key)) return [];
        seen.add(key);
        return [{ key, list, item, name: item.name || item.weapon?.name || "Sem nome", text: item.effect || item.special?.[0] || "" }];
      })
    )
  );
}

function Body({ lists, npcId, onPick }) {
  const [user] = useAuthState(auth);
  const mine = useMemo(() => query(collection(firestore, "npc-personal"), where("uid", "==", user?.uid || "")), [user?.uid]);
  const [npcs, loading] = useCollectionData(mine, { idField: "id" });
  const [q, setQ] = useState("");
  const [taken, setTaken] = useState([]);
  const groups = useMemo(() => {
    const w = norm(q.trim());
    return (npcs || [])
      .filter((n) => n.id !== npcId)
      .map((n) => ({ n, items: itemsOf(n, lists).filter((x) => !w || norm(`${x.name} ${n.name}`).includes(w)) }))
      .filter((g) => g.items.length)
      .sort((a, b) => (a.n.name || "").localeCompare(b.n.name || "", "pt-BR"));
  }, [npcs, q, lists, npcId]);
  return (
    <>
      <SearchBox value={q} onChange={setQ} placeholder="Buscar pelo nome do NPC ou do item" />
      <div className="-mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1">
        {groups.map(({ n, items }) => (
          <section key={n.id}>
            <h4 className="sticky top-0 z-10 m-0 flex items-center gap-2 bg-background py-1 text-sm font-semibold">
              {n.imgurl ? <span className="size-6 shrink-0 rounded-md bg-cover bg-center" style={{ backgroundImage: `url("${n.imgurl}")` }} /> : <Skull className="size-4 shrink-0 text-muted-foreground" />}
              <span className="min-w-0 flex-1 truncate">{n.name || "Sem nome"}</span>
              <span className="shrink-0 text-xs font-normal text-muted-foreground">Nv {n.lvl ?? 5}</span>
            </h4>
            <ul className="m-0 space-y-1 p-0">
              {items.map((x) => {
                const id = `${n.id}${x.key}`;
                const on = taken.includes(id);
                return (
                  <li key={x.key} className="list-none">
                    <button type="button" onClick={() => (onPick(x.list, JSON.parse(JSON.stringify(x.item))), setTaken((l) => [...l, id]), toast.success(`${x.name} entrou no NPC`))} className={cn("flex min-h-11 w-full items-center gap-2.5 rounded-lg border px-3 py-1.5 text-left outline-none transition-[background-color,transform] duration-150 hover:bg-accent active:scale-[0.99] focus-visible:ring-2 focus-visible:ring-ring", on && "border-primary/60 bg-primary/5")}>
                      <span className="min-w-0 flex-1 leading-tight">
                        <span className="block truncate text-sm font-medium">{x.name} <span className="text-xs font-normal text-muted-foreground">{LABEL[x.list]}</span></span>
                        {x.text && <span className="block truncate text-xs text-muted-foreground">{x.text.replace(/[*_]/g, "")}</span>}
                      </span>
                      {on ? <Check className="size-4 shrink-0 text-primary" /> : <Plus className="size-4 shrink-0 text-muted-foreground" />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!groups.length && <p className="m-0 py-10 text-center text-sm text-muted-foreground">{loading && !npcs ? "Carregando…" : q ? "Nada com esse nome." : "Seus outros NPCs ainda não têm nada deste tipo."}</p>}
      </div>
    </>
  );
}

/** Copiar itens (`lists`) de outro NPC da pessoa. Fica aberto para levar vários. */
export default function CopyFromNpc({ open, onClose, lists, npcId, onPick }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw flex h-[80vh] flex-col gap-3 sm:max-w-lg" onOpenAutoFocus={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle>Copiar de outro NPC</DialogTitle>
          <DialogDescription>Toque para copiar. O original não muda.</DialogDescription>
        </DialogHeader>
        {open && <Body lists={lists} npcId={npcId} onPick={onPick} />}
      </DialogContent>
    </Dialog>
  );
}
