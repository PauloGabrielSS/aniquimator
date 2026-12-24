import React, { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, BookMarked, Building2, Eye, EyeOff, Flag, ImagePlus, Map as MapIcon, Package, Pencil, Plus, Search, Trash2, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { PRESETS, compressImage } from "@/lib/compressImage";
import { addPage, removePage, setPage, useTable } from "@local-db/table";
import { globalConfirm } from "@/utility/globalConfirm";
import { NativeSelect } from "../../components/npc/forms/NpcBasicsForm";

// Wiki da campanha: lugares, facções, personagens e itens, com links entre as
// páginas ([[Nome da página]]). O mestre escreve e revela; os jogadores leem o revelado.

export const PAGE_KINDS = [
  ["place", "Lugares", Building2],
  ["faction", "Facções", Flag],
  ["person", "Personagens", UserRound],
  ["item", "Itens", Package],
  ["other", "Outros", BookMarked],
];
const KIND = Object.fromEntries(PAGE_KINDS.map(([k, label, Icon]) => [k, { label, Icon }]));
const norm = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const TOKEN = /(\[\[[^\]\n]{1,80}\]\]|\*\*[^*\n]+\*\*)/g;

/** Parágrafos, **negrito** e [[links]]. Link para página que não existe (ou não revelada) vira texto. */
function WikiText({ text, byTitle, onOpen, onMissing }) {
  const paras = String(text || "").split(/\n{2,}/).filter((p) => p.trim());
  if (!paras.length) return <p className="m-0 text-sm text-muted-foreground">Página sem texto ainda.</p>;
  return (
    <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed">
      {paras.map((p, i) => (
        <p key={i} className="m-0 whitespace-pre-line">
          {p.split(TOKEN).map((part, j) => {
            if (part.startsWith("[[") && part.endsWith("]]")) {
              const title = part.slice(2, -2).trim();
              const page = byTitle.get(norm(title));
              if (page) return <button key={j} type="button" onClick={() => onOpen(page.id)} className="font-medium text-primary underline underline-offset-2">{title}</button>;
              return onMissing ? (
                <button key={j} type="button" onClick={() => onMissing(title)} title="Esta página ainda não existe: clique para criar" className="text-muted-foreground underline decoration-dashed underline-offset-2">{title}</button>
              ) : (
                <span key={j}>{title}</span>
              );
            }
            if (part.startsWith("**") && part.endsWith("**")) return <strong key={j}>{part.slice(2, -2)}</strong>;
            return part;
          })}
        </p>
      ))}
    </div>
  );
}

function PageEditor({ gid, page, startTitle, onClose, onSaved }) {
  const [f, setF] = useState(() => ({ title: page?.title || startTitle || "", kind: page?.kind || "place", text: page?.text || "", revealed: !!page?.revealed }));
  const [image, setImage] = useState(undefined); // undefined = não mexe; null = tira; string = nova
  const [busy, setBusy] = useState(false);
  const preview = image === undefined ? page?.image : image;
  const pickImage = async (file) => {
    try {
      setImage((await compressImage(file, PRESETS.wikiPic)).dataUrl);
    } catch (e) {
      toast.error(e.message);
    }
  };
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = { ...f, ...(image !== undefined && { image }) };
      if (page) {
        await setPage(gid, page.id, body);
        onSaved(page.id);
      } else onSaved(await addPage(gid, body));
      toast.success(page ? "Página salva" : "Página criada");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw max-h-[90vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{page ? "Editar página" : "Nova página"}</DialogTitle>
          <DialogDescription>Escreva [[Nome de outra página]] para criar um link. **texto** fica em negrito.</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-3">
          <div className="grid gap-3 sm:grid-cols-[1fr_11rem]">
            <label className="block space-y-1 text-sm font-medium">Título<Input autoFocus required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Vila de Arvoredo" /></label>
            <label className="block space-y-1 text-sm font-medium">Tipo
              <NativeSelect value={f.kind} onChange={(v) => setF({ ...f, kind: v })}>{PAGE_KINDS.map(([k, label]) => <option key={k} value={k}>{label}</option>)}</NativeSelect>
            </label>
          </div>
          <label className="block space-y-1 text-sm font-medium">Texto
            <Textarea rows={10} maxLength={8000} value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} placeholder={"Uma vila de lenhadores ao pé da [[Serra Cinzenta]].\n\nGovernada pela **Ordem do Carvalho**."} />
            <span className="block text-right text-xs font-normal text-muted-foreground tabular-nums">{f.text.length}/8000</span>
          </label>
          <div className="flex flex-wrap items-center gap-3">
            {preview ? <img src={preview} alt="" className="h-20 w-28 rounded-lg border object-cover" /> : null}
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted">
              <ImagePlus className="size-4" /> {preview ? "Trocar imagem" : "Imagem (opcional)"}
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => e.target.files?.[0] && pickImage(e.target.files[0])} />
            </label>
            {preview && <Button type="button" variant="ghost" size="sm" onClick={() => setImage(null)}><X /> Tirar</Button>}
          </div>
          <label className="flex items-center justify-between gap-3 rounded-xl border p-3">
            <span>
              <span className="block text-sm font-semibold">Revelada aos jogadores</span>
              <span className="block text-xs text-muted-foreground">Desligada, só você vê. Links para ela aparecem como texto comum.</span>
            </span>
            <Switch checked={f.revealed} onCheckedChange={(v) => setF({ ...f, revealed: v })} aria-label="Revelada aos jogadores" />
          </label>
          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={onClose}>Cancelar</Button>
            <Button type="submit" disabled={busy || !f.title.trim()}>{busy ? "Salvando…" : "Salvar"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Wiki({ group, onOpenMap }) {
  const gid = group.id;
  const master = !!group.isOwner;
  const t = useTable(gid);
  const pages = t.wiki || [];
  const [params, setParams] = useSearchParams();
  const openId = params.get("pagina");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState(null); // { page } | { title } | null
  const byTitle = useMemo(() => new Map(pages.map((p) => [norm(p.title), p])), [pages]);
  const open = (id) => {
    const next = new URLSearchParams(params);
    if (id) next.set("pagina", id);
    else next.delete("pagina");
    setParams(next, { replace: !id });
  };
  const page = pages.find((p) => p.id === openId);
  const list = pages.filter((p) => !q.trim() || norm(`${p.title} ${p.text}`).includes(norm(q)));
  const backlinks = page ? pages.filter((p) => p.id !== page.id && norm(p.text).includes(`[[${norm(page.title)}]]`)) : [];
  const onMaps = page ? (t.maps || []).filter((m) => m.markers.some((k) => k.pageId === page.id)) : [];

  const sidebar = (
    <aside className={cn("flex min-w-0 flex-col gap-3", page && "max-lg:hidden")}>
      <div className="flex gap-2">
        <label className="relative block flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar na wiki" aria-label="Buscar na wiki" className="pl-8" />
        </label>
        {master && <Button onClick={() => setEditing({})}><Plus /> Página</Button>}
      </div>
      {PAGE_KINDS.map(([k, label, Icon]) => {
        const of = list.filter((p) => p.kind === k).sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
        if (!of.length) return null;
        return (
          <section key={k}>
            <h3 className="m-0 mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Icon className="size-3.5" /> {label}</h3>
            <ul className="m-0 flex flex-col p-0">
              {of.map((p) => (
                <li key={p.id} className="list-none">
                  <button type="button" onClick={() => open(p.id)} aria-current={p.id === openId ? "page" : undefined} className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm", p.id === openId ? "bg-primary/12 font-semibold text-primary" : "hover:bg-muted")}>
                    <span className="min-w-0 flex-1 truncate">{p.title}</span>
                    {master && !p.revealed && <EyeOff className="size-3.5 shrink-0 text-muted-foreground" aria-label="Só você vê" />}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {!pages.length && (
        <p className="m-0 rounded-2xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
          {master ? "Crie páginas para os lugares, facções e personagens da campanha. Revele cada uma quando o grupo descobrir." : "O mestre ainda não revelou nenhuma página."}
        </p>
      )}
      {pages.length > 0 && !list.length && <p className="m-0 text-center text-sm text-muted-foreground">Nada com esse nome.</p>}
    </aside>
  );

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[16rem_1fr]">
      {sidebar}
      {page ? (
        <article className="min-w-0 overflow-hidden rounded-2xl border bg-card">
          {page.image && <img src={page.image} alt="" className="max-h-80 w-full object-cover" />}
          <div className="flex flex-col gap-4 p-4 sm:p-6">
            <header className="flex flex-wrap items-start gap-2">
              <Button variant="ghost" size="icon-sm" className="lg:hidden" aria-label="Voltar à lista" onClick={() => open(null)}><ArrowLeft /></Button>
              <div className="min-w-0 flex-1">
                <p className="m-0 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {React.createElement(KIND[page.kind]?.Icon || BookMarked, { className: "size-3.5" })} {KIND[page.kind]?.label || "Outros"}
                  {master && (page.revealed ? <span className="ml-2 inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300"><Eye className="size-3.5" /> revelada</span> : <span className="ml-2 inline-flex items-center gap-1"><EyeOff className="size-3.5" /> só você vê</span>)}
                </p>
                <h2 className="m-0 break-words text-2xl font-bold leading-tight tracking-tight">{page.title}</h2>
              </div>
              {master && (
                <span className="flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => setPage(gid, page.id, { revealed: !page.revealed }).then(() => toast.success(page.revealed ? "Escondida dos jogadores" : "Revelada aos jogadores"), (e) => toast.error(e.message))}>
                    {page.revealed ? <><EyeOff /> Esconder</> : <><Eye /> Revelar</>}
                  </Button>
                  <Button variant="outline" size="icon-sm" aria-label="Editar página" onClick={() => setEditing({ page })}><Pencil /></Button>
                  <Button variant="ghost" size="icon-sm" aria-label="Excluir página" onClick={async () => (await globalConfirm(`Excluir a página “${page.title}”? Os marcadores de mapa que levavam a ela ficam sem link.`)) && removePage(gid, page.id).then(() => open(null), (e) => toast.error(e.message))}><Trash2 /></Button>
                </span>
              )}
            </header>
            <WikiText text={page.text} byTitle={byTitle} onOpen={open} onMissing={master ? (title) => setEditing({ title }) : null} />
            {(onMaps.length > 0 || backlinks.length > 0) && (
              <footer className="flex flex-col gap-2 border-t pt-3 text-sm">
                {onMaps.length > 0 && (
                  <p className="m-0 flex flex-wrap items-center gap-1.5"><MapIcon className="size-4 text-muted-foreground" /> No mapa:
                    {onMaps.map((m) => <button key={m.id} type="button" onClick={() => onOpenMap?.(m.id)} className="font-medium text-primary underline underline-offset-2">{m.name}</button>)}
                  </p>
                )}
                {backlinks.length > 0 && (
                  <p className="m-0 flex flex-wrap items-center gap-1.5 text-muted-foreground">Citada em:
                    {backlinks.map((p) => <button key={p.id} type="button" onClick={() => open(p.id)} className="font-medium text-primary underline underline-offset-2">{p.title}</button>)}
                  </p>
                )}
              </footer>
            )}
          </div>
        </article>
      ) : (
        pages.length > 0 && <p className="m-0 hidden rounded-2xl border border-dashed px-4 py-16 text-center text-sm text-muted-foreground lg:block">Escolha uma página na lista.</p>
      )}
      {editing && <PageEditor gid={gid} page={editing.page} startTitle={editing.title} onClose={() => setEditing(null)} onSaved={(id) => (setEditing(null), open(id))} />}
    </div>
  );
}
