import React from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

/**
 * Janela de detalhes de um item da ficha (habilidade, laço…), no meio da tela.
 * `hero` é o topo colorido; o resto rola; `footer` fica preso embaixo.
 */
export default function DetailPanel({ open, onOpenChange, title, description, hero, children, footer }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent bottomSheet={false} className="tw flex max-h-[min(88dvh,760px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-lg">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description || title}</DialogDescription>
        {hero}
        <div className="aq-scroll-fade min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex flex-wrap items-center gap-2 border-t px-5 py-3">{footer}</div>}
      </DialogContent>
    </Dialog>
  );
}
