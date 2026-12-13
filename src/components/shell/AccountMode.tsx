import * as React from "react";
import { CloudOff, CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { CLOUD, GUEST, setGuestMode, wasGuestHere } from "@local-db/config";
import {
  countLocalDocs,
  localUploadState,
  setLocalUploadState,
  uploadLocalData,
} from "@local-db/backup";
import { toast } from "./toast";

/** Etiqueta na barra para quem está usando sem conta. */
export function GuestBadge() {
  if (!GUEST) return null;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 border-amber-500/40 text-amber-700 hover:bg-amber-500/10 dark:text-amber-300"
          onClick={() => setGuestMode(false)}
        >
          <CloudOff className="size-3.5" />
          <span className="hidden sm:inline">Sem conta</span>
          <span className="sm:hidden">Entrar</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">
        Suas fichas estão só neste navegador e podem se perder se os dados do navegador forem limpos.
        Clique para entrar ou criar uma conta e guardá-las na nuvem.
      </TooltipContent>
    </Tooltip>
  );
}

/**
 * Depois de entrar com conta: se este navegador tem fichas criadas sem conta,
 * pergunta (uma vez) se deve enviá-las para a conta.
 */
export function LocalUploadPrompt() {
  const [count, setCount] = React.useState(0);
  const [open, setOpen] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (!CLOUD || !wasGuestHere() || localUploadState()) return;
    let alive = true;
    countLocalDocs()
      .then((n) => {
        if (alive && n > 0) {
          setCount(n);
          setOpen(true);
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const upload = async () => {
    setBusy(true);
    try {
      const { imported, skipped } = await uploadLocalData();
      toast.success(
        skipped
          ? `${imported} ficha(s) enviada(s); ${skipped} ignorada(s)`
          : `${imported} ficha(s) enviada(s) para a sua conta`
      );
      setOpen(false);
    } catch (e) {
      toast.error(`Não foi possível enviar: ${(e as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent className="tw">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <CloudUpload className="size-5 text-primary" /> Enviar fichas deste aparelho?
          </AlertDialogTitle>
          <AlertDialogDescription>
            Encontramos {count} ficha(s) criada(s) sem conta neste navegador. Enviá-las para a sua conta
            deixa tudo guardado na nuvem e disponível em qualquer aparelho. As cópias deste navegador
            continuam aqui.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel
            onClick={() => {
              setLocalUploadState("dismissed");
            }}
          >
            Não enviar
          </AlertDialogCancel>
          <AlertDialogAction
            disabled={busy}
            onClick={(e) => {
              e.preventDefault();
              upload();
            }}
          >
            Enviar para a conta
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
