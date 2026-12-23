import React, { useState } from "react";
import { ExternalLink, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { firestore } from "@/firebase";
import { doc } from "@local-db/firestore";
import { useDocumentData } from "@local-db/hooks-firestore";
import { useAutoSave } from "@/hooks/useAutoSave";
import CompactSheet from "../player/playerSheet/CompactSheet";

/**
 * Ficha compacta de um jogador, no lugar da ficha do NPC, para o mestre consultar
 * no meio do combate (clicando no personagem na ordem do combate). Abre só para ler;
 * "Editar como mestre" grava na ficha do jogador, como na página da ficha.
 */
export default function PcDetail({ id, isMobile, width, onClose, onOpenFull }) {
  const ref = doc(firestore, "player-personal", id);
  const [pc, loading] = useDocumentData(ref, { idField: "id" });
  const [draft, setDraft] = useState(null);
  const [edit, setEdit] = useState(false);
  useAutoSave(ref, pc, draft, setDraft, edit);
  const player = draft || pc;
  const name = player?.name || (loading ? "Carregando…" : "Ficha indisponível");

  const content = (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <p className="m-0 truncate text-base font-semibold">{name}</p>
            <p className="m-0 text-xs text-muted-foreground">{edit ? "Editando como mestre: as mudanças vão para a ficha do jogador." : "Só para consultar. Ligue Editar para mexer na ficha."}</p>
          </div>
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Fechar a ficha"><X /></Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {player && (
            <label className="flex cursor-pointer items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-medium" title="Gravar mudanças na ficha do jogador">
              <Pencil className="size-3.5" /> Editar
              <Switch checked={edit} onCheckedChange={setEdit} aria-label="Editar como mestre" />
            </label>
          )}
          <Button size="sm" variant="outline" onClick={onOpenFull}><ExternalLink /> Ficha completa</Button>
        </div>
      </div>
      <div className="aq-scroll-fade -mx-1 min-h-0 flex-1 overflow-y-auto px-1 pb-2">
        {player ? (
          <CompactSheet player={player} setPlayer={setDraft} isEditMode={edit} uid={player.uid} />
        ) : (
          <p className="m-0 py-8 text-center text-sm text-muted-foreground">{loading ? "Carregando a ficha…" : "Não deu para abrir esta ficha. Ela pode ter saído da mesa."}</p>
        )}
      </div>
    </>
  );

  if (isMobile)
    return (
      <Dialog open onOpenChange={(v) => !v && onClose()}>
        <DialogContent bottomSheet={false} showCloseButton={false} className="tw flex h-[100dvh] max-h-none w-screen max-w-none flex-col gap-3 rounded-none border-0 p-3 sm:max-w-none">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          <DialogDescription className="sr-only">Ficha compacta do jogador</DialogDescription>
          {content}
        </DialogContent>
      </Dialog>
    );
  return (
    <aside style={{ width }} aria-label={`Ficha de ${name}`} className="tw flex h-full min-w-[300px] shrink-0 flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground">
      {content}
    </aside>
  );
}
