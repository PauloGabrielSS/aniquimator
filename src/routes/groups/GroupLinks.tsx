import * as React from "react";
import { appCopy } from "@/components/shell/appDialog";
import DiscordIcon from "@/components/shell/DiscordIcon";
import { ArrowDown, ArrowUp, ChevronDown, Copy, ExternalLink, Link2, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CardMenu } from "@/components/shell/CardMenu";
import { toast } from "@/components/shell/toast";
import { toastUndo } from "@/lib/undoRemove";
import { cn } from "@/lib/utils";
import { D20Icon, roll20Link } from "./Roll20";
import { refreshGroups, updateGroup } from "@local-db/groups";

export interface GroupLink {
  id?: string;
  title: string;
  url: string;
  note?: string;
}
const MAX = 30;
const FOLD_KEY = "aniq.groupLinks";

/** "site.com/x" vira "https://site.com/x"; devolve "" se não for um endereço da web. */
function toUrl(text: string) {
  const v = text.trim();
  if (!v) return "";
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) && !/^[^/]+:\d/.test(v) ? v : `https://${v}`);
    return ["http:", "https:"].includes(url.protocol) && /\.|^localhost$/.test(url.hostname) ? url.href : "";
  } catch {
    return "";
  }
}
const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
};

/** Links e servidor do Discord em uma linha só, na aba Mesa. Para editar: Grupo, Informações. */
export function QuickLinks({ group }: { group: any }) {
  const s = group.discordServer;
  const list: { key: string; url: string; title: string; note?: string }[] = [
    ...(s?.code && !(s.expiresAt && s.expiresAt < Date.now()) ? [{ key: "discord", url: `https://discord.gg/${encodeURIComponent(s.code)}`, title: s.name ? `${s.name} no Discord` : "Discord", note: "Servidor do Discord da mesa" }] : []),
    ...(group.roll20?.code ? [{ key: "roll20", url: roll20Link(group.roll20), title: group.roll20.name ? `${group.roll20.name} no Roll20` : "Roll20", note: "Campanha da mesa no Roll20" }] : []),
    ...((group.links || []) as GroupLink[]).map((l) => ({ key: l.id || l.url, ...l })),
  ];
  if (!list.length) return null;
  return (
    <nav aria-label="Links da mesa" className="mb-4 flex flex-wrap gap-1.5">
      {list.map((l) => (
        <a key={l.key} href={l.url} target="_blank" rel="noopener noreferrer nofollow" title={l.note || l.url} className="inline-flex min-h-8 max-w-56 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium text-foreground no-underline outline-none transition-colors hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring">
          {l.key === "discord" ? <DiscordIcon className="size-3.5" /> : l.key === "roll20" ? <D20Icon className="size-3.5 text-pink-700 dark:text-pink-400" /> : <ExternalLink className="size-3 shrink-0 text-muted-foreground" />} <span className="truncate">{l.title}</span>
        </a>
      ))}
    </nav>
  );
}

/** Links úteis da mesa: todos veem, só o mestre edita. */
export default function GroupLinks({ group }: { group: { id: string; isOwner: boolean; links?: GroupLink[] } }) {
  const links = group.links || [];
  const [form, setForm] = React.useState<GroupLink | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [open, setOpen] = React.useState(() => {
    try {
      return localStorage.getItem(FOLD_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const toggle = () => {
    setOpen(!open);
    try {
      localStorage.setItem(FOLD_KEY, open ? "0" : "1");
    } catch {
      /* só não lembra */
    }
  };
  if (!links.length && !group.isOwner) return null;

  /** Aplica a mudança sobre a lista mais nova e grava. */
  const save = async (change: (list: GroupLink[]) => GroupLink[]) => {
    const fresh = (await refreshGroups()).find((g: any) => g.id === group.id)?.links || links;
    await updateGroup(group.id, { links: change(fresh) });
  };
  const run = (change: (list: GroupLink[]) => GroupLink[]) => save(change).catch((e) => toast.error((e as Error).message));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    const url = toUrl(form.url);
    if (!url) return;
    const next = { ...form, url };
    setBusy(true);
    try {
      await save((list) => (form.id && list.some((l) => l.id === form.id) ? list.map((l) => (l.id === form.id ? next : l)) : [...list, next]));
      setForm(null);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const remove = async (link: GroupLink, index: number) => {
    try {
      await save((list) => list.filter((l) => l.id !== link.id));
      toastUndo(link.title, () => run((list) => [...list.slice(0, index), link, ...list.slice(index)]));
    } catch (e) {
      toast.error((e as Error).message);
    }
  };
  const move = (link: GroupLink, step: number) =>
    run((list) => {
      const i = list.findIndex((l) => l.id === link.id);
      const j = i + step;
      if (i < 0 || j < 0 || j >= list.length) return list;
      const copy = [...list];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copiado");
    } catch {
      appCopy("Copie", url);
    }
  };
  const bad = !!form?.url.trim() && !toUrl(form.url);

  return (
    <section className="tw mb-4 rounded-2xl border bg-card p-3" aria-label="Links úteis">
      <div className="flex items-center gap-2">
        <h2 className="m-0 min-w-0 flex-1 text-sm font-semibold">
          {links.length ? (
            <button type="button" aria-expanded={open} onClick={toggle} className="flex min-h-8 w-full items-center gap-1.5 rounded-md text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <Link2 className="size-4 text-primary" /> Links úteis
              <span className="rounded-md bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">{links.length}</span>
              <ChevronDown className={cn("size-4 text-muted-foreground transition-transform", open && "rotate-180")} />
            </button>
          ) : (
            <span className="flex min-h-8 flex-wrap items-center gap-x-1.5">
              <Link2 className="size-4 text-primary" /> Links úteis
              <span className="text-xs font-normal text-muted-foreground">Mapas, músicas, livros, chamada de voz: toda a mesa vê.</span>
            </span>
          )}
        </h2>
        {group.isOwner && (
          <Button variant="outline" size="sm" disabled={links.length >= MAX} onClick={() => setForm({ title: "", url: "", note: "" })}>
            <Plus /> Adicionar
          </Button>
        )}
      </div>

      {open && links.length > 0 && (
        <ul className="m-0 mt-2 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {links.map((l, i) => (
            <li key={l.id} className="flex list-none items-center gap-1 rounded-xl border pr-1 transition-colors hover:bg-muted/60">
              <a href={l.url} target="_blank" rel="noopener noreferrer nofollow" title={l.url} className="flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-xl px-3 py-2 text-foreground no-underline outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <ExternalLink className="size-4 shrink-0 text-muted-foreground" />
                <span className="min-w-0 flex-1">
                  <span className="block break-words text-sm font-medium leading-snug">{l.title}</span>
                  {l.note && <span className="block break-words text-xs text-muted-foreground">{l.note}</span>}
                  {hostOf(l.url) !== l.title && <span className="block truncate text-[0.6875rem] text-muted-foreground">{hostOf(l.url)}</span>}
                </span>
              </a>
              {group.isOwner && (
                <CardMenu
                  label={`Opções de ${l.title}`}
                  items={(K: any) => (
                    <>
                      <K.Item onSelect={() => setForm({ ...l })}><Pencil /> Editar</K.Item>
                      <K.Item onSelect={() => copy(l.url)}><Copy /> Copiar link</K.Item>
                      <K.Item disabled={i === 0} onSelect={() => move(l, -1)}><ArrowUp /> Mover para antes</K.Item>
                      <K.Item disabled={i === links.length - 1} onSelect={() => move(l, 1)}><ArrowDown /> Mover para depois</K.Item>
                      <K.Sep />
                      <K.Item variant="destructive" onSelect={() => remove(l, i)}><Trash2 /> Excluir</K.Item>
                    </>
                  )}
                />
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!form} onOpenChange={(v) => !v && !busy && setForm(null)}>
        <DialogContent className="tw sm:max-w-md">
          {form && (
            <form onSubmit={submit} className="flex flex-col gap-4">
              <DialogHeader>
                <DialogTitle>{form.id ? "Editar link" : "Novo link"}</DialogTitle>
                <DialogDescription>Todos os membros da mesa veem este link.</DialogDescription>
              </DialogHeader>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Endereço
                <Input autoFocus inputMode="url" autoComplete="off" value={form.url} maxLength={2000} aria-invalid={bad} placeholder="https://…" onChange={(e) => setForm({ ...form, url: e.target.value })} />
                {bad && <span className="text-xs font-normal text-destructive">Use um endereço da web, como https://site.com</span>}
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                Nome
                <Input value={form.title} maxLength={80} placeholder={toUrl(form.url) ? hostOf(toUrl(form.url)) : "Mapa do mundo"} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                <span>Descrição <span className="font-normal text-muted-foreground">(opcional)</span></span>
                <Input value={form.note || ""} maxLength={160} placeholder="Para que serve" onChange={(e) => setForm({ ...form, note: e.target.value })} />
              </label>
              <DialogFooter>
                <Button type="button" variant="ghost" disabled={busy} onClick={() => setForm(null)}>Cancelar</Button>
                <Button type="submit" disabled={busy || !toUrl(form.url)}>{form.id ? "Salvar" : "Adicionar"}</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
