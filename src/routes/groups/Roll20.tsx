import * as React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { updateGroup } from "@local-db/groups";

interface Campaign {
  id: string;
  code: string;
  name?: string;
}
export const roll20Link = (c?: Campaign | null) => (c?.code ? `https://app.roll20.net/join/${encodeURIComponent(c.id)}/${encodeURIComponent(c.code)}` : "");

/**
 * Um d20 comum, desenhado para o site. Não é o logotipo do Roll20: eles só
 * permitem usar a marca com autorização, então o nome vai por escrito.
 */
export function D20Icon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" className={cn("tw size-4 shrink-0", className)}>
      <path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" />
      <path d="M12 7.2l5 8.3H7zM12 2v5.2M20.7 7L12 7.2 3.3 7l3.7 8.5L3.3 17M20.7 7L17 15.5l3.7 1.5M7 15.5l5 6.5 5-6.5" />
    </svg>
  );
}

/** Campanha do Roll20 da mesa, na aba Informações. Todos os membros veem. */
export function Roll20Card({ group }: { group: any }) {
  const c = group.roll20 as Campaign | null;
  if (!c) return null;
  return (
    <section aria-label="Campanha no Roll20" className="tw mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-pink-600/40 bg-pink-600/10 p-3">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-pink-700 text-white"><D20Icon className="size-6" /></span>
      <span className="min-w-36 flex-1">
        <span className="block break-words text-sm font-semibold">{c.name || "Campanha da mesa"}</span>
        <span className="block text-xs text-muted-foreground">Campanha da mesa no Roll20. Entre na sua conta de lá antes de abrir.</span>
      </span>
      <Button asChild size="sm" className="bg-pink-700 text-white hover:bg-pink-800">
        <a href={roll20Link(c)} target="_blank" rel="noopener noreferrer nofollow"><D20Icon /> Entrar no Roll20</a>
      </Button>
    </section>
  );
}

/** O mestre cola o convite da campanha (aba Ajustes). */
export function Roll20Form({ group }: { group: any }) {
  const c = group.roll20 as Campaign | null;
  const [url, setUrl] = React.useState(roll20Link(c));
  const [name, setName] = React.useState(c?.name || "");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    setUrl(roll20Link(c));
    setName(c?.name || "");
  }, [c?.id, c?.code, c?.name]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (value: { url: string; name: string } | null) => {
    setBusy(true);
    try {
      const g: any = await updateGroup(group.id, { roll20: value } as any);
      if (value && !g?.roll20) throw new Error("O servidor ainda está atualizando. Tente de novo em um minuto.");
      toast.success(value ? "Campanha do Roll20 ligada ao grupo" : "Campanha removida do grupo");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        save({ url: url.trim(), name });
      }}
    >
      <p className="text-xs text-muted-foreground">
        Cole o convite da campanha, e todos os membros do grupo veem o botão para entrar. No Roll20: página do jogo → Invite Players → Player Join Link. Não use o link de GM. Se você expulsar alguém de lá, o convite muda: cole o novo aqui.
      </p>
      <Input value={url} inputMode="url" autoComplete="off" maxLength={300} aria-label="Convite da campanha no Roll20" placeholder="https://app.roll20.net/join/…" onChange={(e) => setUrl(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Input value={name} autoComplete="off" maxLength={80} aria-label="Nome da campanha" placeholder="Nome da campanha (opcional)" className="min-w-48 flex-1" onChange={(e) => setName(e.target.value)} />
        <Button type="submit" disabled={busy || !url.trim()}>{busy ? "Salvando…" : c ? "Atualizar" : "Ligar campanha"}</Button>
        {c && <Button type="button" variant="ghost" disabled={busy} onClick={() => save(null)}>Remover</Button>}
      </div>
    </form>
  );
}
