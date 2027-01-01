import React, { useRef } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";

/** Lupa que abre o campo de busca. Fechar (X ou Esc) limpa o texto. */
export default function ExpandSearch({ open, onOpen, value, onChange, label, className }) {
  const field = useRef(null);
  const button = useRef(null);
  const close = () => {
    onChange("");
    onOpen(false);
    button.current?.focus();
  };
  return (
    <span className={cn("relative flex h-9 items-center overflow-hidden rounded-lg transition-[width,background-color] duration-200 ease-out", open ? "w-56 bg-background ring-1 ring-primary/60" : "w-9", className)}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        title={open ? undefined : label}
        onClick={() => (open ? field.current?.focus() : (onOpen(true), requestAnimationFrame(() => field.current?.focus())))}
        className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <Search className="size-[18px]" />
      </button>
      {open && (
        <>
          <input ref={field} value={value} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => e.key === "Escape" && (e.stopPropagation(), close())} aria-label={label} placeholder={label} className="h-full min-w-0 flex-1 border-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground" />
          <button type="button" aria-label="Fechar a busca" onClick={close} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
            <X className="size-4" />
          </button>
        </>
      )}
    </span>
  );
}
