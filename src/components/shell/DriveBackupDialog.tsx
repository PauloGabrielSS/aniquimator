import * as React from "react";
import { CloudDownload, CloudUpload, HardDrive, LoaderCircle, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CLOUD } from "@local-db/config";
import { importBackup, restoreBackup } from "@local-db/backup";
import {
  authorize,
  disconnectDrive,
  driveState,
  getRemoteBackup,
  loadFromDrive,
  saveToDrive,
  setAutoBackup,
  subscribeDrive,
} from "@/lib/googleDrive";
import { toast } from "./toast";

type RemoteFile = { id: string; modifiedTime?: string; size?: string } | null;

const when = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" }) : "—";
const kb = (n?: number | string) => (n ? `${Math.max(1, Math.round(Number(n) / 1024))} KB` : "");

export function useDriveState() {
  const [st, setSt] = React.useState(driveState);
  React.useEffect(() => subscribeDrive(setSt), []);
  return st;
}

export default function DriveBackupDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const st = useDriveState();
  const [busy, setBusy] = React.useState<null | "connect" | "save" | "restore" | "check">(null);
  const [remote, setRemote] = React.useState<RemoteFile | undefined>(undefined);
  const [confirm, setConfirm] = React.useState(false);

  const check = React.useCallback(async () => {
    setBusy("check");
    try {
      setRemote(await getRemoteBackup());
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  }, []);

  React.useEffect(() => {
    if (open && st.authorized && remote === undefined) check();
    if (!open) setConfirm(false);
  }, [open, st.authorized, remote, check]);

  const run = async (kind: "connect" | "save" | "restore", fn: () => Promise<void>) => {
    setBusy(kind);
    try {
      await fn();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const connect = () =>
    run("connect", async () => {
      await authorize();
      toast.success("Google Drive conectado");
      setRemote(await getRemoteBackup());
    });

  const save = () =>
    run("save", async () => {
      const last = await saveToDrive();
      toast.success(`Backup salvo no Drive${last.count != null ? ` (${last.count} ficha(s))` : ""}`);
      if (!last.planB) toast("O backup foi salvo, mas a cópia para o Fultimator não. Ela é enviada no próximo.");
      setRemote(await getRemoteBackup());
    });

  const restore = () =>
    run("restore", async () => {
      const { bytes } = await loadFromDrive();
      if (CLOUD) {
        toast.success(await importBackup(bytes));
      } else {
        await restoreBackup(bytes);
        toast.success("Backup do Drive restaurado. Recarregando…");
        setTimeout(() => window.location.reload(), 900);
      }
      setConfirm(false);
    });

  const authorized = st.authorized;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <HardDrive className="size-5 text-primary" /> Backup no Google Drive
          </DialogTitle>
          <DialogDescription>
            Guarde uma cópia das suas fichas no seu Drive e recupere em qualquer aparelho, só entrando com a mesma conta Google.
          </DialogDescription>
        </DialogHeader>

        {!st.available ? (
          <p className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5 text-sm">
            O backup no Google Drive ainda não foi ativado neste site. Use <b>Exportar backup</b> por enquanto.
          </p>
        ) : !authorized ? (
          <div className="space-y-3">
            <Button className="w-full" onClick={connect} disabled={busy === "connect"}>
              {busy === "connect" ? <LoaderCircle className="animate-spin" /> : <GoogleG />}
              {st.connected ? "Reconectar ao Google Drive" : "Conectar ao Google Drive"}
            </Button>
            {st.connected && st.email && <p className="text-center text-xs text-muted-foreground">Conta: {st.email}</p>}
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="mt-px size-3.5 shrink-0 text-primary" />
              O Aniquimator só consegue ver os arquivos que ele mesmo cria. O resto do seu Drive continua privado.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
              <span className="min-w-0 truncate">
                <span className="text-muted-foreground">Conectado</span> {st.email && <b className="font-medium">{st.email}</b>}
              </span>
              <button
                type="button"
                onClick={() => {
                  disconnectDrive();
                  setRemote(undefined);
                  toast("Google Drive desconectado");
                }}
                className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground hover:text-destructive"
              >
                <LogOut className="size-3.5" /> Desconectar
              </button>
            </div>

            <div className="rounded-lg bg-muted/50 px-3 py-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">Backup no Drive</span>
                <button type="button" onClick={check} aria-label="Atualizar" className="text-muted-foreground hover:text-foreground">
                  <RefreshCw className={cn("size-3.5", busy === "check" && "animate-spin")} />
                </button>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {remote === undefined
                  ? "Verificando…"
                  : remote
                    ? `Último: ${when(remote.modifiedTime)} · ${kb(remote.size)}`
                    : "Nenhum backup ainda."}
              </p>
              <p className="mb-0 mt-1.5 text-xs text-muted-foreground">
                Vai junto o arquivo <b>Aniquimator - para o Fultimator.zip</b>, com as fichas prontas para importar lá se o Aniquimator sair do ar.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button onClick={save} disabled={!!busy}>
                {busy === "save" ? <LoaderCircle className="animate-spin" /> : <CloudUpload />} Salvar agora
              </Button>
              <Button variant="outline" onClick={() => setConfirm(true)} disabled={!!busy || !remote}>
                <CloudDownload /> Restaurar
              </Button>
            </div>

            {confirm && (
              <div className="space-y-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                <p>
                  {CLOUD
                    ? "As fichas do backup serão enviadas para a sua conta (fichas iguais são atualizadas)."
                    : "Tudo neste navegador será trocado pelo backup do Drive. O que não estiver no backup será perdido."}
                </p>
                <div className="flex justify-end gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
                    Cancelar
                  </Button>
                  <Button size="sm" onClick={restore} disabled={busy === "restore"}>
                    {busy === "restore" && <LoaderCircle className="animate-spin" />} Restaurar do Drive
                  </Button>
                </div>
              </div>
            )}

            <label className="flex items-start justify-between gap-3 rounded-lg border p-3">
              <span>
                <span className="block text-sm font-medium">Backup automático</span>
                <span className="block text-xs text-muted-foreground">
                  Enquanto conectado, salva no Drive a cada 5 minutos (se algo mudou) e ao fechar a aba.
                </span>
              </span>
              <Switch checked={st.auto} onCheckedChange={setAutoBackup} />
            </label>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function GoogleG() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden="true">
      <path fill="#fff" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.8 3-4.4 3-7.3Z" />
      <path fill="#fff" opacity=".85" d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z" />
      <path fill="#fff" opacity=".7" d="M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9.1L6.4 14Z" />
      <path fill="#fff" opacity=".55" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6Z" />
    </svg>
  );
}
