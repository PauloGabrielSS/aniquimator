import * as React from "react";
import { FileArchive, LoaderCircle } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { exportFultimator } from "@local-db/backup";
import { toast } from "./toast";

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Baixa as fichas no formato do Fultimator, sem precisar do Google Drive. */
export default function FultimatorDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [busy, setBusy] = React.useState(false);
  const run = async () => {
    setBusy(true);
    try {
      const r = await exportFultimator();
      if (!r.players && !r.npcs) return toast("Você ainda não tem personagens nem NPCs para baixar.");
      toast.success(`${count(r.players, "personagem", "personagens")} e ${count(r.npcs, "NPC", "NPCs")} no .zip`);
      if (r.trimmed.length) toast(`Foram sem a imagem, que passava do limite do Fultimator: ${r.trimmed.join(", ")}.`);
      if (r.failed.length) toast.error(`Não deu para converter: ${r.failed.join(", ")}.`);
      onOpenChange(false);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !busy && onOpenChange(v)}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Baixar para o Fultimator</DialogTitle>
          <DialogDescription>Um plano B para jogar se o Aniquimator sair do ar: um .zip com um arquivo para cada personagem e NPC seu, no formato que o Fultimator importa.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm text-muted-foreground">
          <li>Grupos, chat, lojas, combates e companheiros não vão.</li>
          <li>Itens, medidas e Poder Zero viram uma anotação. Classes que só existem aqui vão como classe própria.</li>
          <li>As instruções para importar estão no LEIA-ME, dentro do .zip.</li>
          <li>Para recuperar tudo no Aniquimator, o arquivo certo continua sendo o de Exportar backup.</li>
        </ul>
        <DialogFooter>
          <Button variant="ghost" disabled={busy} onClick={() => onOpenChange(false)}>Cancelar</Button>
          <Button disabled={busy} onClick={run}>{busy ? <LoaderCircle className="animate-spin" /> : <FileArchive />} Baixar .zip</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
