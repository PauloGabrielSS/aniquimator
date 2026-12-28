import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Crown, Plus, Search, Skull, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { t } from "../../translation/translate";
import { calcHP } from "../../libs/npcs";
import { useNpcDrag } from "./NpcDrag";
import { speciesView } from "@/libs/npcSpecies";

const RANK = {
  soldier: "Soldier",
  elite: "Elite",
  champion1: "Champion(1)",
  champion2: "Champion(2)",
  champion3: "Champion(3)",
  champion4: "Champion(4)",
  champion5: "Champion(5)",
  champion6: "Champion(6)",
  champion7: "Champion(7)",
  champion8: "Champion(8)",
  champion9: "Champion(9)",
  champion10: "Champion(10)",
  companion: "Companion",
  groupvehicle: "Group Vehicle",
};

/** NPC da lista: clicar põe no fim; arrastar escolhe a posição. */
function PickItem({ npc: n, onPick }) {
  const { ref, dragging, handlers } = useNpcDrag(n);
  return (
    <li>
      <button
        type="button"
        ref={ref}
        {...handlers}
        onClick={() => onPick(n.id)}
        className={cn("group flex w-full items-center gap-2 rounded-xl border bg-card p-1.5 text-left transition-colors hover:border-primary/50 hover:bg-muted/50 touch-manipulation select-none", dragging && "opacity-40")}
        title={`Clique para adicionar ${n.name}, ou arraste até a posição`}
      >
        <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
          {n.imgurl ? (
            <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${n.imgurl}")` }} />
          ) : (
            <span className="grid size-full place-items-center text-muted-foreground/60">
              <Skull className="size-4" />
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-1">
            <span className="truncate text-sm font-semibold">{n.name || "Sem nome"}</span>
            {String(n.rank || "").startsWith("champion") && <Crown className="size-3 shrink-0 text-amber-500" />}
          </span>
          <span className="block truncate text-[0.6875rem] text-muted-foreground">
            Nv {n.lvl} · {speciesView(n, t).name} · {t(RANK[n.rank] || "Soldier")} · {safeHp(n)} PV
          </span>
        </span>
        <span className="grid size-7 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
          <Plus className="size-4" />
        </span>
      </button>
    </li>
  );
}

export function NpcPickList({ npcList, onPick, loading }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("name");
  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return npcList
      .filter((n) => {
        if (!term) return true;
        const hay = [n.name, n.folder, speciesView(n, t).name, t(n.species || ""), t(RANK[n.rank] || ""), ...(n.tags || []).map((tg) => tg.name), `nv ${n.lvl}`]
          .join(" ")
          .toLowerCase();
        return hay.includes(term);
      })
      .sort((a, b) => (sort === "lvl" ? (b.lvl || 0) - (a.lvl || 0) : (a.name || "").localeCompare(b.name || "", "pt-BR")));
  }, [npcList, q, sort]);

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome, pasta, espécie, tag…" className="pl-8" />
      </div>
      <div className="flex items-center gap-1 text-[0.6875rem]">
        <span className="text-muted-foreground">Ordenar:</span>
        {[
          ["name", "Nome"],
          ["lvl", "Nível"],
        ].map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setSort(id)}
            className={cn("rounded-md px-1.5 py-0.5", sort === id ? "bg-muted font-semibold text-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {label}
          </button>
        ))}
        <span className="ml-auto text-muted-foreground">{list.length}</span>
      </div>
      <ul className="-mx-1 min-h-0 flex-1 space-y-1 overflow-y-auto px-1">
        {loading && !npcList.length
          ? [0, 1, 2, 3].map((i) => <li key={i} className="h-14 animate-pulse rounded-xl bg-muted" />)
          : list.map((n) => (
              <PickItem key={n.id} npc={n} onPick={onPick} />
            ))}
        {!loading && !list.length && (
          <li className="rounded-xl border border-dashed px-3 py-6 text-center text-xs text-muted-foreground">
            {npcList.length ? "Nenhum NPC com essa busca." : "Você ainda não criou NPCs. Crie na aba NPC's."}
          </li>
        )}
      </ul>
    </div>
  );
}

function safeHp(n) {
  try {
    return calcHP(n);
  } catch {
    return "?";
  }
}

/** Coluna (ou gaveta, no celular) para escolher NPCs e colocar no encontro. */
export default function NpcSelector({ isMobile, npcList = [], handleSelectNPC, npcDrawerOpen, setNpcDrawerOpen, loading }) {
  const [open, setOpen] = useState(true);

  if (isMobile) {
    return (
      <div className="tw">
        <Button size="sm" onClick={() => setNpcDrawerOpen(true)}>
          <UserPlus /> Adicionar NPCs
        </Button>
        <Sheet open={npcDrawerOpen} onOpenChange={setNpcDrawerOpen}>
          <SheetContent side="left" className="tw flex w-80 flex-col gap-3 p-4">
            <SheetHeader className="p-0">
              <SheetTitle>Adicionar NPCs</SheetTitle>
            </SheetHeader>
            <NpcPickList npcList={npcList} loading={loading} onPick={(id) => handleSelectNPC(id)} />
          </SheetContent>
        </Sheet>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="tw flex w-11 shrink-0 flex-col items-center gap-2 rounded-2xl border bg-card py-3">
        <Button variant="ghost" size="icon-sm" onClick={() => setOpen(true)} aria-label="Mostrar NPCs">
          <ChevronRight />
        </Button>
        <span className="text-[0.6875rem] font-semibold text-muted-foreground [writing-mode:vertical-rl]">NPCs</span>
      </div>
    );
  }

  return (
    <aside className="tw flex w-72 shrink-0 flex-col gap-2.5 rounded-2xl border bg-card p-3 text-card-foreground xl:w-80">
      <div className="flex items-center gap-2">
        <UserPlus className="size-4 text-primary" />
        <p className="text-sm font-semibold">Adicionar NPCs</p>
        <Button variant="ghost" size="icon-sm" className="ml-auto" onClick={() => setOpen(false)} aria-label="Esconder">
          <ChevronLeft />
        </Button>
      </div>
      <p className="-mt-1 text-[0.6875rem] text-muted-foreground">Clique num NPC ou arraste para a luta (pode repetir).</p>
      <NpcPickList npcList={npcList} loading={loading} onPick={(id) => handleSelectNPC(id)} />
    </aside>
  );
}
