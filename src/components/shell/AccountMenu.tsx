import * as React from "react";
import { appConfirm } from "@/components/shell/appDialog";
import {
  Download,
  Upload,
  Merge,
  UserPen,
  LogOut,
  LogIn,
  HardDrive,
  MonitorDown,
  Settings2,
  Database,
  Link2,
  ArrowLeftRight,
} from "lucide-react";
import ConnectedAccountsDialog from "./ConnectedAccountsDialog";
import DriveBackupDialog from "./DriveBackupDialog";
import ProfileDialog from "./ProfileDialog";
import SwitchAccountDialog, { useSavedAccounts } from "./SwitchAccountDialog";
import { syncProfile } from "@local-db/profile";
import { startPresence } from "@local-db/presence";
import { IS_AUX } from "@/lib/desktopNotify";
import { useAuthState } from "@local-db/hooks-auth";
import { auth } from "@/firebase";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getCurrentUser, setLocalUserName, signOut } from "@local-db/auth";
import { exportBackup, importBackup, restoreBackup } from "@local-db/backup";
import { CLOUD, GUEST, setGuestMode } from "@local-db/config";
import { toast } from "./toast";
import { desktop, isWindows } from "@/lib/desktop";
import NameDialog from "./NameDialog";
import { goTo } from "@/lib/appUrl";

// As configurações só carregam na primeira vez que a pessoa abre (ficam montadas depois, para a animação de fechar).
const SettingsDialog = React.lazy(() => import("./SettingsDialog"));

export function initials(name?: string | null) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function AccountMenu() {
  useAuthState(auth); // re-renderiza quando nome/foto mudam
  const user = getCurrentUser() as
    | { displayName?: string; email?: string; photoURL?: string }
    | null;
  const [profileOpen, setProfileOpen] = React.useState(false);
  React.useEffect(() => {
    if (CLOUD) {
      syncProfile().catch(() => {});
      if (!IS_AUX) startPresence(); // outra janela do app: a presença é da principal
    }
  }, []);
  const fileRef = React.useRef<HTMLInputElement | null>(null);
  const [nameOpen, setNameOpen] = React.useState(false);
  const [driveOpen, setDriveOpen] = React.useState(false);
  const [prefsOpen, setPrefsOpen] = React.useState(false);
  const [prefsSeen, setPrefsSeen] = React.useState(false);
  React.useEffect(() => void (prefsOpen && setPrefsSeen(true)), [prefsOpen]);
  const [accountsOpen, setAccountsOpen] = React.useState(false);
  const [switchOpen, setSwitchOpen] = React.useState(false);
  const others = useSavedAccounts();
  const modeRef = React.useRef<"merge" | "replace">("merge");
  const handleExport = async () => {
    try {
      toast("Preparando backup…");
      const count = await exportBackup();
      toast.success(count === null ? "Backup exportado" : `Backup exportado (${count} ficha(s))`);
    } catch (e) {
      toast.error(`Erro ao exportar: ${(e as Error).message}`);
    }
  };

  const pick = (mode: "merge" | "replace") => {
    modeRef.current = mode;
    fileRef.current?.click();
  };

  const onFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (modeRef.current === "replace") {
        const ok = await appConfirm({ title: "Substituir todos os seus dados por este backup?", text: "O que não estiver no arquivo será perdido. Se tiver dúvida, exporte um backup antes.", ok: "Substituir", danger: true });
        if (!ok) return;
        await restoreBackup(bytes);
        toast.success("Backup restaurado");
      } else {
        toast("Importando…");
        toast.success(await importBackup(bytes));
      }
    } catch (e) {
      toast.error(`Erro ao importar: ${(e as Error).message}`);
    }
  };

  const rename = () => {
    setNameOpen(true);
  };

  const logout = async () => {
    const text = others.length ? "As outras contas salvas continuam neste aparelho." : undefined;
    if (await appConfirm({ title: "Sair desta conta neste aparelho?", text, ok: "Sair", danger: true })) await signOut();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rounded-full" aria-label="Conta e backup">
            <Avatar className="size-8">
              {user?.photoURL && <AvatarImage src={user.photoURL} alt="" />}
              <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                {initials(user?.displayName || user?.email)}
              </AvatarFallback>
            </Avatar>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          {user && (
            <>
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-medium">{user.displayName || "Você"}</p>
                {user.email && (
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                )}
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
            </>
          )}
          {GUEST && (
            <>
              <DropdownMenuItem onSelect={() => setGuestMode(false)}>
                <LogIn /> Entrar ou criar conta
              </DropdownMenuItem>
              <p className="px-2 pb-1.5 text-xs text-muted-foreground">
                Sem conta, as fichas ficam só neste navegador.
              </p>
              <DropdownMenuSeparator />
            </>
          )}
          {CLOUD && (
            <DropdownMenuItem onSelect={() => setProfileOpen(true)}>
              <UserPen /> Meu perfil
            </DropdownMenuItem>
          )}
          {CLOUD && (
            <DropdownMenuItem onSelect={() => setSwitchOpen(true)}>
              <ArrowLeftRight /> Trocar de conta
              {others.length > 0 && <span className="ml-auto text-xs text-muted-foreground">{others.length + 1}</span>}
            </DropdownMenuItem>
          )}
          {!CLOUD && (
            <DropdownMenuItem onSelect={rename}>
              <UserPen /> Meu nome
            </DropdownMenuItem>
          )}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Database /> Armazenamento
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-60">
              {/* O login do Google Drive não funciona dentro do app. */}
              {!desktop && (
                <DropdownMenuItem onSelect={() => setDriveOpen(true)}>
                  <HardDrive /> Backup no Google Drive
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={handleExport}>
                <Download /> Exportar backup
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => pick("merge")}>
                <Merge /> {CLOUD ? "Importar backup" : "Mesclar backup"}
              </DropdownMenuItem>
              {!CLOUD && (
                <DropdownMenuItem onSelect={() => pick("replace")}>
                  <Upload /> Restaurar backup
                </DropdownMenuItem>
              )}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onSelect={() => setPrefsOpen(true)}>
            <Settings2 /> Configurações
          </DropdownMenuItem>
          {CLOUD && (
            <DropdownMenuItem onSelect={() => setAccountsOpen(true)}>
              <Link2 /> Contas conectadas
            </DropdownMenuItem>
          )}
          {isWindows && !desktop && (
            <DropdownMenuItem onSelect={() => goTo("/download")}>
              <MonitorDown /> Baixar para Windows
            </DropdownMenuItem>
          )}
          {CLOUD && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={logout}>
                <LogOut /> Sair
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
      <input
        ref={fileRef}
        type="file"
        accept=".sqlite,.db,.sqlite3,application/x-sqlite3,application/octet-stream"
        hidden
        onChange={onFile}
      />
      {prefsSeen && (
        <React.Suspense fallback={null}>
          <SettingsDialog open={prefsOpen} onOpenChange={setPrefsOpen} />
        </React.Suspense>
      )}
      {CLOUD && <ConnectedAccountsDialog open={accountsOpen} onOpenChange={setAccountsOpen} />}
      {CLOUD && <SwitchAccountDialog open={switchOpen} onOpenChange={setSwitchOpen} />}
      {!CLOUD && (
        <NameDialog
          open={nameOpen}
          onOpenChange={setNameOpen}
          value={user?.displayName || ""}
          onSave={(name) => {
            setLocalUserName(name);
            toast.success("Nome atualizado");
          }}
        />
      )}
      <DriveBackupDialog open={driveOpen} onOpenChange={setDriveOpen} />
      {CLOUD && <ProfileDialog open={profileOpen} onOpenChange={setProfileOpen} user={user} onOpenAccounts={() => (setProfileOpen(false), setAccountsOpen(true))} />}
    </>
  );
}
