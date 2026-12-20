import * as React from "react";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { updateGroup } from "@local-db/groups";

interface Server {
  code: string;
  name?: string;
  icon?: string;
  expiresAt?: number;
}
const linkOf = (s?: Server | null) => (s?.code ? `https://discord.gg/${encodeURIComponent(s.code)}` : "");
const expired = (s: Server) => !!s.expiresAt && s.expiresAt < Date.now();
const when = (t: number) => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Servidor do Discord da mesa, no alto do grupo. Todos os membros veem. */
export function DiscordServerCard({ group }: { group: any }) {
  const s = group.discordServer as Server | null;
  const [broken, setBroken] = React.useState(false);
  React.useEffect(() => setBroken(false), [s?.icon]);
  if (!s || (expired(s) && !group.isOwner)) return null;
  return (
    <section aria-label="Servidor do Discord" className="tw mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-[#5865F2]/40 bg-[#5865F2]/10 p-3">
      {s.icon && !broken ? (
        <img src={s.icon} alt="" onError={() => setBroken(true)} className="size-11 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#5865F2]"><DiscordIcon tone="white" className="size-6" /></span>
      )}
      <span className="min-w-36 flex-1">
        <span className="block break-words text-sm font-semibold">{s.name || "Servidor da mesa"}</span>
        <span className="block text-xs text-muted-foreground">{expired(s) ? "O convite venceu, e os jogadores não veem este quadro. Troque em Ajustes." : "Servidor do Discord da mesa"}</span>
      </span>
      {!expired(s) && (
        <Button asChild size="sm" className="bg-[#5865F2] text-white hover:bg-[#4752C4]">
          <a href={linkOf(s)} target="_blank" rel="noopener noreferrer nofollow"><DiscordIcon tone="white" /> Entrar no servidor</a>
        </Button>
      )}
    </section>
  );
}

/** O mestre cola o convite do servidor (aba Ajustes). */
export function DiscordServerForm({ group }: { group: any }) {
  const s = group.discordServer as Server | null;
  const [url, setUrl] = React.useState(linkOf(s));
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => setUrl(linkOf(s)), [s?.code]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (value: string | null) => {
    setBusy(true);
    try {
      const g: any = await updateGroup(group.id, { discordInvite: value } as any);
      if (value && !g?.discordServer) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(value ? `${g.discordServer.name || "Servidor"} ligado ao grupo` : "Servidor removido do grupo");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-medium"><DiscordIcon className="size-5" /> Servidor do Discord</p>
      <p className="text-xs text-muted-foreground">
        Cole o convite do servidor, e todos os membros do grupo veem o botão para entrar. No Discord: Convidar pessoas → Editar link de convite → Expira: Nunca.
      </p>
      <div className="flex flex-wrap gap-2">
        <Input value={url} inputMode="url" autoComplete="off" maxLength={200} aria-label="Convite do servidor do Discord" placeholder="https://discord.gg/…" className="min-w-48 flex-1" onChange={(e) => setUrl(e.target.value)} />
        <Button type="button" disabled={busy || !url.trim()} onClick={() => save(url.trim())}>{busy ? "Conferindo…" : s ? "Atualizar" : "Ligar servidor"}</Button>
        {s && <Button type="button" variant="ghost" disabled={busy} onClick={() => save(null)}>Remover</Button>}
      </div>
      {s?.expiresAt && !expired(s) && <p className="text-xs text-amber-700 dark:text-amber-300">Este convite vence em {when(s.expiresAt)}. Para não precisar trocar, crie um que nunca expira.</p>}
    </div>
  );
}
