import React, { useEffect, useMemo, useRef, useState } from "react";
import { BookMarked, Crown, EyeOff, Globe2, MapPin, MessageCircleQuestion, Pencil, Plus, Search, ScrollText, Trash2, UserRound } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { usePlayerView } from "@local-db/playerView";
import { groupAllows, listJournal, removeEntry, saveEntry } from "@local-db/groups";
import { globalConfirm } from "../../utility/globalConfirm";

// [tipo, nome no singular, no plural, ícone, cor, perguntas para começar]
const KINDS = [
  ["session", "Sessão", "Sessões", ScrollText, "text-primary", ["O que aconteceu?", "Quem apareceu?", "O que ficou em aberto?"]],
  ["world", "Mundo", "Mundo", Globe2, "text-sky-600 dark:text-sky-400", ["Qual é o papel da magia e da tecnologia?", "Que evento mudou a história?", "Que povos ou reinos existem?"]],
  ["place", "Lugar", "Lugares", MapPin, "text-emerald-600 dark:text-emerald-400", ["Como é chegar lá?", "Quem manda?", "O que há de estranho?"]],
  ["npc", "Personagem", "Personagens", UserRound, "text-amber-600 dark:text-amber-400", ["Como fala e se veste?", "O que quer?", "Onde encontrar?"]],
  ["villain", "Vilão", "Vilões", Crown, "text-rose-600 dark:text-rose-400", ["O que ele quer?", "Do que é capaz por isso?", "Como cruza o caminho do grupo?"]],
  ["mystery", "Mistério", "Mistérios", MessageCircleQuestion, "text-violet-600 dark:text-violet-400", ["O que ninguém sabe explicar?", "Que pistas já apareceram?", "Quem ganha com o segredo?"]],
];
const KIND = Object.fromEntries(KINDS.map(([key, one, many, Icon, tone, asks]) => [key, { key, one, many, Icon, tone, asks }]));
const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const day = (t) => new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Texto com Markdown; [[Nome]] vira atalho para a anotação com esse título. */
function Body({ text, entries, onOpen }) {
  const linked = String(text || "").replace(/\[\[([^\]\n]{1,120})\]\]/g, (_, name) => {
    const hit = entries.find((e) => plain(e.title) === plain(name.trim()));
    return hit ? `[${name.trim()}](#${hit.id})` : `**${name.trim()}**`;
  });
  return (
    <div className="space-y-2 break-words text-sm leading-relaxed [&_h1]:text-base [&_h2]:text-base [&_h3]:text-sm [&_li]:my-0.5 [&_ol]:pl-5 [&_p]:m-0 [&_ul]:pl-5">
      <ReactMarkdown
        components={{
          a: ({ href, children }) => {
            const hit = href?.startsWith("#") && entries.find((e) => e.id === href.slice(1));
            return hit
              ? <button type="button" className="font-semibold text-primary underline decoration-dotted underline-offset-2" onClick={() => onOpen(hit.id)}>{children}</button>
              : <a href={href} target="_blank" rel="noopener noreferrer nofollow">{children}</a>;
          },
          img: () => null,
        }}
      >
        {linked}
      </ReactMarkdown>
    </div>
  );
}

/** Números guardados com o resumo da sessão. */
const Numbers = ({ data }) => !data ? null : (
  <div className="flex flex-wrap gap-1.5 text-xs">
    {[["EXP", `+${data.exp}`], ["Fabula gastos", data.fabula], ["Ultima gastos", data.ultima]].map(([label, n]) => (
      <span key={label} className="rounded-md bg-muted px-2 py-0.5 text-muted-foreground">{label} <b className="tabular-nums text-foreground">{n}</b></span>
    ))}
  </div>
);

function EntryForm({ entry, isMaster, entries, onClose, onSaved, groupId }) {
  const [f, setF] = useState(entry);
  const [busy, setBusy] = useState(false);
  const set = (patch) => setF((v) => ({ ...v, ...patch }));
  const k = KIND[f.kind];
  const changed = f.title !== entry.title || f.body !== entry.body || f.kind !== entry.kind || f.secret !== entry.secret;
  const close = async () => {
    if (busy) return;
    if (!changed || (await globalConfirm("Sair sem salvar esta anotação?"))) onClose();
  };
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      onSaved(await saveEntry(groupId, f));
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(v) => !v && close()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <form onSubmit={submit} className="flex flex-col gap-3">
          <DialogHeader>
            <DialogTitle>{entry.id ? "Editar anotação" : "Nova anotação"}</DialogTitle>
            <DialogDescription>{f.secret ? "Segredo: só o mestre vê." : "Toda a mesa vê."} Escreva [[Nome]] para ligar a outra anotação.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo">
            {KINDS.filter(([key]) => isMaster || key !== "villain" || f.kind === key).map(([key, one, , Icon, tone]) => (
              <button key={key} type="button" aria-pressed={f.kind === key} onClick={() => set({ kind: key, ...(!entry.id && isMaster && { secret: key === "villain" }) })} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", f.kind === key ? "border-primary bg-primary/12" : "hover:bg-muted")}>
                <Icon className={cn("size-3.5", tone)} /> {one}
              </button>
            ))}
          </div>
          <Input autoFocus value={f.title} maxLength={120} aria-label="Título" placeholder={k.key === "session" ? "Sessão 1: a torre caiu" : `Nome ou título: ${k.one.toLowerCase()}`} onChange={(e) => set({ title: e.target.value })} />
          <Textarea value={f.body} maxLength={8000} rows={9} aria-label="Texto" placeholder="Aceita **negrito**, *itálico* e listas com -" onChange={(e) => set({ body: e.target.value })} />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground">Perguntas:</span>
            {k.asks.map((q) => (
              <button key={q} type="button" onClick={() => set({ body: `${f.body.trimEnd()}${f.body.trim() ? "\n\n" : ""}**${q}** ` })} className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground hover:border-primary hover:text-primary">+ {q}</button>
            ))}
          </div>
          {entries.some((e) => e.id !== entry.id) && (
            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">Ligar a uma anotação</summary>
              <div className="mt-1.5 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
                {entries.filter((e) => e.id !== entry.id && (isMaster || !e.secret)).map((e) => <button key={e.id} type="button" onClick={() => set({ body: `${f.body}${f.body && !/\s$/.test(f.body) ? " " : ""}[[${e.title}]]` })} className="rounded-md border px-1.5 py-0.5 hover:bg-muted">{e.title}</button>)}
              </div>
            </details>
          )}
          {isMaster && (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm">
              <span><b className="font-medium">Segredo do mestre</b><span className="block text-xs text-muted-foreground">Desligue quando a mesa descobrir.</span></span>
              <Switch checked={!!f.secret} onCheckedChange={(v) => set({ secret: v })} aria-label="Segredo do mestre" />
            </label>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={close}>Cancelar</Button>
            <Button type="submit" disabled={busy || !f.title.trim()}>{busy ? "Salvando…" : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Diário da campanha: o que a mesa inventou e viveu. Segredos só aparecem para o mestre. */
export default function Journal({ group, me }) {
  const isMaster = group.isOwner;
  const asPlayer = !!usePlayerView();
  const canWrite = groupAllows(group, "journalWrite");
  const [entries, setEntries] = useState(null);
  const [error, setError] = useState("");
  const [kind, setKind] = useState("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(() => new Set());
  const [form, setForm] = useState(null);
  const refs = useRef({});
  // Qualquer mudança no diário muda a data do grupo, e aí a lista se renova.
  useEffect(() => {
    let alive = true;
    listJournal(group.id, asPlayer).then((l) => alive && (setEntries(l), setError("")), (e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [group.id, group.updatedAt, asPlayer]);
  const list = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean);
    const hit = (entries || []).filter((e) => (kind === "all" || e.kind === kind) && words.every((w) => plain(`${e.title} ${e.body}`).includes(w)));
    // Sessões da mais nova para a mais antiga; o resto por nome.
    const order = KINDS.map(([k]) => k);
    return hit.sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || (a.kind === "session" ? b.createdAt - a.createdAt : a.title.localeCompare(b.title, "pt-BR")));
  }, [entries, kind, q]);
  if (error && !entries) return <EmptyState icon={BookMarked} title="Não foi possível abrir o diário" description={error} />;
  if (!entries) return <div className="space-y-2"><Skeleton className="h-10 rounded-xl" /><Skeleton className="h-28 rounded-2xl" /></div>;

  const count = (k) => entries.filter((e) => e.kind === k).length;
  const author = (uid) => group.members.find((m) => m.uid === uid)?.name || "Alguém que saiu";
  const toggle = (id) => setOpen((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const show = (id) => {
    setKind("all");
    setQ("");
    setOpen((s) => new Set(s).add(id));
    setTimeout(() => refs.current[id]?.scrollIntoView({ block: "center", behavior: "smooth" }), 60);
  };
  const create = (k = kind === "all" || (kind === "villain" && !isMaster) ? "world" : kind) => setForm({ kind: k, title: k === "session" ? `Sessão ${count("session") + 1}` : "", body: "", secret: isMaster && k === "villain" });
  const remove = async (e) => {
    if (!(await globalConfirm(`Excluir “${e.title}” do diário? Não dá para desfazer.`))) return;
    try {
      await removeEntry(group.id, e.id);
      setEntries((l) => l.filter((x) => x.id !== e.id));
      toast.success("Anotação excluída");
    } catch (err) {
      toast.error(err.message);
    }
  };
  const saved = (e) => {
    setEntries((l) => (l.some((x) => x.id === e.id) ? l.map((x) => (x.id === e.id ? e : x)) : [...l, e]));
    setForm(null);
    setOpen((s) => new Set(s).add(e.id));
    toast.success("Diário atualizado");
  };
  let last = null;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-40 flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar no diário" placeholder="Buscar no diário" className="pl-8" />
        </div>
        {canWrite && <Button onClick={() => create()}><Plus /> Anotação</Button>}
      </div>
      {entries.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por tipo">
          {[["all", "Tudo", entries.length], ...KINDS.map(([k, , many]) => [k, many, count(k)])].filter(([k, , n]) => k === "all" || n).map(([k, label, n]) => (
            <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("min-h-8 rounded-full border px-3 text-xs font-medium", kind === k ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}>{label} <span className="tabular-nums opacity-70">{n}</span></button>
          ))}
        </div>
      )}
      {!entries.length ? (
        <EmptyState
          icon={BookMarked}
          title="O diário está em branco"
          description={canWrite ? "Guarde aqui o mundo que a mesa inventou, lugares, vilões e o resumo de cada sessão. Por onde começar?" : "Quando o mestre escrever, aparece aqui."}
          action={canWrite && <span className="flex flex-wrap justify-center gap-2">{["world", "place", ...(isMaster ? ["villain"] : ["mystery"])].map((k) => { const { Icon, one } = KIND[k]; return <Button key={k} variant="outline" size="sm" onClick={() => create(k)}><Icon /> {one}</Button>; })}</span>}
        />
      ) : !list.length ? (
        <p className="m-0 rounded-xl border border-dashed py-8 text-center text-sm text-muted-foreground">Nada encontrado.</p>
      ) : (
        <ul className="m-0 space-y-2 p-0">
          {list.map((e) => {
            const k = KIND[e.kind] || KIND.world;
            const on = open.has(e.id);
            const head = kind === "all" && last !== e.kind && (last = e.kind);
            const mine = isMaster || (canWrite && e.uid === me);
            return (
              <React.Fragment key={e.id}>
                {head && <li className="list-none pt-2 text-xs font-semibold text-muted-foreground">{k.many}</li>}
                <li ref={(el) => { refs.current[e.id] = el; }} className={cn("list-none rounded-2xl border bg-card", e.secret && "border-dashed")}>
                  <button type="button" aria-expanded={on} onClick={() => toggle(e.id)} className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <k.Icon className={cn("size-5 shrink-0", k.tone)} />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-sm font-semibold">{e.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{e.kind === "session" ? day(e.createdAt) : on ? `Por ${author(e.uid)}` : e.body.replace(/[*_#[\]]/g, "").replace(/\s+/g, " ").slice(0, 120) || "Sem texto"}</span>
                    </span>
                    {e.secret && <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"><EyeOff className="size-3" /> Segredo</span>}
                  </button>
                  {on && (
                    <div className="space-y-2.5 px-3 pb-3">
                      <Numbers data={e.data} />
                      {e.body ? <Body text={e.body} entries={entries} onOpen={show} /> : <p className="m-0 text-sm text-muted-foreground">Sem texto.</p>}
                      {mine && (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          <Button size="sm" variant="ghost" className="text-muted-foreground hover:text-destructive" onClick={() => remove(e)}><Trash2 /> Excluir</Button>
                          <Button size="sm" variant="outline" onClick={() => setForm(e)}><Pencil /> Editar</Button>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              </React.Fragment>
            );
          })}
        </ul>
      )}
      {form && <EntryForm key={form.id || "nova"} entry={form} groupId={group.id} isMaster={isMaster} entries={entries} onClose={() => setForm(null)} onSaved={saved} />}
    </div>
  );
}
