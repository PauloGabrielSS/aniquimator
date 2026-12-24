import React, { useMemo, useState } from "react";
import { ChevronDown, Crown, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { EmptyState } from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { removeGroupClass, saveGroupClass, useGroupClasses } from "@local-db/classes";
import { Markdown } from "../../components/shell/MarkdownField";
import { SkillStars } from "../../components/player/classes/PlayerClassCard";
import { quickBenefits } from "../../components/player/classes/ClassPicker";
import { ClassBadge } from "../../libs/classIcons";
import { globalConfirm } from "../../utility/globalConfirm";
import ClassEditor from "./ClassEditor";

function ClassCard({ c, master, users, onEdit }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (p, text) => {
    setBusy(true);
    await p.then(() => toast.success(text), (e) => toast.error(e.message));
    setBusy(false);
  };
  const remove = async () => {
    if (!(await globalConfirm(`Excluir “${c.name}”? ${users.length ? `Continua na ficha de ${users.join(", ")}, como classe própria.` : "Ninguém na mesa usa esta classe."}`))) return;
    run(removeGroupClass(c.groupId, c.id), "Classe excluída");
  };
  const custom = c.benefits.custom || [];
  return (
    <li className={cn("flex list-none flex-col gap-3 rounded-2xl border bg-card p-4", master && !c.published && "border-dashed")}>
      <div className="flex items-start gap-3">
        <ClassBadge name={c.name} look={c.look} size="lg" />
        <div className="min-w-0 flex-1">
          <h3 className="m-0 break-words text-base font-semibold leading-tight">{c.name}</h3>
          {c.about && <p className={cn("m-0 mt-1 break-words text-sm text-muted-foreground", !open && "line-clamp-2")}>{c.about}</p>}
        </div>
        {master && (
          <span className="flex shrink-0">
            <Button size="icon-sm" variant="ghost" aria-label={`Editar ${c.name}`} title="Editar" onClick={onEdit}><Pencil /></Button>
            <Button size="icon-sm" variant="ghost" disabled={busy} className="hover:text-destructive" aria-label={`Excluir ${c.name}`} title="Excluir" onClick={remove}><Trash2 /></Button>
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-1">
        {quickBenefits(c.benefits).map((x) => <span key={x.text} className="inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-[0.6875rem] font-medium text-muted-foreground"><x.icon className="size-3" /> {x.text}</span>)}
      </div>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex min-h-9 items-center gap-1.5 rounded-md text-left text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring">
        {open ? "Fechar" : `Ver ${c.skills.length} ${c.skills.length === 1 ? "habilidade" : "habilidades"}${c.heroics.length ? ` e ${c.heroics.length} ${c.heroics.length === 1 ? "poder heroico" : "poderes heroicos"}` : ""}`}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t pt-3 text-sm">
          {custom.length > 0 && <ul className="m-0 flex flex-col gap-1 pl-4">{custom.map((x, i) => <li key={i}>{x}</li>)}</ul>}
          {c.skills.map((s) => (
            <div key={s.skillName}>
              <p className="m-0 flex flex-wrap items-center gap-2 font-semibold">{s.skillName} <SkillStars current={0} max={s.maxLvl} size="size-3.5" /></p>
              <Markdown className="text-sm text-muted-foreground">{s.description}</Markdown>
            </div>
          ))}
          {c.heroics.map((h) => (
            <div key={h.name}>
              <p className="m-0 flex items-center gap-1.5 font-semibold"><Crown className="size-3.5 text-amber-700 dark:text-amber-400" /> {h.name}</p>
              <Markdown className="text-sm text-muted-foreground">{h.description}</Markdown>
            </div>
          ))}
        </div>
      )}
      {(master || users.length > 0) && (
        <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground">
          <span className="min-w-0 flex-1 break-words">{users.length ? `Na ficha de ${users.join(", ")}` : "Ninguém usa ainda"}</span>
          {master && <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm text-foreground"><Switch checked={c.published} disabled={busy} aria-label={`Publicar ${c.name}`} onCheckedChange={(published) => run(saveGroupClass(c.groupId, { ...c, published }), published ? `${c.name} está na mesa` : `${c.name} voltou a ser rascunho`)} /> {c.published ? "Publicada" : "Rascunho"}</label>}
        </div>
      )}
    </li>
  );
}

/** Classes que só existem nesta mesa. O mestre cria e publica; os jogadores leem aqui e escolhem na ficha. */
export default function GroupClasses({ group, characters }) {
  const master = group.isOwner;
  const list = useGroupClasses(useMemo(() => [group.id], [group.id]));
  const [edit, setEdit] = useState(null); // {} = nova
  // Classes próprias que já estão nas fichas completas (o mestre recebe todas).
  const sheets = useMemo(() => characters.flatMap((c) => (c.classes || []).filter((x) => x.skills?.length && x.isHomebrew && !x.groupClass).map((cls) => ({ cls, who: c.name || "Sem nome" }))), [characters]);
  const usersOf = (k) => characters.filter((c) => (c.classes || []).some((x) => x.groupClass?.id === k.id)).map((c) => c.name || "Sem nome");
  const shown = (list || []).filter((c) => master || c.published);
  return (
    <div className="flex flex-col gap-4">
      {master && shown.length > 0 && <Button variant="outline" size="sm" className="self-start" onClick={() => setEdit({})}><Plus /> Nova classe</Button>}
      {!list ? (
        <div className="grid gap-4 lg:grid-cols-2">{[0, 1].map((i) => <Skeleton key={i} className="h-44 rounded-2xl" />)}</div>
      ) : shown.length ? (
        <ul className="m-0 grid items-start gap-4 p-0 lg:grid-cols-2">{shown.map((c) => <ClassCard key={c.id} c={c} master={master} users={usersOf(c)} onEdit={() => setEdit(c)} />)}</ul>
      ) : (
        <EmptyState icon={GraduationCap} title={master ? "Crie classes só desta mesa" : "Nenhuma classe da mesa"} description={master ? "Comece do zero, de uma classe dos livros ou de uma que já está em uma ficha da mesa. Enquanto for rascunho, só você vê." : "Quando o mestre publicar uma, ela aparece aqui e em “Adicionar classe”, na ficha."} action={master && <Button onClick={() => setEdit({})}><Plus /> Nova classe</Button>} />
      )}
      {master && <ClassEditor groupId={group.id} open={!!edit} editing={edit?.id ? edit : null} onClose={() => setEdit(null)} sheets={sheets} />}
    </div>
  );
}
