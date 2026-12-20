import * as React from "react";
import { Check, DoorOpen, KeyRound, ShieldCheck, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { initials } from "@/components/shell/AccountMenu";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { answerRequest, updateGroup } from "@local-db/groups";

const MODES = [
  ["link", DoorOpen, "Só com o link", "Quem tem o link ou o código entra na hora."],
  ["password", KeyRound, "Com senha", "Além do link, a pessoa digita a senha da mesa."],
  ["approval", ShieldCheck, "Com a sua autorização", "A pessoa pede para entrar, e você aprova ou recusa."],
] as const;

/** O mestre escolhe o que o link de convite exige. */
export function JoinSettings({ group }: { group: any }) {
  const mode = group.joinMode || "link";
  const [asking, setAsking] = React.useState(false); // digitando a senha
  const [pass, setPass] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const save = async (join: { mode: string; password?: string }, text: string) => {
    setBusy(true);
    try {
      const g: any = await updateGroup(group.id, { join } as any);
      if (g?.joinMode !== join.mode) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(text);
      setAsking(false);
      setPass("");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const pick = (id: string) => {
    if (id === "password") return setAsking(mode !== "password" || !asking);
    setAsking(false);
    if (id !== mode) save({ mode: id }, id === "link" ? "O link já basta para entrar" : "Agora você aprova quem entra");
  };
  return (
    <section aria-label="Como entrar no grupo" className="space-y-3 rounded-2xl border bg-card p-4 md:col-span-2">
      <div>
        <h2 className="text-sm font-semibold">O que o link exige</h2>
        <p className="text-xs text-muted-foreground">Quem você adiciona por e-mail entra direto, sem senha nem pedido.</p>
      </div>
      <div role="radiogroup" aria-label="O que o link exige" className="grid gap-2 sm:grid-cols-3">
        {MODES.map(([id, Icon, label, text]) => {
          const on = asking ? id === "password" : id === mode;
          return (
            <button key={id} type="button" role="radio" aria-checked={on} disabled={busy} onClick={() => pick(id)} className={cn("flex items-start gap-2.5 rounded-xl border p-3 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:border-primary/50")}>
              <Icon className={cn("mt-0.5 size-4 shrink-0", on ? "text-primary" : "text-muted-foreground")} />
              <span className="min-w-0"><b className="block text-sm font-semibold">{label}</b><span className="block text-xs text-muted-foreground">{text}</span></span>
            </button>
          );
        })}
      </div>
      {asking ? (
        <form className="flex flex-wrap items-end gap-2" onSubmit={(e) => { e.preventDefault(); save({ mode: "password", password: pass }, mode === "password" ? "Senha trocada" : "Agora o grupo pede senha"); }}>
          <label className="block min-w-48 flex-1 space-y-1 text-sm font-medium">{mode === "password" ? "Senha nova" : "Senha da mesa"}
            <Input autoFocus autoComplete="off" value={pass} minLength={4} maxLength={64} placeholder="Pelo menos 4 caracteres" onChange={(e) => setPass(e.target.value)} />
          </label>
          <Button type="button" variant="ghost" disabled={busy} onClick={() => setAsking(false)}>Cancelar</Button>
          <Button type="submit" disabled={busy || pass.trim().length < 4}>{busy ? "Salvando…" : "Salvar senha"}</Button>
          <p className="m-0 w-full text-xs text-muted-foreground">Anote: ela fica guardada em código e nem você consegue ver de novo. Não use uma senha sua de outro lugar.</p>
        </form>
      ) : mode === "password" && <Button size="sm" variant="outline" onClick={() => setAsking(true)}><KeyRound /> Trocar a senha</Button>}
    </section>
  );
}

/** Pedidos para entrar, à espera do mestre. */
export function JoinRequests({ group }: { group: any }) {
  const [busy, setBusy] = React.useState<string | null>(null);
  const list = (group.requests || []) as { uid: string; name: string; email?: string; picture?: string; at: number }[];
  if (!group.isOwner || !list.length) return null;
  const answer = async (r: (typeof list)[number], accept: boolean) => {
    setBusy(r.uid);
    try {
      await answerRequest(group.id, r.uid, accept);
      toast.success(accept ? `${r.name} entrou no grupo` : `Pedido de ${r.name} recusado`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(null);
    }
  };
  return (
    <section aria-label="Pedidos para entrar" className="rounded-2xl border border-primary/40 bg-primary/5">
      <h2 className="px-4 pt-3 text-sm font-semibold">Querem entrar ({list.length})</h2>
      <ul className="m-0 divide-y p-0">
        {list.map((r) => (
          <li key={r.uid} className="flex list-none flex-wrap items-center gap-3 px-4 py-3">
            <Avatar className="size-9">{r.picture && <AvatarImage src={r.picture} alt="" />}<AvatarFallback className="text-xs font-semibold">{initials(r.name)}</AvatarFallback></Avatar>
            <div className="min-w-36 flex-1">
              <p className="m-0 break-words text-sm font-medium">{r.name}</p>
              <p className="m-0 break-all text-xs text-muted-foreground">{[r.email, new Date(r.at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })].filter(Boolean).join(" · ")}</p>
            </div>
            <span className="flex gap-1.5">
              <Button size="sm" variant="ghost" disabled={busy === r.uid} onClick={() => answer(r, false)}><X /> Recusar</Button>
              <Button size="sm" disabled={busy === r.uid} onClick={() => answer(r, true)}><Check /> Aprovar</Button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
