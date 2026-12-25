import React, { useState } from "react";
import { Check, Plus, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

/** Lista das mesas em que você é mestre, para marcar quem entra no encontro. */
export function PartyPicker({ party, mastered, onChange, className }) {
  const ids = new Set(party.map((m) => m.id));
  const toggle = (c, groupId) =>
    onChange(ids.has(c.id) ? party.filter((m) => m.id !== c.id) : [...party, { id: c.id, groupId, acted: false }]);
  const addGroup = (g) => {
    const extra = (g.characters || []).filter((c) => !ids.has(c.id)).map((c) => ({ id: c.id, groupId: g.id, acted: false }));
    onChange([...party, ...extra]);
  };
  if (!mastered.length) return <p className="m-0 text-xs text-muted-foreground">Para trazer jogadores, você precisa ser o mestre de uma mesa (página Mesas).</p>;
  return (
          <div className={cn("p-1.5", className)}>
            {mastered.map((g) => (
              <div key={g.id} className="mb-1.5">
                <div className="flex items-center justify-between px-1.5 py-1">
                  <span className="truncate text-xs font-semibold text-muted-foreground">{g.name}</span>
                  {(g.characters || []).some((c) => !ids.has(c.id)) && (
                    <button type="button" onClick={() => addGroup(g)} className="text-[0.6875rem] font-medium text-primary hover:underline">
                      <Plus className="mr-0.5 inline size-3" />
                      Todos
                    </button>
                  )}
                </div>
                {(g.characters || []).length ? (
                  (g.characters || []).map((c) => {
                    const on = ids.has(c.id);
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggle(c, g.id)}
                        className={cn("flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-muted", on && "bg-primary/10")}
                      >
                        <span className={cn("grid size-4 place-items-center rounded border", on && "border-primary bg-primary text-primary-foreground")}>
                          {on && <Check className="size-3" />}
                        </span>
                        <span className="min-w-0 flex-1 truncate">{c.name}</span>
                        <span className="text-[0.625rem] text-muted-foreground">Nv {c.lvl ?? "?"}</span>
                      </button>
                    );
                  })
                ) : (
                  <p className="px-2 py-1 text-xs text-muted-foreground">Nenhum personagem nesta mesa.</p>
                )}
              </div>
            ))}
          </div>
  );
}

/** Escolhe quem do grupo entra no encontro. Só os grupos em que você é o mestre. */
export default function AddParty({ party, mastered, onChange }) {
  const [open, setOpen] = useState(false);
  return (
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button size="sm" variant="outline" className="h-7">
            <UserPlus className="size-3.5" /> Adicionar da mesa
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="tw w-80 p-0">
          <div className="border-b px-3 py-2">
            <p className="text-sm font-semibold">Mesas em que você é mestre</p>
            <p className="text-[0.6875rem] text-muted-foreground">Marque quem participa deste encontro.</p>
          </div>
          <PartyPicker party={party} mastered={mastered} onChange={onChange} className="max-h-80 overflow-y-auto" />
        </PopoverContent>
      </Popover>
  );
}
