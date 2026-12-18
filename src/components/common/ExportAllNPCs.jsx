import React, { useState } from "react";
import JSZip from "jszip";
import { FileArchive, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import useDownload from "../../hooks/useDownload";

/** Baixa os NPCs da lista (com os filtros e a pasta atuais) num .zip, um JSON por NPC. */
export default function ExportAllNPCs({ npcs = [] }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [download] = useDownload();
  const n = npcs.length;

  const run = async () => {
    setBusy(true);
    try {
      const zip = new JSZip();
      const used = {};
      npcs.forEach((npc) => {
        const base = (npc.name || "npc").replace(/[^\p{L}\p{N} _-]/gu, "").trim().replace(/\s+/g, "_").toLowerCase() || "npc";
        used[base] = (used[base] || 0) + 1; // dois NPCs com o mesmo nome não se sobrescrevem
        zip.file(`${base}${used[base] > 1 ? `_${used[base]}` : ""}.json`, JSON.stringify(npc, null, 2));
      });
      download(URL.createObjectURL(await zip.generateAsync({ type: "blob" })), "npcs.zip");
      setOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" disabled={!n} onClick={() => setOpen(true)}>
        <FileArchive /> Exportar lista
      </Button>
      <Dialog open={open} onOpenChange={(v) => !busy && setOpen(v)}>
        <DialogContent className="tw sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Exportar {n} {n === 1 ? "NPC" : "NPCs"}?</DialogTitle>
            <DialogDescription>Baixa um arquivo .zip com um JSON para cada NPC que aparece na lista agora, com a pasta e os filtros escolhidos.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" disabled={busy} onClick={() => setOpen(false)}>Cancelar</Button>
            <Button disabled={busy} onClick={run}>{busy && <Loader2 className="animate-spin" />} Exportar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
