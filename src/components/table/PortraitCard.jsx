import React, { useSyncExternalStore } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";

// Cartão com o retrato de um personagem no meio da tela. Abre de qualquer lugar com
// showPortrait({ name, img, sub, by }); <PortraitHost /> fica montado uma vez.
let current = null;
const subs = new Set();
const emit = () => subs.forEach((fn) => fn());
export const showPortrait = (card) => {
  current = card;
  emit();
};
const close = () => showPortrait(null);
const subscribe = (fn) => (subs.add(fn), () => subs.delete(fn));

export function PortraitCardView({ card }) {
  return (
    <>
      <div className="relative aspect-[5/6] w-full bg-muted">
        {card.img ? (
          <img src={card.img} alt={`Retrato de ${card.name}`} className="absolute inset-0 size-full object-cover" />
        ) : (
          <span className="absolute inset-0 grid place-items-center text-5xl font-bold text-muted-foreground">{(card.name || "?").slice(0, 2).toUpperCase()}</span>
        )}
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/75 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-0.5 p-5 text-white">
          {card.by && <span className="text-xs font-medium text-white/80">{card.by}</span>}
          <DialogTitle className="text-2xl font-semibold leading-tight text-white [overflow-wrap:anywhere]">{card.name}</DialogTitle>
          {card.sub && <span className="text-sm text-white/85">{card.sub}</span>}
        </div>
      </div>
    </>
  );
}

export default function PortraitHost() {
  const card = useSyncExternalStore(subscribe, () => current);
  return (
    <Dialog open={!!card} onOpenChange={(v) => !v && close()}>
      <DialogContent className="tw gap-0 overflow-hidden p-0 sm:max-w-sm">
        <DialogDescription className="sr-only">Retrato do personagem</DialogDescription>
        {card && <PortraitCardView card={card} />}
      </DialogContent>
    </Dialog>
  );
}
