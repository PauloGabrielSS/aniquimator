import * as React from "react";
import { Clock3, Dices, Eye, EyeOff, ImageIcon, MonitorUp, Pencil, Plus, ScrollText, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import ImagePicker from "@/components/shell/ImagePicker";
import { toast } from "@/components/shell/toast";
import CallCard, { CallDialog } from "./RollCall";
import Shops from "./Shop";
import TableTools from "./TableTools";
import { auth } from "@/firebase";
import { useAuthState } from "@local-db/hooks-auth";
import { cn } from "@/lib/utils";
import { globalConfirm } from "@/utility/globalConfirm";
import { ProgressClock } from "@/components/player/informations/EditPlayerNotes";
import { addClock, addHandout, removeClock, removeHandout, setClock, setHandout, openShops, tableHasContent, tableHasPanel, useTable } from "@local-db/table";

export interface TableClock { id: string; name: string; sections: number; filled: number; public?: boolean }
export interface Handout { id: string; title: string; text: string; image: string | null; shownAt: number | null }
export interface TableState { v: string; clocks: TableClock[]; handouts: Handout[]; shops: any[]; next: any; call: any }

const MAX_CLOCKS = 12;
const run = (p: Promise<unknown>) => p.catch((e: Error) => toast.error(e.message));
export const handoutName = (h: Handout) => h.title || (h.image ? "Imagem" : h.text.slice(0, 40));

/** O que o mestre mostrou, em tamanho grande. */
export function HandoutViewer({ handout, from, onClose }: { handout: Handout | null; from?: string; onClose: () => void }) {
  // Guarda o último para a janela não esvaziar enquanto fecha.
  const last = React.useRef(handout);
  if (handout) last.current = handout;
  const h = handout || last.current;
  return (
    <Dialog open={!!handout} onOpenChange={(v) => !v && onClose()}>
      <DialogContent bottomSheet={false} className="tw max-h-[94vh] w-fit min-w-[min(92vw,360px)] max-w-[min(96vw,1100px)] gap-3 overflow-y-auto p-4 sm:max-w-[min(96vw,1100px)]">
        <DialogHeader className="pr-8 text-left">
          <DialogTitle className="break-words">{h ? handoutName(h) : ""}</DialogTitle>
          <DialogDescription>{from || "Só você vê até mostrar à mesa."}</DialogDescription>
        </DialogHeader>
        {h?.image && (
          <a href={h.image} target="_blank" rel="noreferrer" title="Abrir em tamanho original" className="mx-auto block overflow-hidden rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <img src={h.image} alt={h.title || "Imagem mostrada pelo mestre"} className="max-h-[72vh] max-w-full object-contain" />
          </a>
        )}
        {h?.text && <p className="m-0 max-w-prose whitespace-pre-wrap break-words text-sm leading-relaxed">{h.text}</p>}
      </DialogContent>
    </Dialog>
  );
}

export function HandoutForm({ groupId, editing, open, onClose, onAdded }: { groupId: string; editing: Handout | null; open: boolean; onClose: () => void; onAdded?: (h: Handout) => void }) {
  const [title, setTitle] = React.useState("");
  const [text, setText] = React.useState("");
  const [image, setImage] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  React.useEffect(() => {
    if (!open) return;
    setTitle(editing?.title || "");
    setText(editing?.text || "");
    setImage("");
  }, [open, editing]);
  const ok = !!(title.trim() || text.trim() || image || editing?.image);
  const save = async (show: boolean) => {
    setBusy(true);
    try {
      if (editing) await setHandout(groupId, editing.id, { title, text });
      else {
        const { table } = (await addHandout(groupId, { title, text, image: image || null, show })) as { table: TableState };
        onAdded?.(table.handouts[table.handouts.length - 1]); // o novo vem no fim
      }
      toast.success(editing ? "Alterações salvas" : show ? "Na tela da mesa" : "Guardado para depois");
      onClose();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[92vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{editing ? "Editar" : "Mostrar à mesa"}</DialogTitle>
          <DialogDescription>{editing ? "A imagem não muda aqui. Para trocar, crie outro." : "Uma imagem, um texto ou os dois. Você pode mostrar agora ou deixar guardado."}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          {!editing && <ImagePicker value={image} onChange={setImage} preset="handout" />}
          <label className="block space-y-1 text-sm font-medium">Título
            <Input value={title} maxLength={80} placeholder="Carta da rainha" onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="block space-y-1 text-sm font-medium">Texto
            <Textarea value={text} rows={5} maxLength={4000} placeholder="O que está escrito, ou o que eles veem" onChange={(e) => setText(e.target.value)} />
          </label>
        </div>
        <DialogFooter>
          {editing ? (
            <Button disabled={!ok || busy} onClick={() => save(false)}>Salvar</Button>
          ) : (
            <>
              <Button variant="outline" disabled={!ok || busy} onClick={() => save(false)}>Guardar</Button>
              <Button disabled={!ok || busy} onClick={() => save(true)}><MonitorUp /> Mostrar agora</Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Handouts({ groupId, list, master, masterName }: { groupId: string; list: Handout[]; master: boolean; masterName?: string }) {
  const [form, setForm] = React.useState<{ editing: Handout | null } | null>(null);
  const [view, setView] = React.useState<string | null>(null);
  const sorted = [...list].reverse().sort((a, b) => (b.shownAt || 0) - (a.shownAt || 0));
  const del = async (h: Handout) => (await globalConfirm(`Excluir “${handoutName(h)}”? Some também para os jogadores.`)) && run(removeHandout(groupId, h.id));
  return (
    <section aria-label="Mostrar à mesa" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold"><MonitorUp className="size-4 text-primary" /> {master ? "Mostrar à mesa" : "Mostrado pelo mestre"}</h3>
        {master && <Button size="sm" variant="outline" onClick={() => setForm({ editing: null })}><Plus /> Imagem ou texto</Button>}
      </div>
      {sorted.length ? (
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2">
          {sorted.map((h) => (
            <li key={h.id} className={cn("flex list-none items-center gap-3 rounded-xl border bg-background/60 p-2", h.shownAt && master && "border-emerald-500/50 bg-emerald-500/5")}>
              <button type="button" onClick={() => setView(h.id)} aria-label={`Abrir ${handoutName(h)}`} className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                  {h.image ? <img src={h.image} alt="" loading="lazy" className="size-full object-cover" /> : <ScrollText className="size-5" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 break-words text-sm font-semibold leading-snug">{handoutName(h)}</span>
                  <span className={cn("block text-xs", h.shownAt && master ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}>
                    {master ? (h.shownAt ? "A mesa vê" : "Só você vê") : h.image ? "Imagem" : "Texto"}
                  </span>
                </span>
              </button>
              {master && (
                <span className="flex shrink-0 items-center">
                  {h.shownAt ? (
                    <Button size="icon-sm" variant="ghost" title="Recolher: os jogadores deixam de ver" aria-label={`Recolher ${handoutName(h)}`} onClick={() => run(setHandout(groupId, h.id, { show: false }))}><EyeOff /></Button>
                  ) : (
                    <Button size="icon-sm" variant="ghost" title="Mostrar à mesa" aria-label={`Mostrar ${handoutName(h)} à mesa`} className="text-primary" onClick={() => run(setHandout(groupId, h.id, { show: true }).then(() => toast.success("Na tela da mesa")))}><MonitorUp /></Button>
                  )}
                  <Button size="icon-sm" variant="ghost" title="Editar" aria-label={`Editar ${handoutName(h)}`} onClick={() => setForm({ editing: h })}><Pencil /></Button>
                  <Button size="icon-sm" variant="ghost" title="Excluir" aria-label={`Excluir ${handoutName(h)}`} className="hover:text-destructive" onClick={() => del(h)}><Trash2 /></Button>
                </span>
              )}
            </li>
          ))}
        </ul>
      ) : (
        master && <Empty icon={ImageIcon}>Prepare cartas, retratos e mapas antes da sessão. Ao mostrar, eles abrem na tela dos jogadores.</Empty>
      )}
      <HandoutViewer handout={list.find((h) => h.id === view) || null} from={master ? (list.find((h) => h.id === view)?.shownAt ? "A mesa está vendo." : undefined) : `Mostrado por ${masterName || "quem mestra"}`} onClose={() => setView(null)} />
      {master && <HandoutForm groupId={groupId} open={!!form} editing={form?.editing || null} onClose={() => setForm(null)} />}
    </section>
  );
}

const Empty = ({ icon: Icon, children }: { icon: React.ElementType; children: React.ReactNode }) => (
  <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed px-4 py-6 text-center">
    <Icon className="size-6 text-muted-foreground/60" />
    <p className="m-0 max-w-sm text-sm text-muted-foreground">{children}</p>
  </div>
);

const toClock = (c: TableClock) => ({ name: c.name, sections: c.sections, state: Array.from({ length: c.sections }, (_, i) => i < c.filled) });

function Clocks({ groupId, list, master }: { groupId: string; list: TableClock[]; master: boolean }) {
  const [adding, setAdding] = React.useState(false);
  const [name, setName] = React.useState("");
  const [n, setN] = React.useState(6);
  const [shown, setShown] = React.useState(true);
  const full = list.length >= MAX_CLOCKS;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await run(addClock(groupId, { name, sections: n, public: shown }).then(() => (setName(""), setAdding(false))));
  };
  return (
    <section aria-label="Relógios da mesa" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="m-0 flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold"><Clock3 className="size-4 text-primary" /> Relógios</h3>
        {master && <Button size="sm" variant="outline" disabled={full} title={full ? `Limite de ${MAX_CLOCKS} relógios` : undefined} aria-expanded={adding} onClick={() => setAdding(!adding)}><Plus /> Relógio</Button>}
      </div>
      {master && adding && (
        <form onSubmit={add} className="flex flex-col gap-3 rounded-xl border bg-muted/30 p-3">
          <div className="flex gap-2">
            <Input autoFocus value={name} maxLength={40} aria-label="Nome do relógio" placeholder="Ex.: o ritual termina" onChange={(e) => setName(e.target.value)} className="min-w-0 flex-1" />
            <Button type="submit" disabled={!name.trim()}>Criar</Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <span className="flex items-center gap-1.5" role="group" aria-label="Seções do relógio">
              <span className="text-xs text-muted-foreground">Seções</span>
              {[4, 6, 8, 10, 12].map((x) => (
                <button key={x} type="button" aria-pressed={n === x} onClick={() => setN(x)} className={cn("size-8 rounded-lg border text-sm font-semibold tabular-nums", n === x ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:border-primary/50")}>{x}</button>
              ))}
            </span>
            <label className="flex items-center gap-2"><Switch checked={shown} onCheckedChange={setShown} /> Jogadores veem</label>
          </div>
        </form>
      )}
      {list.length ? (
        <ul className="m-0 grid grid-cols-1 gap-2 p-0 sm:grid-cols-2">
          {list.map((c) => (
            <li key={c.id} className="flex list-none flex-col gap-1">
              <ProgressClock
                clock={toClock(c)}
                editable={master}
                onChange={master ? (state: boolean[]) => run(setClock(groupId, c.id, { filled: state.filter(Boolean).length })) : undefined}
                onReset={() => run(setClock(groupId, c.id, { filled: 0 }))}
                onRemove={async () => (await globalConfirm(`Remover o relógio “${c.name}”?`)) && run(removeClock(groupId, c.id))}
              />
              {master && (
                <button
                  type="button"
                  aria-pressed={!!c.public}
                  onClick={() => run(setClock(groupId, c.id, { public: !c.public }))}
                  className={cn("flex min-h-7 items-center gap-1.5 self-start rounded-md px-1.5 text-xs outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", c.public ? "font-medium text-emerald-700 dark:text-emerald-300" : "text-muted-foreground")}
                >
                  {c.public ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />} {c.public ? "A mesa vê" : "Só você vê"}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        master && !adding && <Empty icon={Clock3}>Para investigações, fugas, rituais e ameaças, sem precisar de um combate. Toque numa fatia para preencher até ela.</Empty>
      )}
    </section>
  );
}

/** Teste pedido, relógios, itens mostrados e, com `shops`, as lojas abertas de um grupo. O mestre edita; os jogadores acompanham. */
export default function TablePanel({ group, master, masterName, shops }: { group: any; master: boolean; masterName?: string; shops?: boolean }) {
  const groupId = group.id;
  const t = useTable(groupId) as TableState;
  const [asking, setAsking] = React.useState(false);
  const [user] = useAuthState(auth);
  const tools = <TableTools group={group} master={master} me={user?.uid} />;
  if (!master && !(shops ? tableHasContent(t) : tableHasPanel(t)))
    return (
      <div className="flex flex-col gap-4">
        {tools}
        <p className="m-0 py-2 text-center text-sm text-muted-foreground">O mestre ainda não colocou relógios nem itens na mesa.</p>
      </div>
    );
  return (
    <div className="flex flex-col gap-6">
      {tools}
      {t.call ? <CallCard key={t.call.id} call={t.call} groupId={groupId} master={master} /> : master && (
        <section aria-label="Teste pedido" className="flex flex-wrap content-start items-center gap-3">
          <h3 className="m-0 flex flex-1 items-center gap-2 text-sm font-semibold"><Dices className="size-4 text-primary" /> Testes</h3>
          <Button size="sm" variant="outline" onClick={() => setAsking(true)}><Dices /> Pedir teste</Button>
          <p className="m-0 w-full text-sm text-muted-foreground">Escolha os atributos e quem rola. O pedido abre na tela dos jogadores, e os resultados chegam juntos aqui.</p>
        </section>
      )}
      {(master || t.clocks.length > 0) && <Clocks groupId={groupId} list={t.clocks} master={master} />}
      {(master || t.handouts.length > 0) && <Handouts groupId={groupId} list={t.handouts} master={master} masterName={masterName} />}
      {shops && openShops(t).length > 0 && <Shops groupId={groupId} master={master} onlyOpen />}
      {master && <CallDialog group={group} open={asking} onClose={() => setAsking(false)} />}
    </div>
  );
}
