import React, { useState } from "react";
import { Plus, Tag, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

const MAX_TAGS = 5;
const MAX_LEN = 50;
const TONES = [
  "bg-violet-500/12 text-violet-700 border-violet-500/30 dark:text-violet-300",
  "bg-sky-500/12 text-sky-700 border-sky-500/30 dark:text-sky-300",
  "bg-emerald-500/12 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  "bg-amber-500/12 text-amber-700 border-amber-500/30 dark:text-amber-300",
  "bg-rose-500/12 text-rose-700 border-rose-500/30 dark:text-rose-300",
];

/** Tags pessoais do NPC (só para você organizar e filtrar a lista). */
export default function TagList({ npc, setNpc }) {
  const [value, setValue] = useState("");
  const tags = npc.tags || [];
  const full = tags.length >= MAX_TAGS;
  const clean = value.trim().toUpperCase();
  const dup = !!clean && tags.some((tg) => tg.name.toUpperCase() === clean);

  const add = () => {
    if (!clean || full || dup) return;
    setNpc((p) => ({ ...p, tags: [...(p.tags || []), { name: clean }] }));
    setValue("");
  };
  const remove = (i) => setNpc((p) => ({ ...p, tags: (p.tags || []).filter((_, j) => j !== i) }));

  return (
    <section className="tw rounded-2xl border bg-card p-4">
      <div className="mb-2 flex items-center gap-2">
        <Tag className="size-4 text-primary" />
        <h3 className="flex-1 text-sm font-semibold">Tags pessoais</h3>
        <span className="text-xs tabular-nums text-muted-foreground">
          {tags.length}/{MAX_TAGS}
        </span>
      </div>
      <p className="mb-2.5 text-xs text-muted-foreground">Só você vê. Use para filtrar seus NPCs (ex.: CHEFE, FLORESTA, ATO 2).</p>
      {tags.length > 0 && (
        <div className="mb-2.5 flex flex-wrap gap-1.5">
          {tags.map((tg, i) => (
            <span key={tg.name + i} className={cn("inline-flex items-center gap-1 rounded-full border py-0.5 pl-2.5 pr-1 text-xs font-semibold", TONES[i % TONES.length])}>
              {tg.name.toUpperCase()}
              <button type="button" onClick={() => remove(i)} aria-label={`Remover ${tg.name}`} className="grid size-4 place-items-center rounded-full hover:bg-black/10 dark:hover:bg-white/10">
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      {full ? (
        <p className="text-xs text-muted-foreground">Limite de tags atingido. Remova uma para adicionar outra.</p>
      ) : (
        <form
          className="flex gap-1.5"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <Input value={value} maxLength={MAX_LEN} onChange={(e) => setValue(e.target.value)} placeholder="Nova tag" className="h-9 uppercase placeholder:normal-case" />
          <Button type="submit" size="icon" className="size-9 shrink-0" disabled={!clean || dup} aria-label="Adicionar tag">
            <Plus />
          </Button>
        </form>
      )}
      {dup && <p className="mt-1 text-xs text-amber-600">Essa tag já existe.</p>}
    </section>
  );
}
