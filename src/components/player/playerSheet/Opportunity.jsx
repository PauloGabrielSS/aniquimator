import React, { useState } from "react";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { OPPORTUNITIES } from "../../../libs/opportunities";

export function OpportunityList() {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {OPPORTUNITIES.map(([name, text]) => (
        <li key={name} className="rounded-xl border px-3 py-2 text-left text-sm">
          <p className="font-semibold">{name}</p>
          <p>{text}</p>
        </li>
      ))}
    </ul>
  );
}

/** Aparece junto de um sucesso ou falha crítica e abre a lista de oportunidades. */
export default function OpportunityButton({ fail, className }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("mt-1 text-xs font-normal tracking-normal", className)}>
      <p className="text-foreground">{fail ? "Ganhe 1 Ponto de Fabula. Quem controla a oposição recebe uma oportunidade." : "Você ganhou uma oportunidade."}</p>
      <Button type="button" size="sm" variant="outline" className="mt-1.5 text-foreground" onClick={() => setOpen(true)}>
        <Sparkles /> Ver oportunidades
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw max-h-[88vh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Oportunidades</DialogTitle>
            <DialogDescription>Escolha uma ou invente outra que combine com a cena. O mestre dá a palavra final. Livro Básico, p. 41.</DialogDescription>
          </DialogHeader>
          <OpportunityList />
        </DialogContent>
      </Dialog>
    </div>
  );
}
