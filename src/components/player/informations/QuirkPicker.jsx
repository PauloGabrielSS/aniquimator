import React, { useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Markdown } from "../../shell/MarkdownField";
import { bookOptions, useBooks } from "../../../libs/tableBooks";
import quirks, { QUIRK_BOOKS, quirkSource } from "../../../libs/quirks";

export const norm = (x) => String(x || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");

/** Filtros em forma de pílula. */
export function Pills({ options, value, onChange, label }) {
  return (
    <div className="flex flex-wrap gap-1" role="group" aria-label={label}>
      {options.map(([k, text]) => (
        <button
          key={k}
          type="button"
          aria-pressed={value === k}
          onClick={() => onChange(k)}
          className={cn("rounded-full border px-2.5 py-1 text-xs font-medium transition-colors", value === k ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ value, onChange, placeholder }) {
  return (
    <label className="relative block min-w-48 flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="h-9 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary" />
    </label>
  );
}

/** Peculiaridades prontas dos livros. */
export default function QuirkPicker({ open, onOpenChange, current, onPick }) {
  const [q, setQ] = useState("");
  const [book, setBook] = useState("all");
  const [openName, setOpenName] = useState(null);
  const allowed = useBooks();
  const list = quirks
    .filter((x) => x.name === current || Object.keys(x.at).some(allowed))
    .filter((x) => book === "all" || x.at[book])
    .filter((x) => !q || norm(`${x.name} ${x.about} ${x.effect}`).includes(norm(q)))
    .sort((a, b) => a.name.replace(/^\(/, "").localeCompare(b.name.replace(/^\(/, ""), "pt-BR"));
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Peculiaridades</DialogTitle>
          <DialogDescription>Cada personagem tem só uma, e ela não se repete no grupo. Os textos são resumos; a página leva à regra completa.</DialogDescription>
        </DialogHeader>
        <SearchBox value={q} onChange={setQ} placeholder="Buscar por nome ou efeito" />
        <Pills label="Livro" value={book} onChange={setBook} options={[["all", "Todos"], ...bookOptions(QUIRK_BOOKS, allowed)]} />
        <ul className="-mx-1 min-h-0 flex-1 space-y-1.5 overflow-y-auto px-1">
          {list.map((x) => {
            const on = openName === x.name;
            return (
              <li key={x.name} className={cn("rounded-xl border", current === x.name && "border-primary/60 bg-primary/5")}>
                <button type="button" aria-expanded={on} onClick={() => setOpenName(on ? null : x.name)} className="flex w-full items-start gap-2 px-3 py-2.5 text-left">
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{x.name}</span>
                    <span className="block text-xs text-muted-foreground">{x.about}</span>
                  </span>
                  <ChevronDown className={cn("mt-1 size-4 shrink-0 text-muted-foreground transition-transform", on && "rotate-180")} />
                </button>
                {on && (
                  <div className="space-y-2 border-t px-3 py-2.5 text-sm">
                    {x.req && <p className="text-xs font-medium text-amber-700 dark:text-amber-300">Requisito: {x.req}</p>}
                    <Markdown>{x.effect}</Markdown>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">{quirkSource(x)}</span>
                      <Button size="sm" onClick={() => { onPick(x); onOpenChange(false); }}>
                        <Check /> {current ? "Trocar por esta" : "Escolher"}
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
          {!list.length && <p className="py-8 text-center text-sm text-muted-foreground">Nenhuma peculiaridade encontrada.</p>}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
