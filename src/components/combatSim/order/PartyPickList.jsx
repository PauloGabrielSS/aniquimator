import React, { useMemo, useState } from "react";
import { Check, Plus, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { usePcDrag } from "../NpcDrag";

/** Personagem da mesa: clicar põe na luta; arrastar escolhe o grupo. Já na luta, arrastar leva ao mapa (ou troca de grupo) e o botão tira. */
function PickPc({ c, groupId, on, onAdd, onRemove }) {
  const pc = { id: c.id, name: c.name, img: c.info?.imgurl, groupId, lvl: c.lvl };
  const { ref, dragging, handlers } = usePcDrag(pc);
  return (
    <li className="relative">
      <button
        type="button"
        ref={ref}
        {...handlers}
        onClick={() => !on && onAdd(pc)}
        aria-disabled={on}
        className={cn(
          "group flex w-full items-center gap-2 rounded-xl border bg-card p-1.5 pr-10 text-left transition-colors touch-manipulation select-none",
          on ? "cursor-grab border-primary/40 bg-primary/5" : "hover:border-primary/50 hover:bg-muted/50",
          dragging && "opacity-40"
        )}
        title={on ? `${c.name} já está aqui: arraste para o mapa ou para outro grupo` : `Clique para adicionar ${c.name}, ou arraste até um grupo`}
      >
        <span className="relative size-10 shrink-0 overflow-hidden rounded-lg bg-muted">
          {pc.img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${pc.img}")` }} /> : <span className="grid size-full place-items-center text-xs font-bold text-muted-foreground">{(c.name || "?").slice(0, 2).toUpperCase()}</span>}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{c.name || "Sem nome"}</span>
          <span className="block truncate text-[0.6875rem] text-muted-foreground">Nv {c.lvl ?? "?"}{on ? " · já está aqui" : ""}</span>
        </span>
      </button>
      {/* O botão da direita: + põe na luta; com o personagem já nela, ✓ que vira × para tirar. */}
      <button
        type="button"
        onClick={() => (on ? onRemove(c.id) : onAdd(pc))}
        aria-label={on ? `Tirar ${c.name} da luta` : `Adicionar ${c.name}`}
        title={on ? "Tirar da luta" : "Adicionar"}
        className={cn(
          "group/b absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
          on ? "bg-primary text-primary-foreground hover:bg-destructive hover:text-white" : "text-muted-foreground hover:bg-primary hover:text-primary-foreground"
        )}
      >
        {on ? (
          <>
            <Check className="size-4 group-hover/b:hidden" />
            <X className="hidden size-4 group-hover/b:block" />
          </>
        ) : (
          <Plus className="size-4" />
        )}
      </button>
    </li>
  );
}

/** Aba Jogadores da lateral do combate: os personagens das mesas em que você é mestre. */
export default function PartyPickList({ party, mastered, onAdd, onRemove, onAddAll }) {
  const [q, setQ] = useState("");
  const ids = new Set(party.map((m) => m.id));
  const term = q.trim().toLowerCase();
  const list = useMemo(
    () => mastered.map((g) => ({ g, chars: (g.characters || []).filter((c) => !term || String(c.name || "").toLowerCase().includes(term)) })),
    [mastered, term]
  );
  if (!mastered.length) return <p className="m-0 text-xs text-muted-foreground">Para trazer jogadores, você precisa ser o mestre de uma mesa (página Mesas).</p>;
  const total = mastered.reduce((t, g) => t + (g.characters || []).length, 0);
  return (
    <>
      {total > 6 && (
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome do personagem" aria-label="Procurar personagem" className="pl-8" />
        </label>
      )}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto">
        {list.map(({ g, chars }) => (
          <section key={g.id} aria-label={g.name} className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="truncate text-xs font-semibold text-muted-foreground">{g.name}</span>
              {(g.characters || []).some((c) => !ids.has(c.id)) && (
                <button type="button" onClick={() => onAddAll(g)} className="shrink-0 text-[0.6875rem] font-medium text-primary hover:underline">
                  <Plus className="mr-0.5 inline size-3" /> Todos
                </button>
              )}
            </div>
            {chars.length ? (
              <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
                {chars.map((c) => (
                  <PickPc key={c.id} c={c} groupId={g.id} on={ids.has(c.id)} onAdd={onAdd} onRemove={onRemove} />
                ))}
              </ul>
            ) : (
              <p className="m-0 px-0.5 text-xs text-muted-foreground">{term ? "Ninguém com esse nome nesta mesa." : "Nenhum personagem nesta mesa."}</p>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
