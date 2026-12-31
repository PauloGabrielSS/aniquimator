// Quem está no combate (ou no cenário) e ainda fora do mapa: arraste um rosto para o ponto certo, ou toque para pôr no meio.
import React, { useState } from "react";
import { ChevronDown, EyeOff, MapPinPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTokenDrag } from "./NpcDrag";

function Face({ t, onPlace }) {
  const { ref, dragging, handlers } = useTokenDrag(t);
  return (
    <button
      ref={ref}
      {...handlers}
      type="button"
      data-tray={t.key}
      onClick={() => onPlace(t.key)}
      title={`${t.name}: arraste para o mapa`}
      aria-label={`Pôr ${t.name} no mapa`}
      className={cn("flex w-15 cursor-grab touch-none flex-col items-center gap-0.5 rounded-lg p-1 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing", dragging && "opacity-40")}
    >
      <span className={cn("relative grid size-10 place-items-center overflow-hidden rounded-full border-2 bg-muted text-sm font-bold", t.side === "npc" ? "border-rose-500" : "border-emerald-500")}>
        {t.img ? <img src={t.img} alt="" draggable={false} className="size-full object-cover" /> : (t.name || "?").trim()[0]?.toUpperCase()}
        {t.hidden && <EyeOff className="absolute bottom-0 right-0 size-3.5 rounded-full bg-background p-0.5" aria-hidden />}
      </span>
      <span className="w-full truncate text-center text-[0.6875rem] font-medium leading-tight">{t.name}</span>
    </button>
  );
}

export default function MapTray({ tokens, onPlace, onAll, className }) {
  const [open, setOpen] = useState(true);
  return (
    <section aria-label="Fora do mapa" className={cn("pointer-events-auto max-w-full rounded-xl", className, open && "w-[17rem]")}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-8 w-full items-center gap-1.5 rounded-xl px-2.5 text-left text-xs font-semibold outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
        <MapPinPlus className="size-4" /> <span className="flex-1">{tokens.length} fora do mapa</span> <ChevronDown className={cn("size-3.5 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-col gap-1 border-t p-1.5">
          <div className="flex max-h-36 flex-wrap overflow-y-auto">{tokens.map((t) => <Face key={t.key} t={t} onPlace={onPlace} />)}</div>
          <button type="button" onClick={onAll} className="flex min-h-8 items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><Users className="size-3.5" /> Pôr todos</button>
        </div>
      )}
    </section>
  );
}
