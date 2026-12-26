import React, { useEffect, useState } from "react";
import { StatefulButton } from "@/components/ui/fx-buttons";
import { Copy, Globe, Link2Off, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { SHARES_AVAILABLE, createShare, revokeShare, shareToken, shareUrl } from "@local-db/shares";

/** Link público da ficha, só para ver. O dono cria e desliga quando quiser. */
export default function ShareSheetButton({ charId, name, open: openProp, onOpenChange, trigger = true }) {
  // `open`/`onOpenChange`: aberto de fora (menu "⋯" da ficha); `trigger={false}` esconde o botão.
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [token, setToken] = useState(undefined); // undefined = carregando
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open || !charId) return;
    setToken(undefined);
    shareToken(charId).then(setToken, () => setToken(null));
  }, [open, charId]);
  if (!SHARES_AVAILABLE || !charId) return null;
  const run = async (fn) => {
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const url = token ? shareUrl(token) : "";
  const copy = () => navigator.clipboard.writeText(url);
  return (
    <>
      {trigger && (
<Button variant="outline" size="sm" onClick={() => setOpen(true)} title="Link para mostrar a ficha a quem não está na mesa">
        <Share2 /> Compartilhar
      </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="tw sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Link público da ficha</DialogTitle>
            <DialogDescription>
              Quem tiver o link vê {name || "o personagem"} sem entrar na conta, mas não muda nada. Suas mesas e as anotações da ficha não aparecem.
            </DialogDescription>
          </DialogHeader>
          {token === undefined ? (
            <p className="m-0 text-sm text-muted-foreground">Carregando…</p>
          ) : token ? (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Input readOnly value={url} aria-label="Link público" onFocus={(e) => e.target.select()} />
                <StatefulButton onClick={copy} busy={<><Copy /> Copiar</>} done="Copiado"><Copy /> Copiar</StatefulButton>
              </div>
              <p className="m-0 flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300"><Globe className="size-3.5" /> Ligado. Mudanças na ficha aparecem no link em até um minuto.</p>
            </div>
          ) : (
            <p className="m-0 rounded-xl border border-dashed p-3 text-sm text-muted-foreground">Nenhum link ligado agora.</p>
          )}
          <DialogFooter>
            {token ? (
              <Button variant="outline" disabled={busy} onClick={() => run(async () => (await revokeShare(charId), setToken(null), toast.success("Link desligado. Quem tinha não abre mais.")))}>
                <Link2Off /> Desligar o link
              </Button>
            ) : (
              <Button disabled={busy || token === undefined} onClick={() => run(async () => setToken(await createShare(charId)))}>
                <Globe /> Criar link
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
