import * as React from "react";
import {
  Download,
  Upload,
  Merge,
  UserPen,
  LogOut,
  Languages,
  Check,
} from "lucide-react";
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
import { CLOUD } from "@local-db/config";
import { languageOptions } from "@/translation/translate";
import { toast } from "./toast";

export function initials(name?: string | null) {
  const parts = String(name || "?").trim().split(/\s+/);
  return ((parts[0]?.[0] || "?") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export default function AccountMenu() {
  const user = getCurrentUser() as
    | { displayName?: string; email?: string; photoURL?: string }
    | null;
  const fileRef = React.useRef<HTMLInputElement | null>(null);
  const modeRef = React.useRef<"merge" | "replace">("merge");
  const language = React.useMemo(() => {
    try {
      return localStorage.getItem("selectedLanguage") ?? "pt-BR";
    } catch {
      return "pt-BR";
    }
  }, []);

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
        const ok = window.confirm(
          "Substituir TODOS os seus dados por este backup? O que não estiver no arquivo será perdido. Se tiver dúvida, exporte um backup antes."
        );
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
    const name = window.prompt(
      "Seu nome (aparece nas rolagens de dados):",
      user?.displayName || ""
    );
    if (name !== null) {
      setLocalUserName(name);
      toast.success("Nome atualizado");
    }
  };

  const changeLanguage = (code: string) => {
    if (code === language) return;
    if (
      window.location.pathname.includes("npc-gallery") &&
      !window.confirm("Trocar o idioma recarrega a página. Continuar?")
    ) {
      return;
    }
    try {
      localStorage.setItem("selectedLanguage", code);
    } catch {
      /* ignora */
    }
    window.location.reload();
  };

  const logout = async () => {
    if (window.confirm("Sair da sua conta neste aparelho?")) await signOut();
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
          {!CLOUD && (
            <DropdownMenuItem onSelect={rename}>
              <UserPen /> Meu nome
            </DropdownMenuItem>
          )}
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Languages className="size-4 text-muted-foreground" /> Idioma
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent>
              {languageOptions.map((o) => (
                <DropdownMenuItem key={o.code} onSelect={() => changeLanguage(o.code)}>
                  <Check className={o.code === language ? "opacity-100" : "opacity-0"} />
                  {o.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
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
    </>
  );
}
