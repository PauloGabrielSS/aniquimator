import React, { useState } from "react";
import { Check, Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { askFabula } from "@/components/shell/ConfirmHost";
import { fabulaPoints } from "../../../libs/fabula";
import { bondsOf } from "../../battle/CheckForm";

/**
 * Evocar um Laço antes de rolar (Livro Básico, p. 47): um só, por 1 Ponto de Fabula, soma a força dele ao teste.
 * `button` fica na ilha, ao lado de rolar, e abre a lista; `confirm(run)` pergunta antes de gastar, se a pessoa pediu.
 * Quem rola desconta o ponto.
 */
export default function useEvokeBond(player) {
  const [name, setName] = useState("");
  const [open, setOpen] = useState(false);
  const bonds = bondsOf(player).filter((b) => b.value > 0).sort((a, b) => b.value - a.value);
  const fp = fabulaPoints(player);
  const bond = fp > 0 ? bonds.find((b) => b.name === name) || null : null;
  const pick = (v) => {
    setName(v === name ? "" : v);
    setOpen(false);
  };
  const button = bonds.length > 0 && (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button size={bond ? "default" : "icon"} variant={bond ? "secondary" : "outline"} className={cn("rounded-full", bond && "px-3 text-primary")}
          aria-label={bond ? `Laço com ${bond.name}, +${bond.value}: trocar` : "Evocar Laço"} title={bond ? `Laço com ${bond.name}` : "Evocar Laço"}>
          <Link2 className="size-4" />{bond && <span className="tabular-nums">+{bond.value}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="tw z-[1200] w-64 p-1.5">
        <p className="m-0 flex items-baseline justify-between gap-2 px-2 py-1 text-xs"><b className="font-semibold">Evocar Laço</b><span className="tabular-nums text-muted-foreground">{fp > 0 ? `gasta 1 de ${fp} PF` : "sem Pontos de Fabula"}</span></p>
        <div role="group" aria-label="Laço para evocar" className="max-h-56 overflow-y-auto">
          {bonds.map((b) => (
            <button key={b.name} type="button" aria-pressed={bond?.name === b.name} disabled={fp < 1} onClick={() => pick(b.name)}
              className={cn("flex min-h-9 w-full items-center gap-2 rounded-md px-2 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring disabled:opacity-45", bond?.name === b.name ? "bg-primary/12 font-semibold" : "hover:bg-muted")}>
              <span className="min-w-0 flex-1 truncate">{b.name}</span>
              {bond?.name === b.name && <Check className="size-4 shrink-0 text-primary" />}
              <span className="shrink-0 tabular-nums text-muted-foreground">+{b.value}</span>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
  return { bond, button, clear: () => setName(""), confirm: (run) => (bond ? askFabula(run, `Para somar o Laço com ${bond.name} (+${bond.value}) ao teste.`) : run()) };
}
