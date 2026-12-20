import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, BookMarked } from "lucide-react";
import Layout from "@/components/Layout";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import MarkdownField from "@/components/shell/MarkdownField";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { useGroupTheme } from "@/ThemeContext";
import { groupAllows, listJournal, saveEntry, useGroup } from "@local-db/groups";
import { globalConfirm } from "../../utility/globalConfirm";
import { KIND, KINDS } from "./Journal";
import { journalUrl } from "./entryUrls";

function EntryEditor({ group, entry, entries, isMaster }) {
  const navigate = useNavigate();
  const [f, setF] = useState(entry);
  const [busy, setBusy] = useState(false);
  const set = (patch) => setF((v) => ({ ...v, ...patch }));
  const k = KIND[f.kind];
  const changed = f.title !== entry.title || f.body !== entry.body || f.kind !== entry.kind || f.secret !== entry.secret;
  const back = () => navigate(journalUrl(group.id));

  const leave = async () => {
    if (busy) return;
    if (!changed || (await globalConfirm("Sair sem salvar esta anotação?"))) back();
  };

  // Avisa ao fechar a aba com texto não salvo.
  useEffect(() => {
    if (!changed || busy) return undefined;
    const warn = (e) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed, busy]);

  const submit = async (e) => {
    e?.preventDefault();
    if (busy || !f.title.trim()) return;
    setBusy(true);
    try {
      await saveEntry(group.id, f);
      toast.success("Diário atualizado");
      navigate(journalUrl(group.id), { replace: true });
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  };

  // Ctrl+S ou Ctrl+Enter salvam de qualquer campo da página.
  const onKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === "s" || e.key === "Enter")) {
      e.preventDefault();
      submit();
    }
  };

  const links = entries.filter((e) => e.id !== entry.id && (isMaster || !e.secret));
  const kinds = KINDS.filter(([key]) => isMaster || key !== "villain" || f.kind === key);

  return (
    <form onSubmit={submit} onKeyDown={onKeyDown} className="tw mx-auto flex w-full max-w-6xl flex-col gap-4">
      <Button type="button" variant="ghost" size="sm" className="self-start" onClick={leave}><ArrowLeft /> Voltar ao diário</Button>
      <PageHeader
        eyebrow={group.name}
        title={entry.id ? "Editar anotação" : "Nova anotação"}
        description={`${f.secret ? "Segredo: só o mestre vê." : "Toda a mesa vê."} Escreva [[Nome]] para ligar a outra anotação.`}
        actions={
          <>
            <Button type="button" variant="ghost" disabled={busy} onClick={leave}>Cancelar</Button>
            <Button type="submit" disabled={busy || !f.title.trim()}>{busy ? "Salvando…" : "Salvar"}</Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Tipo">
        {kinds.map(([key, one, , Icon, tone]) => (
          <button key={key} type="button" aria-pressed={f.kind === key} onClick={() => set({ kind: key, ...(!entry.id && isMaster && { secret: key === "villain" }) })} className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring", f.kind === key ? "border-primary bg-primary/12" : "hover:bg-muted")}>
            <Icon className={cn("size-3.5", tone)} /> {one}
          </button>
        ))}
      </div>

      <Input autoFocus value={f.title} maxLength={120} aria-label="Título" className="h-11 text-base font-medium" placeholder={k.key === "session" ? "Sessão 1: a torre caiu" : `Nome ou título: ${k.one.toLowerCase()}`} onChange={(e) => set({ title: e.target.value })} />

      <MarkdownField brackets value={f.body} onChange={(body) => set({ body })} maxLength={8000} minRows={14} placeholder="Aceita **negrito**, *itálico*, títulos, citações e listas com -" label="Texto" />

      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-xs text-muted-foreground">Perguntas:</span>
        {k.asks.map((q) => (
          <button key={q} type="button" onClick={() => set({ body: `${f.body.trimEnd()}${f.body.trim() ? "\n\n" : ""}**${q}** ` })} className="rounded-full border border-dashed px-2 py-0.5 text-xs text-muted-foreground hover:border-primary hover:text-primary">+ {q}</button>
        ))}
      </div>

      {links.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer text-muted-foreground">Ligar a uma anotação</summary>
          <div className="mt-1.5 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
            {links.map((e) => <button key={e.id} type="button" onClick={() => set({ body: `${f.body}${f.body && !/\s$/.test(f.body) ? " " : ""}[[${e.title}]]` })} className="rounded-md border px-1.5 py-0.5 hover:bg-muted">{e.title}</button>)}
          </div>
        </details>
      )}

      {isMaster && (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm">
          <span><b className="font-medium">Segredo do mestre</b><span className="block text-xs text-muted-foreground">Desligue quando a mesa descobrir.</span></span>
          <Switch checked={!!f.secret} onCheckedChange={(v) => set({ secret: v })} aria-label="Segredo do mestre" />
        </label>
      )}
    </form>
  );
}

/** Página de uma anotação do diário: /groups/:groupId/diario/:entryId (`nova` cria). */
export default function JournalEntryPage() {
  const { groupId = "", entryId = "nova" } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { group, loaded, error } = useGroup(groupId);
  useGroupTheme(group?.theme);
  const [entries, setEntries] = useState(null);
  const [failure, setFailure] = useState("");

  useEffect(() => {
    if (!group?.id) return undefined;
    let alive = true;
    listJournal(group.id).then((l) => alive && setEntries(l), (e) => alive && setFailure(e.message));
    return () => {
      alive = false;
    };
  }, [group?.id]);

  const blank = (title, text, action) => (
    <Layout>
      <EmptyState icon={BookMarked} title={title} description={text} action={action} />
    </Layout>
  );
  const toDiary = <Button variant="outline" onClick={() => navigate(groupId ? journalUrl(groupId) : "/groups")}>Voltar</Button>;

  if (loaded && !group) return blank(error ? "Não foi possível carregar a mesa" : "Mesa não encontrada", error || "Talvez você tenha saído dela, ou o mestre a excluiu.", toDiary);
  if (group && !groupAllows(group, "journal")) return blank("Diário desligado", "O mestre desligou o diário desta mesa.", toDiary);
  if (failure) return blank("Não foi possível abrir o diário", failure, toDiary);
  if (!group || !entries) {
    return (
      <Layout>
        <div className="tw mx-auto max-w-6xl space-y-4"><Skeleton className="h-9 w-40" /><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-[50vh] rounded-2xl" /></div>
      </Layout>
    );
  }

  const isMaster = !!group.isOwner;
  const canWrite = groupAllows(group, "journalWrite");
  const found = entryId === "nova" ? null : entries.find((e) => e.id === entryId);
  if (entryId !== "nova" && !found) return blank("Anotação não encontrada", "Ela pode ter sido excluída.", toDiary);
  if (!canWrite && !isMaster) return blank("Sem permissão", "Só quem pode escrever no diário edita anotações.", toDiary);

  const kindParam = params.get("tipo");
  const kind = KIND[kindParam] && (isMaster || kindParam !== "villain") ? kindParam : "world";
  const entry = found || { kind, title: params.get("titulo") || "", body: "", secret: isMaster && kind === "villain" };

  return (
    <Layout>
      <EntryEditor key={entry.id || "nova"} group={group} entry={entry} entries={entries} isMaster={isMaster} />
    </Layout>
  );
}
