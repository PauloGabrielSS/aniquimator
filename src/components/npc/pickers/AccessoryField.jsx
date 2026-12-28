import React, { useState } from "react";
import { ChevronDown, Gem, PenLine, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import rareItems, { rareSource, toSheetItem } from "../../../libs/rareItems";
import { SearchBox, norm } from "../../player/informations/QuirkPicker";

const LIST = rareItems.filter((x) => x.kind === "accessory");
const NUMBERS = ["defModifier", "mDefModifier", "initModifier", "precModifier", "magicModifier", "damageMeleeModifier", "damageRangedModifier"];
const plain = (s) => String(s || "").replace(/\*+/g, "");
/** Acessório do livro no formato do NPC: nome, efeito e os números que entram nas contas. */
export function npcAccessory(x) {
  const it = toSheetItem(x);
  return { name: it.name, effect: it.quality || "", ...Object.fromEntries(NUMBERS.filter((k) => Number(it[k])).map((k) => [k, Number(it[k])])) };
}

/** Acessório do NPC: um do livro ou um inventado. */
export default function AccessoryField({ value, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const cur = value?.name != null ? value : null;
  const found = LIST.filter((x) => !q.trim() || norm(`${x.name} ${x.quality}`).includes(norm(q)));
  const pick = (item) => (onChange(item), setOpen(false), setQ(""));
  return (
    <div className="space-y-1.5">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button type="button" disabled={disabled} className="flex min-h-10 w-full items-center gap-2 rounded-md border bg-background px-2.5 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40 disabled:opacity-50">
            <Gem className={cn("size-5 shrink-0", cur ? "text-primary" : "text-muted-foreground")} />
            <span className={cn("min-w-0 flex-1 truncate", cur ? "font-medium" : "text-muted-foreground")}>{cur ? cur.name || "Sem nome" : "Sem acessório"}</span>
            <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="tw w-[min(24rem,calc(100vw-2rem))] space-y-1.5 p-2">
          <SearchBox value={q} onChange={setQ} placeholder="Buscar acessório ou efeito" />
          <div className="flex gap-1.5">
            <button type="button" onClick={() => pick({ name: q.trim(), effect: "" })} className="flex min-h-9 flex-1 items-center gap-1.5 rounded-md border border-dashed px-2 text-left text-xs font-medium hover:bg-accent"><PenLine className="size-3.5 shrink-0" /> <span className="truncate">Inventar{q.trim() ? ` "${q.trim()}"` : " um"}</span></button>
            {cur && <button type="button" onClick={() => pick(undefined)} className="flex min-h-9 items-center gap-1.5 rounded-md border px-2 text-xs font-medium hover:bg-accent"><X className="size-3.5" /> Tirar</button>}
          </div>
          <div className="max-h-64 overflow-y-auto">
            {found.map((x) => (
              <button key={`${x.book}${x.name}`} type="button" onClick={() => pick(npcAccessory(x))} className={cn("block w-full rounded-md px-2 py-1.5 text-left outline-none hover:bg-accent focus-visible:bg-accent", cur?.name === x.name && "bg-primary/10")}>
                <span className="block text-sm font-medium">{x.name} <span className="text-[0.6875rem] font-normal text-muted-foreground">{rareSource(x)}</span></span>
                <span className="line-clamp-2 text-xs text-muted-foreground">{plain(x.quality)}</span>
              </button>
            ))}
            {!found.length && <p className="m-0 py-4 text-center text-xs text-muted-foreground">Nenhum com esse nome.</p>}
          </div>
        </PopoverContent>
      </Popover>
      {cur && (
        <>
          <Input value={cur.name} maxLength={80} onChange={(e) => onChange({ ...cur, name: e.target.value })} placeholder="Nome do acessório" aria-label="Nome do acessório" className="h-9" />
          <Textarea rows={2} value={cur.effect || ""} onChange={(e) => onChange({ ...cur, effect: e.target.value })} placeholder="O que ele faz?" aria-label="Efeito do acessório" />
        </>
      )}
    </div>
  );
}
