import React, { useMemo, useState } from "react";
import { Check, Crosshair, Droplet, Heart, Plus, Search, Shield, Sparkles, Sword, Boxes } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import classList from "../../../libs/classes";
import { useBooks } from "../../../libs/tableBooks";
import { ClassBadge } from "../../../libs/classIcons";

const BOOK_ORDER = ["table", "core", "rework", "codex", "high", "techno", "natural", "homebrew"];

export function quickBenefits(b = {}) {
  return [
    b.hpplus && { icon: Heart, text: `PV +${b.hpplus}` },
    b.mpplus && { icon: Droplet, text: `PM +${b.mpplus}` },
    b.ipplus && { icon: Boxes, text: `PI +${b.ipplus}` },
    (b.rituals?.ritualism || b.rituals?.arcanism || b.rituals?.elementalism) && { icon: Sparkles, text: "Rituais" },
    b.martials?.melee && { icon: Sword, text: "Marcial c/c" },
    b.martials?.ranged && { icon: Crosshair, text: "Marcial dist." },
    (b.martials?.shields || b.martials?.armor) && { icon: Shield, text: b.martials?.armor ? "Armadura" : "Escudo" },
  ].filter(Boolean);
}

const NONE = [];
/** Janela para escolher uma classe, inclusive as da mesa (`own`): busca, filtro por livro e um resumo dos benefícios de cada uma. */
export default function ClassPicker({ open, onOpenChange, owned, onPick, playtest = false, own = NONE, t }) {
  const [query, setQuery] = useState("");
  const [book, setBook] = useState("all");

  const allowed = useBooks();
  const all = useMemo(() => [...own.map((c) => ({ ...c, book: "table" })), ...classList.filter((c) => (playtest || c.book !== "rework") && allowed(c.book))], [own, playtest, allowed]);
  const books = useMemo(() => {
    const set = [...new Set(all.map((c) => c.book))];
    return set.sort((a, b) => BOOK_ORDER.indexOf(a) - BOOK_ORDER.indexOf(b));
  }, [all]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all
      .filter((c) => book === "all" || c.book === book)
      .filter((c) => !q || (t(c.name) || c.name).toLowerCase().includes(q))
      .sort((a, b) => {
        if (a.name === "Blank Class") return 1;
        if (b.name === "Blank Class") return -1;
        if (!a.groupId !== !b.groupId) return a.groupId ? -1 : 1; // as da mesa primeiro
        return (t(a.name) || "").localeCompare(t(b.name) || "", "pt-BR");
      });
  }, [all, query, book, t]);

  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        onOpenChange(v);
        if (!v) setQuery("");
      }}
    >
      <DialogContent className="tw flex max-h-[85vh] flex-col gap-3 sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Adicionar classe</DialogTitle>
          <DialogDescription>Escolha uma classe. Ela entra no nível 1.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar classe…"
              className="h-10 w-full rounded-lg border bg-background pl-9 pr-3 text-sm outline-none focus:border-primary focus:ring-[3px] focus:ring-ring/25"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {["all", ...books].map((bk) => (
              <button
                key={bk}
                type="button"
                onClick={() => setBook(bk)}
                className={cn(
                  "rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                  book === bk ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground"
                )}
              >
                {bk === "all" ? "Todos os livros" : bk === "table" ? "Desta mesa" : (t(bk) || bk).trim()}
              </button>
            ))}
          </div>
        </div>

        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-1">
          {list.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">Nenhuma classe encontrada.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((c) => {
                const has = owned.includes(c.name.toLowerCase());
                const blank = c.name === "Blank Class";
                const chips = quickBenefits(c.benefits);
                return (
                  <li key={c.id || `${c.book}-${c.name}`}>
                    <button
                      type="button"
                      disabled={has}
                      onClick={() => {
                        setQuery("");
                        onPick(c);
                      }}
                      className={cn(
                        "group flex h-full w-full flex-col gap-2 rounded-xl border p-3 text-left transition-colors",
                        has ? "cursor-default opacity-50" : "hover:border-primary/60 hover:bg-primary/5",
                        blank && "border-dashed"
                      )}
                    >
                      <span className="flex items-start justify-between gap-2">
                        <ClassBadge name={c.name} look={c.look} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="block break-words sm:truncate text-sm font-semibold">{blank ? "Classe em branco" : t(c.name)}</span>
                          <span className="block break-words sm:truncate text-[0.6875rem] text-muted-foreground">{blank ? "Crie a sua própria" : c.groupId ? `Só em ${c.groupName}` : (t(c.book) || c.book).trim()}</span>
                        </span>
                        {has ? (
                          <span className="flex shrink-0 items-center gap-0.5 text-[0.6875rem] font-medium text-primary">
                            <Check className="size-3" /> Na ficha
                          </span>
                        ) : (
                          <Plus className="size-4 shrink-0 text-muted-foreground transition-colors group-hover:text-primary" />
                        )}
                      </span>
                      {chips.length > 0 && (
                        <span className="flex flex-wrap gap-1">
                          {chips.map((ch) => (
                            <span key={ch.text} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[0.625rem] font-medium text-muted-foreground">
                              <ch.icon className="size-3" />
                              {ch.text}
                            </span>
                          ))}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
