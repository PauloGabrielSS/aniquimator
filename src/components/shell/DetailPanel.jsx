import React from "react";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useMedia } from "@/hooks/useMedia";
import { cn } from "@/lib/utils";

/**
 * Painel de detalhes de um item da ficha (habilidade, laço…): abre ao lado no
 * computador e sobe de baixo no celular. `hero` é o topo colorido; o resto rola.
 */
export default function DetailPanel({ open, onOpenChange, title, description, hero, children, footer }) {
  const wide = useMedia("(min-width: 640px)");
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={wide ? "right" : "bottom"}
        className={cn("tw gap-0 overflow-hidden p-0", wide ? "w-full sm:max-w-md" : "max-h-[88dvh] rounded-t-2xl")}
      >
        <SheetTitle className="sr-only">{title}</SheetTitle>
        <SheetDescription className="sr-only">{description || title}</SheetDescription>
        {!wide && <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-muted-foreground/30" />}
        {hero}
        <div className="aq-scroll-fade min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3">{footer}</div>}
      </SheetContent>
    </Sheet>
  );
}
