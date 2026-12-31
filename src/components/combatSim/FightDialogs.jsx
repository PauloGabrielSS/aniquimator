// Encerrar o combate sem sair do mapa (o cenário continua aberto) e a barra de baixo do cenário.
import React, { useEffect, useState } from "react";
import { Flag, LogOut, Map as MapIcon, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";

/** `down`: quantos adversários caíram e estão no mapa. `scene`: dá para voltar ao cenário. `live`: aberto para a mesa. */
export function EndFightDialog({ open, onClose, down, scene, live, onEnd, onSummary }) {
  const [clear, setClear] = useState(true);
  useEffect(() => {
    if (open) setClear(true);
  }, [open]);
  const end = (stay) => (onClose(), onEnd({ stay, clear: clear && down > 0 }));
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Encerrar o combate?</DialogTitle>
          <DialogDescription>
            A rodada, a vez e a Iniciativa recomeçam do zero. PV, PM e condições ficam como estão.{scene ? " O cenário continua aberto, com o mapa e os tokens." : ""}
          </DialogDescription>
        </DialogHeader>
        {scene && down > 0 && (
          <label className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium">
            Tirar {down === 1 ? "o adversário caído" : `os ${down} adversários caídos`}
            <Switch checked={clear} onCheckedChange={setClear} aria-label="Tirar os adversários caídos" />
          </label>
        )}
        <div className="flex flex-col gap-2">
          {scene && <Button className="h-11" onClick={() => end(true)}><MapIcon /> Encerrar e voltar ao cenário</Button>}
          {live ? <Button className="h-11" variant={scene ? "outline" : "default"} onClick={() => end(false)}><LogOut /> Encerrar e fechar para a mesa</Button> : !scene && <Button className="h-11" onClick={() => end(false)}><Flag /> Encerrar o combate</Button>}
          <Button variant="ghost" onClick={() => (onClose(), onSummary())}>Ver o resumo e as recompensas antes</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Barra de baixo do cenário (sem combate). `onStart` só existe para o mestre. */
export function SceneDock({ full, onStart, onLeave, children }) {
  return (
    <div data-bottom-bar role="toolbar" aria-label="Cenário" className={cn("tw pointer-events-none fixed inset-x-0 bottom-3 flex justify-center px-3", full ? "z-[1120]" : "z-40")}>
      <div className="pointer-events-auto flex max-w-full items-center gap-2 rounded-2xl border bg-background/95 p-1.5 text-foreground shadow-lg backdrop-blur">
        <span className="flex min-w-0 items-center gap-2 px-2 text-sm font-medium"><MapIcon className="size-4 shrink-0 text-primary" /> <span className="truncate">Explorando o cenário</span></span>
        {children}
        {onLeave && <Button size="sm" variant="ghost" onClick={onLeave}><LogOut /> Sair</Button>}
        {onStart && <Button onClick={onStart}><Swords /> Iniciar confronto</Button>}
      </div>
    </div>
  );
}
