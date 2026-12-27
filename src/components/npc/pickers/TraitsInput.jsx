import React, { useState } from "react";
import { Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

// Sugestões de traços (palavras soltas, como nos exemplos do livro).
const SUGGESTIONS = ["astuto", "guardião", "faminto", "ágil", "brutal", "covarde", "leal", "cruel", "sábio", "territorial", "furtivo", "orgulhoso", "selvagem", "antigo", "místico", "venenoso", "voador", "colossal", "sombrio", "nobre", "fanático", "curioso", "paciente", "impiedoso", "protetor", "traiçoeiro", "solitário", "barulhento", "elegante", "imprevisível"];
const MAX = 200;
export const splitTraits = (s) => String(s || "").split(/[,;]/).map((x) => x.trim()).filter(Boolean);

/** Traços do NPC como etiquetas: digite e aperte Enter ou vírgula, ou toque numa sugestão. Continua salvo como texto ("astuto, guardião"). */
export default function TraitsInput({ value, onChange }) {
  const [draft, setDraft] = useState("");
  const [more, setMore] = useState(false);
  const [focus, setFocus] = useState(false);
  const list = splitTraits(value);
  const has = (w) => list.some((x) => x.toLowerCase() === w.toLowerCase());
  const save = (next) => onChange(next.join(", ").slice(0, MAX));
  const add = (w) => {
    const word = w.trim().slice(0, 40);
    if (!word || has(word) || [...list, word].join(", ").length > MAX) return false;
    save([...list, word]);
    return true;
  };
  const commit = () => draft.trim() && (add(draft), setDraft(""));
  const free = SUGGESTIONS.filter((w) => !has(w) && (!draft.trim() || w.startsWith(draft.trim().toLowerCase())));
  const shown = more || draft.trim() ? free : free.slice(0, 12);
  const full = list.join(", ").length >= MAX - 3;
  return (
    <div className="flex flex-col gap-1.5">
      <div
        className="flex min-h-9 w-full flex-wrap items-center gap-1 rounded-md border bg-background px-1.5 py-1 focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/40"
        onClick={(e) => e.currentTarget.querySelector("input")?.focus()}
      >
        {list.map((w) => (
          <span key={w} className="inline-flex items-center gap-0.5 rounded-md bg-primary/15 py-0.5 pl-2 pr-0.5 text-xs font-medium text-foreground animate-[aq-pop-in_0.16s_ease-out]">
            {w}
            <button type="button" aria-label={`Tirar ${w}`} onClick={(e) => (e.stopPropagation(), save(list.filter((x) => x !== w)))} className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-background/60 hover:text-foreground">
              <X className="size-3" />
            </button>
          </span>
        ))}
        <input
          value={draft}
          disabled={full}
          onChange={(e) => (/[,;]/.test(e.target.value) ? (add(e.target.value.replace(/[,;]/g, "")), setDraft("")) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === "Enter") (e.preventDefault(), commit());
            else if (e.key === "Backspace" && !draft && list.length) save(list.slice(0, -1));
          }}
          onFocus={() => setFocus(true)}
          onBlur={() => (commit(), setFocus(false), setMore(false))}
          placeholder={full ? "Limite de traços" : list.length ? "Mais um…" : "Digite um traço e aperte Enter"}
          aria-label="Novo traço"
          className="h-7 min-w-24 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-muted-foreground"
        />
      </div>
      {!full && focus && shown.length > 0 && (
        <div className="flex flex-wrap items-center gap-1 animate-[aq-fade-in_0.15s_ease-out]" onMouseDown={(e) => e.preventDefault()}>
          {shown.map((w) => (
            <button key={w} type="button" onClick={() => (add(w), setDraft(""))} className="inline-flex min-h-7 items-center gap-0.5 rounded-full border border-dashed px-2 text-xs text-muted-foreground transition-transform active:scale-95 hover:border-solid hover:bg-accent hover:text-foreground">
              <Plus className="size-3" />
              {w}
            </button>
          ))}
          {!more && !draft.trim() && free.length > shown.length && (
            <button type="button" onClick={() => setMore(true)} className={cn("min-h-7 px-1.5 text-xs font-medium text-primary hover:underline")}>Mais sugestões</button>
          )}
        </div>
      )}
    </div>
  );
}
