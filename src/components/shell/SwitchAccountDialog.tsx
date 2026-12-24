import * as React from "react";
import { Check, LoaderCircle, UserPlus, X } from "lucide-react";
import { appAlert, appConfirm } from "@/components/shell/appDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addAccount, getCurrentUser } from "@local-db/auth";
import { settle } from "@local-db/engine-cloud";
import { forgetAccount, MAX_ACCOUNTS, onAccountsChange, savedAccounts, switchAccount } from "@local-db/session";

interface Saved {
  uid: string;
  name?: string;
  email?: string;
  picture?: string | null;
}

export const initials = (s?: string | null) =>
  (s || "?")
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");

/** `refresh`: lê de novo quando muda (ex.: ao abrir o diálogo). Outras abas avisam pelo evento storage. */
export function useSavedAccounts(refresh?: unknown): Saved[] {
  const [list, setList] = React.useState<Saved[]>(() => savedAccounts());
  React.useEffect(() => {
    const read = () => setList(savedAccounts());
    read();
    const onStorage = (e: StorageEvent) => e.key === "aniquimator.accounts" && read();
    window.addEventListener("storage", onStorage);
    const off = onAccountsChange(read);
    return () => {
      off();
      window.removeEventListener("storage", onStorage);
    };
  }, [refresh]);
  return list;
}

/** Espera as alterações desta conta chegarem ao servidor antes de sair dela. */
async function saved() {
  try {
    await settle(15000);
    return true;
  } catch {
    await appAlert({ title: "Ainda há alterações sendo salvas", text: "Elas não chegaram ao servidor (sem internet ou servidor acordando). Espere aparecer “Salvo” e tente de novo, para nada ficar na conta errada." });
    return false;
  }
}

export async function enterSaved(uid: string, needSave = true) {
  if (needSave && !(await saved())) return;
  if (!switchAccount(uid)) await appAlert("Não foi possível trocar de conta neste aparelho.");
}

function AccountRow({ a, current, busy, onPick, onForget }: { a: Saved; current?: boolean; busy?: boolean; onPick?: () => void; onForget?: () => void }) {
  const label = a.name || a.email || "Conta";
  return (
    <li className="flex items-center gap-1 rounded-xl border">
      <button
        type="button"
        disabled={current || busy}
        onClick={onPick}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-xl p-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:hover:bg-transparent"
      >
        <Avatar className="size-9 shrink-0">
          {a.picture && <AvatarImage src={a.picture} alt="" />}
          <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">{initials(label)}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold">{label}</span>
          {a.email && a.email !== label && <span className="block truncate text-xs text-muted-foreground">{a.email}</span>}
        </span>
        {current ? (
          <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary"><Check className="size-4" /> Em uso</span>
        ) : busy ? (
          <LoaderCircle className="size-4 shrink-0 animate-spin" />
        ) : null}
      </button>
      {onForget && (
        <Button variant="ghost" size="icon" className="mr-1 shrink-0" aria-label={`Tirar ${label} deste aparelho`} title="Tirar deste aparelho" onClick={onForget}>
          <X />
        </Button>
      )}
    </li>
  );
}

/** Trocar entre as contas salvas neste aparelho, ou entrar com mais uma. */
export default function SwitchAccountDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const me = getCurrentUser() as { uid: string; displayName?: string; email?: string; photoURL?: string | null } | null;
  const others = useSavedAccounts(open);
  const [busy, setBusy] = React.useState<string | null>(null);
  const full = others.length + 1 >= MAX_ACCOUNTS;

  const pick = async (uid: string) => {
    setBusy(uid);
    await enterSaved(uid);
    setBusy(null);
  };
  const add = async () => {
    setBusy("add");
    if (await saved()) {
      onOpenChange(false);
      await addAccount();
    }
    setBusy(null);
  };
  const remove = async (a: Saved) => {
    const ok = await appConfirm({ title: `Tirar ${a.name || a.email} deste aparelho?`, text: "Para usar de novo, será preciso entrar com ela outra vez. As fichas continuam na conta.", ok: "Tirar", danger: true });
    if (ok) forgetAccount(a.uid);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="tw max-w-md">
        <DialogHeader>
          <DialogTitle>Trocar de conta</DialogTitle>
          <DialogDescription>As contas ficam salvas neste aparelho para trocar sem entrar de novo. Cada uma tem as próprias fichas e mesas.</DialogDescription>
        </DialogHeader>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {me && <AccountRow a={{ uid: me.uid, name: me.displayName, email: me.email, picture: me.photoURL }} current />}
          {others.map((a) => (
            <AccountRow key={a.uid} a={a} busy={busy === a.uid} onPick={() => pick(a.uid)} onForget={() => remove(a)} />
          ))}
        </ul>
        <Button variant="outline" disabled={!!busy || full} onClick={add}>
          {busy === "add" ? <LoaderCircle className="animate-spin" /> : <UserPlus />} Adicionar outra conta
        </Button>
        {full && <p className="m-0 text-xs text-muted-foreground">Cabem até {MAX_ACCOUNTS} contas por aparelho. Tire uma para adicionar outra.</p>}
      </DialogContent>
    </Dialog>
  );
}
