// O que o mestre mostra à mesa (imagem ou texto) e os tipos da mesa. Fica fora do TablePanel
// porque o TableLive, sempre carregado, só precisa disto; o painel inteiro carrega sob demanda.
import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface TableClock { id: string; name: string; sections: number; filled: number; public?: boolean }
export interface Handout { id: string; title: string; text: string; image: string | null; shownAt: number | null }
export interface TableState { v: string; clocks: TableClock[]; handouts: Handout[]; shops: any[]; next: any; call: any }

export const handoutName = (h: Handout) => h.title || (h.image ? "Imagem" : h.text.slice(0, 40));

/** O que o mestre mostrou, em tamanho grande. */
export function HandoutViewer({ handout, from, onClose }: { handout: Handout | null; from?: string; onClose: () => void }) {
  // Guarda o último para a janela não esvaziar enquanto fecha.
  const last = React.useRef(handout);
  if (handout) last.current = handout;
  const h = handout || last.current;
  return (
    <Dialog open={!!handout} onOpenChange={(v) => !v && onClose()}>
      <DialogContent bottomSheet={false} className="tw max-h-[94vh] w-fit min-w-[min(92vw,360px)] max-w-[min(96vw,1100px)] gap-3 overflow-y-auto p-4 sm:max-w-[min(96vw,1100px)]">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="break-words">{h ? handoutName(h) : ""}</DialogTitle>
          <DialogDescription>{from || "Só você vê até mostrar à mesa."}</DialogDescription>
        </DialogHeader>
        {h?.image && (
          <a href={h.image} target="_blank" rel="noreferrer" title="Abrir em tamanho original" className="mx-auto block overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <img src={h.image} alt={h.title || "Imagem mostrada pelo mestre"} className="max-h-[72vh] max-w-full object-contain" />
          </a>
        )}
        {h?.text && <p className="m-0 max-w-prose whitespace-pre-wrap break-words text-sm leading-relaxed">{h.text}</p>}
      </DialogContent>
    </Dialog>
  );
}
