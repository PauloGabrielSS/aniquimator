import React from "react";
import { removeAt } from "@/lib/undoRemove";
import { BookOpen, Plus, Sparkles, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/* ---------- Estrutura comum das listas ---------- */

export function useList(setNpc, key) {
  const update = (i, patch) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      list[i] = { ...list[i], ...patch };
      return { ...p, [key]: list };
    });
  const add = (item) => setNpc((p) => ({ ...p, [key]: [...(p[key] || []), item] }));
  const remove = (i, name) => removeAt(setNpc, [key], i, name);
  const move = (i, dir) =>
    setNpc((p) => {
      const list = [...(p[key] || [])];
      const j = i + dir;
      if (j < 0 || j >= list.length) return p;
      [list[i], list[j]] = [list[j], list[i]];
      return { ...p, [key]: list };
    });
  return { update, add, remove, move };
}

export function ListShell({ icon: Icon, title, count, onAdd, addLabel = "Adicionar", onCompendium, empty, children }) {
  return (
    <div className="tw space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {Icon && <Icon className="size-4 text-primary" />}
        <p className="text-sm font-semibold">{title}</p>
        <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] font-semibold tabular-nums text-muted-foreground">{count}</span>
        <span className="ml-auto flex gap-1.5">
          {onCompendium && (
            <Button type="button" size="sm" variant="ghost" onClick={onCompendium}>
              <BookOpen /> Compêndio
            </Button>
          )}
          <Button type="button" size="sm" variant="outline" onClick={onAdd}>
            <Plus /> {addLabel}
          </Button>
        </span>
      </div>
      {count === 0 ? (
        <button
          type="button"
          onClick={onAdd}
          className="w-full rounded-xl border border-dashed px-3 py-5 text-center text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:bg-muted/40 hover:text-foreground"
        >
          {empty}
        </button>
      ) : (
        <div className="space-y-2.5">{children}</div>
      )}
    </div>
  );
}

function ItemCard({ children, onRemove, onUp, onDown, accent, preview }) {
  return (
    <div className={cn("relative rounded-xl border bg-background/60 p-3", accent)}>
      <div className="absolute right-2 top-2 flex items-center gap-0.5">
        {onUp && (
          <button type="button" onClick={onUp} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground" aria-label="Subir">
            ↑
          </button>
        )}
        {onDown && (
          <button type="button" onClick={onDown} className="rounded px-1 text-xs text-muted-foreground hover:text-foreground" aria-label="Descer">
            ↓
          </button>
        )}
        <button type="button" onClick={onRemove} className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label="Remover" title="Remover">
          <Trash2 className="size-3.5" />
        </button>
      </div>
      {preview && <div className="mb-2.5 mr-20 flex flex-wrap items-center gap-1.5 text-xs">{preview}</div>}
      {children}
    </div>
  );
}

/* ---------- Listas de nome + efeito (ações, regras, equipamento raro, notas) ---------- */

/** Custo em pontos de habilidade (PH). Sem valor salvo, vale 1. */
function SpCost({ value, onChange, name }) {
  return (
    <label className="flex h-9 shrink-0 items-center gap-1.5 rounded-md border bg-background pl-2.5 text-xs font-semibold text-muted-foreground" title="Custo em pontos de habilidade (aceita meio ponto: 0,5)">
      Custo
      <input
        type="number"
        step="0.5"
        inputMode="decimal"
        value={value ?? 1}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
        onBlur={(e) => e.target.value === "" && onChange(1)}
        aria-label={`Custo em PH${name ? ` de ${name}` : ""}`}
        className="h-full w-12 bg-transparent text-center text-sm tabular-nums text-foreground outline-none"
      />
      <span className="pr-2.5">PH</span>
    </label>
  );
}

export function NpcTextListForm({ npc, setNpc, cost, field, title, icon = Sparkles, addLabel, empty, hint, namePlaceholder }) {
  const { update, add, remove, move } = useList(setNpc, field);
  const list = npc[field] || [];
  return (
    <ListShell icon={icon} title={title} count={list.length} addLabel={addLabel} onAdd={() => add({ name: "", effect: "", ...(cost && { spCost: 1 }) })} empty={empty}>
      {hint && <p className="-mt-1 text-[0.6875rem] text-muted-foreground">{hint}</p>}
      {list.map((it, i) => (
        <ItemCard key={i} onRemove={() => remove(i, list[i]?.name)} onUp={i > 0 ? () => move(i, -1) : null} onDown={i < list.length - 1 ? () => move(i, 1) : null}>
          <div className="mr-20 space-y-2">
            <div className="flex flex-wrap gap-2">
              <Input value={it.name || ""} onChange={(e) => update(i, { name: e.target.value })} placeholder={namePlaceholder} className="min-w-36 flex-1 basis-36 font-semibold" />
              {cost && <SpCost value={it.spCost} name={it.name} onChange={(v) => update(i, { spCost: v })} />}
            </div>
            <Textarea rows={2} value={it.effect || ""} onChange={(e) => update(i, { effect: e.target.value })} placeholder="Efeito / descrição" />
          </div>
        </ItemCard>
      ))}
    </ListShell>
  );
}

