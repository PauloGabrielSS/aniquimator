import React, { useState } from "react";
import { Check, ChevronDown, Fingerprint } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { SectionCard } from "./EditPlayerBasics";

/** Os dez Temas sugeridos no livro básico. */
const THEMES = ["Ambição", "Raiva", "Pertencimento", "Dúvida", "Dever", "Culpa", "Esperança", "Justiça", "Misericórdia", "Vingança"];

function Field({ label, className, children }) {
  return (
    <label className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

/** Tema: texto livre, com as sugestões do livro num menu ao lado. */
export function ThemeInput({ value, onChange, readOnly }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="flex h-10 overflow-hidden rounded-md border bg-transparent shadow-xs transition-shadow focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50 dark:bg-input/30">
      <input
        value={value}
        readOnly={readOnly}
        maxLength={50}
        placeholder="ex.: Esperança"
        onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-muted-foreground"
      />
      {!readOnly && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Temas sugeridos"
              className="grid w-9 place-items-center border-l text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <ChevronDown className="size-4" />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" className="tw w-52 p-1">
            <p className="px-2 py-1.5 text-xs font-medium text-muted-foreground">Temas do livro</p>
            {THEMES.map((t) => {
              const active = value.trim().toLowerCase() === t.toLowerCase();
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    onChange(t);
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-2 py-1.5 text-left text-sm transition-colors hover:bg-muted"
                >
                  {t}
                  {active && <Check className="size-3.5 text-primary" />}
                </button>
              );
            })}
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

export default function EditPlayerTraits({ player, setPlayer, isEditMode }) {
  const info = player.info || {};
  const setInfo = (key, value) => setPlayer((p) => ({ ...p, info: { ...p.info, [key]: value } }));

  return (
    <SectionCard icon={Fingerprint} title="Traços">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field label="Identidade">
          <Input
            value={info.identity || ""}
            readOnly={!isEditMode}
            maxLength={300}
            placeholder="ex.: Cavaleira exilada em busca de redenção"
            onChange={(e) => setInfo("identity", e.target.value)}
            className="h-10"
          />
        </Field>
        <Field label="Tema">
          <ThemeInput value={info.theme || ""} readOnly={!isEditMode} onChange={(v) => setInfo("theme", v)} />
        </Field>
        <Field label="Origem">
          <Input
            value={info.origin || ""}
            readOnly={!isEditMode}
            maxLength={50}
            placeholder="ex.: Porto de Ardis"
            onChange={(e) => setInfo("origin", e.target.value)}
            className="h-10"
          />
        </Field>
      </div>
    </SectionCard>
  );
}
