import * as React from "react";
import { StatefulButton } from "@/components/ui/fx-buttons";
import { Copy, Eye, Globe, Link2Off } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { SHARES_AVAILABLE, createWatch, revokeWatch, watchToken, watchUrl } from "@local-db/shares";

/** Link de espectador: quem tiver assiste ao combate da mesa sem conta. Só o mestre cria e desliga. */
export default function WatchLinkButton({ groupId, name }: { groupId: string; name: string }) {
  const [open, setOpen] = React.useState(false);
  const [token, setToken] = React.useState<string | null | undefined>(undefined);
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setToken(undefined);
    watchToken(groupId).then(setToken, () => setToken(null));
  }, [open, groupId]);
  if (!SHARES_AVAILABLE) return null;
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const url = token ? watchUrl(token) : "";
  const copy = () => navigator.clipboard.writeText(url);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} title="Link para alguém sem conta assistir ao combate">
        <Eye /> Espectadores
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Link de espectador</DialogTitle>
            <DialogDescription>
              Quem tiver o link assiste a {name} sem conta: o combate aberto para a mesa, o que você mostrou e os relógios liberados, como um jogador vê. Personagens ocultos, pedidos, chat e fichas não aparecem.
            </DialogDescription>
          </DialogHeader>
          {token === undefined ? (
            <p className="m-0 text-sm text-muted-foreground">Carregando…</p>
          ) : token ? (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Input readOnly value={url} aria-label="Link de espectador" onFocus={(e) => e.target.select()} />
                <StatefulButton onClick={copy} busy={<><Copy /> Copiar</>} done="Copiado"><Copy /> Copiar</StatefulButton>
              </div>
              <p className="m-0 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300"><Globe className="size-3.5" /> Ligado. Bom para quem assiste, para gravar ou para uma transmissão.</p>
            </div>
          ) : (
            <p className="m-0 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Nenhum link ligado agora.</p>
          )}
          <DialogFooter>
            {token ? (
              <Button variant="outline" disabled={busy} onClick={() => run(async () => (await revokeWatch(groupId), setToken(null), toast.success("Link desligado. Quem tinha não abre mais.")))}>
                <Link2Off /> Desligar o link
              </Button>
            ) : (
              <Button disabled={busy || token === undefined} onClick={() => run(async () => setToken(await createWatch(groupId)))}>
                <Globe /> Criar link
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
