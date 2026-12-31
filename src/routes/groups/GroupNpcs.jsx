import { ThoughtBubble } from "@/components/shell/ThoughtBubble";
import { TiltPortrait } from "@/components/shell/CharacterCard";
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Reorder, useDragControls } from "motion/react";
import { ArrowUpDown, Check, ChevronDown, EllipsisVertical, ExternalLink, Eye, EyeOff, FolderPlus, GalleryVerticalEnd, GripVertical, List, ListFilter, Pencil, Plus, Search, Sparkles, Trash2, VenetianMask } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FocusCards } from "@/components/ui/focus-cards";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shell/PageHeader";
import { toast } from "@/components/shell/toast";
import { cn } from "@/lib/utils";
import { auth, firestore } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { addGroupNpcs, removeGroupNpc, setGroupNpc, setNpcCategory } from "@local-db/groups";
import { norm } from "../../components/player/informations/QuirkPicker";
import { ThemeButton, ThemeChip } from "../../components/npc/NpcTheme";
import { NPC_STATUS, npcName } from "../../libs/groupNpcs";
import { globalConfirm } from "../../utility/globalConfirm";

const STATUS = Object.entries(NPC_STATUS);
const OTHERS = "Outros"; // quem está sem categoria (ou numa que o mestre ocultou)
/** Categorias da mesa, na ordem do mestre: [{ name, hidden }]. */
const catsOf = (g) => g.npcCats || [...new Set(g.npcs.map((n) => n.cat).filter(Boolean))].sort((a, b) => a.localeCompare(b, "pt-BR")).map((name) => ({ name }));

function Portrait({ n, className }) {
  if (n.mood)
    return (
      <span className="relative shrink-0">
        <PortraitImg n={n} className={className} />
        <ThoughtBubble mood={n.mood} />
      </span>
    );
  return <PortraitImg n={n} className={className} />;
}

function PortraitImg({ n, className }) {
  const gray = n.status === "dead" ? "grayscale" : n.status === "missing" ? "opacity-60" : "";
  return n.img ? <img src={n.img} alt="" loading="lazy" className={cn("shrink-0 rounded-xl object-cover", gray, className)} /> : <span className={cn("grid shrink-0 place-items-center rounded-xl bg-muted text-xl font-bold text-muted-foreground", className)}>{npcName(n).slice(0, 1).toUpperCase()}</span>;
}

/** Nome, situação, nota e música: o que vai embaixo da foto ampliada. */
function PortraitInfo({ n, master }) {
  const st = NPC_STATUS[n.status] || NPC_STATUS.alive;
  return (
    <div className="space-y-1.5 px-4 pb-4 pt-3">
      <DialogTitle className="break-words text-base">{n.name}</DialogTitle>
      {master && n.alias && <p className="m-0 break-words text-xs text-muted-foreground">Para os jogadores: {n.alias}</p>}
      <p className={cn("m-0 flex items-center gap-1 text-xs font-medium", st.tone)}><st.icon className="size-3.5" /> {st.label}</p>
      <DialogDescription className={cn("whitespace-pre-line break-words text-xs", !n.note && "sr-only")}>{n.note || "Retrato do NPC"}</DialogDescription>
      {n.music && <ThemeChip npc={n.music} />}
    </div>
  );
}

/** O NPC em carta, com a foto grande. `children` (efeitos e controles do mestre) fica num quadro à parte, sem inclinar. */
function PortraitDialog({ n, master, open, onClose, children }) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent bottomSheet={false} className={cn("tw max-w-[min(92vw,480px)] gap-3 border-0 bg-transparent p-0 shadow-none", children && "max-h-[94dvh] overflow-y-auto")}>
        {n.img ? <TiltPortrait src={n.img} alt={`Retrato de ${n.name}`}><PortraitInfo n={n} master={master} /></TiltPortrait> : <div className="rounded-2xl border bg-card text-card-foreground"><PortraitInfo n={n} master={master} /></div>}
        {children && <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 text-card-foreground">{children}</div>}
      </DialogContent>
    </Dialog>
  );
}

/** A foto do NPC que amplia ao toque, como no card dos personagens. Quem não tem foto não abre. */
function PortraitZoom({ n, master, className }) {
  const [open, setOpen] = useState(false);
  if (!n.img) return <Portrait n={n} className={className} />;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} aria-label={`Ver retrato de ${n.name}`} title="Ver o retrato" className="block shrink-0 cursor-zoom-in rounded-xl leading-none outline-none transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring">
        <Portrait n={n} className={className} />
      </button>
      <PortraitDialog n={n} master={master} open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/** Escolher das fichas do mestre ou criar só com o nome. */
function AddDialog({ group, open, onClose }) {
  const [user] = useAuthState(auth);
  const [docs = [], loading] = useCollectionData(useMemo(() => (open && user ? query(collection(firestore, "npc-personal"), where("uid", "==", user.uid)) : null), [open, user?.uid]), { idField: "id" }); // eslint-disable-line react-hooks/exhaustive-deps
  const [q, setQ] = useState("");
  const [ids, setIds] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setQ("");
    setIds([]);
  }, [open]);
  const here = new Set(group.npcs.map((n) => n.npcId));
  const free = (docs || []).filter((n) => !here.has(n.id));
  const list = free.filter((n) => norm(n.name).includes(norm(q.trim()))).sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR"));
  const add = async (body, text) => {
    setBusy(true);
    try {
      await addGroupNpcs(group.id, body);
      toast.success(text);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const name = q.trim();
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Adicionar NPCs</DialogTitle>
          <DialogDescription>Eles entram ocultos. Você decide depois quando mostrar cada um.</DialogDescription>
        </DialogHeader>
        <label className="relative block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} maxLength={80} aria-label="Buscar ou dar nome" placeholder="Buscar nos seus NPCs ou escrever um nome" onChange={(e) => setQ(e.target.value)} className="pl-8" />
        </label>
        <ul className="m-0 flex min-h-32 flex-1 flex-col gap-1 overflow-y-auto p-0">
          {list.map((n) => {
            const on = ids.includes(n.id);
            return (
              <li key={n.id} className="list-none">
                <button type="button" aria-pressed={on} onClick={() => setIds(on ? ids.filter((x) => x !== n.id) : [...ids, n.id])} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border p-1.5 pr-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                  <Portrait n={{ name: n.name || "Sem nome", img: n.imgurl }} className="size-10 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1 break-words font-medium">{n.name || "Sem nome"} <span className="text-xs font-normal text-muted-foreground">Nv. {n.lvl ?? 5}</span></span>
                  {on && <Check className="size-4 shrink-0 text-primary" />}
                </button>
              </li>
            );
          })}
          {!list.length && !loading && <li className="list-none px-3 py-6 text-center text-sm text-muted-foreground">{name ? "Nenhuma ficha sua com esse nome." : free.length ? "" : "Todos os seus NPCs já estão aqui. Escreva um nome para criar um sem ficha."}</li>}
        </ul>
        <DialogFooter className="gap-2">
          {name && <Button variant="outline" disabled={busy} className="min-w-0 sm:mr-auto" onClick={() => add({ name }, `${name} entrou na mesa, oculto`)}><Plus /> <span className="truncate">“{name}”, sem ficha</span></Button>}
          <Button disabled={busy || !ids.length} onClick={() => add({ npcIds: ids }, ids.length === 1 ? "NPC adicionado, oculto" : `${ids.length} NPCs adicionados, ocultos`)}>{busy ? "Adicionando…" : ids.length ? `Adicionar ${ids.length}` : "Adicionar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** O que a mesa lê sobre o NPC. */
function EditDialog({ group, npc, cats, onClose }) {
  const [f, setF] = useState({ name: "", alias: "", note: "", cat: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (npc) setF({ name: npc.name, alias: npc.alias || "", note: npc.note || "", cat: npc.cat || "" });
  }, [npc?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await setGroupNpc(group.id, npc.id, f);
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!npc} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="break-words pr-6">{npc?.name}</DialogTitle>
          <DialogDescription>{npc?.shown ? "Os jogadores veem isto agora." : "Os jogadores só veem isto quando você mostrar o NPC."}</DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-3">
          {!npc?.npcId && <label className="block space-y-1 text-sm font-medium">Nome<Input required value={f.name} maxLength={80} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>}
          <label className="block space-y-1 text-sm font-medium">Nome para os jogadores<Input value={f.alias} maxLength={80} placeholder={npc?.name} onChange={(e) => setF({ ...f, alias: e.target.value })} /><span className="block text-xs font-normal text-muted-foreground">Use para esconder quem ele é. Vazio: aparece o nome de verdade.</span></label>
          <label className="block space-y-1 text-sm font-medium">O que a mesa sabe<Textarea rows={3} value={f.note} maxLength={400} placeholder="Dono da taverna. Deve um favor à mesa." onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
          <label className="block space-y-1 text-sm font-medium">Categoria<Input value={f.cat} maxLength={40} list="npc-cats" placeholder="Nenhuma" onChange={(e) => setF({ ...f, cat: e.target.value })} /><span className="block text-xs font-normal text-muted-foreground">Escolha uma que já existe ou escreva uma nova.</span></label>
          <datalist id="npc-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
          <DialogFooter><Button type="submit" disabled={busy}>{busy ? "Salvando…" : "Salvar"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Criar ou mudar uma categoria: nome, quem fica nela e se a mesa vê. `edit`: { cat, ids? }; cat "" cria; null fecha. */
function CategoryDialog({ group, edit, onClose }) {
  const open = edit !== null;
  const cat = edit?.cat || "";
  const [seen, setSeen] = useState(true);
  const [name, setName] = useState("");
  const [ids, setIds] = useState([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    setName(cat);
    setIds(edit.ids || (cat ? group.npcs.filter((n) => n.cat === cat).map((n) => n.id) : []));
    setSeen(!catsOf(group).find((c) => c.name === cat)?.hidden);
    setQ("");
  }, [edit]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (body, text) => {
    setBusy(true);
    try {
      await setNpcCategory(group.id, body);
      toast.success(text);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const title = name.trim();
  const save = (e) => {
    e.preventDefault();
    run({ from: cat, cat: title, ids, hidden: !seen }, cat ? "Categoria salva" : `Categoria ${title} criada`);
  };
  const list = group.npcs.filter((n) => norm(`${n.name} ${n.alias || ""}`).includes(norm(q.trim()))).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-lg">
        <form onSubmit={save} className="flex max-h-[78vh] flex-col gap-3">
          <DialogHeader>
            <DialogTitle>{cat ? "Editar categoria" : "Nova categoria"}</DialogTitle>
            <DialogDescription>Escolha quem fica nela. NPC oculto continua oculto.</DialogDescription>
          </DialogHeader>
          <label className="block space-y-1 text-sm font-medium">Nome<Input autoFocus required value={name} maxLength={40} placeholder="Vilões, Taverna, Corte real…" onChange={(e) => setName(e.target.value)} /></label>
          <label className="flex items-center gap-3 rounded-xl border p-3 text-sm font-medium">
            <span className="min-w-0 flex-1">Os jogadores veem a categoria<span className="block text-xs font-normal text-muted-foreground">{seen ? "Aparece quando tiver um NPC mostrado." : `Os NPCs mostrados aparecem para eles em “${OTHERS}”.`}</span></span>
            <Switch checked={seen} onCheckedChange={setSeen} />
          </label>
          <p className="m-0 flex items-baseline gap-2 text-sm font-medium">NPCs <span className="text-xs font-normal tabular-nums text-muted-foreground">{ids.length} {ids.length === 1 ? "escolhido" : "escolhidos"}</span></p>
          {group.npcs.length > 8 && <Input value={q} aria-label="Buscar NPC" placeholder="Buscar" onChange={(e) => setQ(e.target.value)} className="h-9" />}
          <ul className="m-0 flex min-h-24 flex-1 flex-col gap-1 overflow-y-auto p-0">
            {list.map((n) => {
              const on = ids.includes(n.id);
              return (
                <li key={n.id} className="list-none">
                  <button type="button" aria-pressed={on} onClick={() => setIds(on ? ids.filter((x) => x !== n.id) : [...ids, n.id])} className={cn("flex min-h-12 w-full items-center gap-2.5 rounded-xl border p-1.5 pr-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", on ? "border-primary bg-primary/10" : "hover:bg-muted")}>
                    <PortraitImg n={n} className="size-10 rounded-lg text-sm" />
                    <span className="min-w-0 flex-1 break-words font-medium">{n.name}{n.cat && n.cat !== cat && <span className="block text-xs font-normal text-muted-foreground">{on ? `Sai de ${n.cat}` : `Em ${n.cat}`}</span>}</span>
                    {on && <Check className="size-4 shrink-0 text-primary" />}
                  </button>
                </li>
              );
            })}
          </ul>
          <DialogFooter className="gap-2">
            <Button type="submit" disabled={busy || !title}>{busy ? "Salvando…" : cat ? "Salvar" : "Criar categoria"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Uma linha da ordem: arrasta pela alça; no teclado, setas. */
function OrderRow({ c, count, onKeyMove }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={c.name} dragListener={false} dragControls={controls} className="flex min-h-12 list-none items-center gap-2 rounded-xl border bg-card pr-3 text-sm">
      <button
        type="button"
        aria-label={`Mover ${c.name} (arraste ou use as setas)`}
        onPointerDown={(e) => controls.start(e)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          onKeyMove(e.key === "ArrowUp" ? -1 : 1);
        }}
        className="grid h-12 w-11 shrink-0 cursor-grab touch-none place-items-center rounded-xl text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
      >
        <GripVertical className="size-4" />
      </button>
      <span className="min-w-0 flex-1 break-words font-medium">{c.name}</span>
      {c.hidden && <EyeOff aria-label="Oculta dos jogadores" className="size-3.5 shrink-0 text-muted-foreground" />}
      <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
    </Reorder.Item>
  );
}

/** A ordem das categorias, a mesma para o mestre e os jogadores. */
function OrderDialog({ group, open, onClose }) {
  const [names, setNames] = useState([]);
  const [busy, setBusy] = useState(false);
  const cats = catsOf(group);
  useEffect(() => {
    if (open) setNames(cats.map((c) => c.name));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (i, d) => {
    if (i + d < 0 || i + d >= names.length) return;
    const next = [...names];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    setNames(next);
  };
  const save = async () => {
    setBusy(true);
    try {
      await setNpcCategory(group.id, { order: names });
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={open} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>Ordem das categorias</DialogTitle>
          <DialogDescription>Arraste pela alça. Os jogadores veem na mesma ordem.</DialogDescription>
        </DialogHeader>
        <Reorder.Group axis="y" values={names} onReorder={setNames} className="m-0 flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto p-0">
          {names.map((name, i) => {
            const c = cats.find((x) => x.name === name);
            return c && <OrderRow key={name} c={c} count={group.npcs.filter((n) => n.cat === name).length} onKeyMove={(d) => move(i, d)} />;
          })}
        </Reorder.Group>
        <DialogFooter><Button disabled={busy} onClick={save}>{busy ? "Salvando…" : "Salvar ordem"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Menu de uma categoria (só o mestre). */
function CategoryMenu({ group, c, onEdit, onOrder }) {
  const [busy, setBusy] = useState(false);
  const run = async (body, text) => {
    setBusy(true);
    await setNpcCategory(group.id, body).then(() => toast.success(text), (e) => toast.error(e.message));
    setBusy(false);
  };
  const remove = async () => {
    if (await globalConfirm(`Excluir a categoria ${c.name}? Os NPCs continuam na mesa, em “${OTHERS}”.`)) run({ from: c.name }, "Categoria excluída");
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="icon-sm" variant="ghost" disabled={busy} title="Opções da categoria" aria-label={`Opções da categoria ${c.name}`}><EllipsisVertical /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="tw">
        <DropdownMenuItem onSelect={onEdit}><Pencil /> Nome e NPCs</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => run({ from: c.name, hidden: !c.hidden }, c.hidden ? `Os jogadores veem ${c.name}` : `${c.name} ficou só para você`)}>{c.hidden ? <><Eye /> Mostrar aos jogadores</> : <><EyeOff /> Ocultar dos jogadores</>}</DropdownMenuItem>
        {catsOf(group).length > 1 && <DropdownMenuItem onSelect={onOrder}><ArrowUpDown /> Mudar a ordem</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={remove}><Trash2 /> Excluir categoria</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Categorias recolhidas, guardadas neste aparelho por mesa. */
function useClosed(groupId) {
  const key = `aniq.npcCats.${groupId}`;
  const [closed, setClosed] = useState(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  });
  const toggle = (c) => {
    const next = closed.includes(c) ? closed.filter((x) => x !== c) : [...closed, c];
    setClosed(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      /* só nesta tela */
    }
  };
  return [closed, toggle];
}

/** Mostrar sempre passa por aqui: depois que a mesa viu, não dá para desver. */
function ShowDialog({ group, npc, onClose }) {
  const [busy, setBusy] = useState(false);
  const show = async () => {
    setBusy(true);
    try {
      await setGroupNpc(group.id, npc.id, { shown: true });
      toast.success(`Os jogadores já veem ${npcName(npc)}`);
      onClose();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog open={!!npc} onOpenChange={(v) => !v && !busy && onClose()}>
      <DialogContent className="tw sm:max-w-sm">
        {npc && (
          <>
            <DialogHeader>
              <DialogTitle>Mostrar aos jogadores?</DialogTitle>
              <DialogDescription>Todos na mesa recebem um aviso e veem exatamente isto. A ficha do NPC continua só sua.</DialogDescription>
            </DialogHeader>
            <div className="flex items-start gap-3 rounded-xl border bg-muted/40 p-3">
              <Portrait n={npc} className="size-16" />
              <div className="min-w-0">
                <p className="m-0 break-words text-sm font-semibold">{npcName(npc)}</p>
                <p className={cn("m-0 text-xs font-medium", NPC_STATUS[npc.status].tone)}>{NPC_STATUS[npc.status].label}</p>
                {npc.note && <p className="m-0 mt-1 whitespace-pre-line break-words text-xs text-muted-foreground">{npc.note}</p>}
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button variant="ghost" disabled={busy} onClick={onClose}>Deixar oculto</Button>
              <Button disabled={busy} onClick={show}><Eye /> {busy ? "Mostrando…" : "Mostrar"}</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

/** Gravações do mestre num NPC: trava os botões enquanto envia e avisa o resultado. */
function useRun() {
  const [busy, setBusy] = useState(false);
  const run = async (p, text) => {
    setBusy(true);
    await p.then(() => text && toast.success(text), (e) => toast.error(e.message));
    setBusy(false);
  };
  return [busy, run];
}

/** Ficha, editar e mais opções (só o mestre). */
function NpcMenu({ n, group, onEdit, onNewCategory }) {
  const navigate = useNavigate();
  const [busy, run] = useRun();
  const remove = async () => {
    if (await globalConfirm(`Tirar ${n.name} da mesa? ${n.npcId ? "A ficha continua nos seus NPCs." : "Ele não tem ficha: o que você escreveu aqui se perde."}`)) run(removeGroupNpc(group.id, n.id), `${n.name} saiu da mesa`);
  };
  return (
    <span className="-mr-1 -mt-1 flex shrink-0">
      {n.npcId && !n.gone && <Button size="icon-sm" variant="ghost" title="Abrir a ficha" aria-label={`Abrir a ficha de ${n.name}`} onClick={() => navigate(`/npc-gallery/${n.npcId}`)}><ExternalLink /></Button>}
      <Button size="icon-sm" variant="ghost" title="Nome e descrição" aria-label={`Editar ${n.name}`} onClick={onEdit}><Pencil /></Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button size="icon-sm" variant="ghost" disabled={busy} title="Mais opções" aria-label={`Mais opções de ${n.name}`}><EllipsisVertical /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="tw max-w-64">
          <DropdownMenuLabel>Mover para</DropdownMenuLabel>
          <DropdownMenuRadioGroup value={n.cat || ""} onValueChange={(c) => c !== (n.cat || "") && run(setGroupNpc(group.id, n.id, { cat: c }), `${n.name} foi para ${c || OTHERS}`)}>
            {catsOf(group).map((c) => <DropdownMenuRadioItem key={c.name} value={c.name}><span className="min-w-0 break-words">{c.name}</span></DropdownMenuRadioItem>)}
            {catsOf(group).length > 0 && <DropdownMenuRadioItem value="">{OTHERS}</DropdownMenuRadioItem>}
          </DropdownMenuRadioGroup>
          <DropdownMenuItem onSelect={onNewCategory}><FolderPlus /> Nova categoria…</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={remove}><Trash2 /> Tirar da mesa</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}

function NpcEffects({ n, master, me, effects, onRemoveEffect }) {
  if (!effects.length) return null;
  return (
    <ul aria-label={`Efeitos em ${n.name}`} className="m-0 flex flex-wrap gap-1 p-0">
      {effects.map((e) => {
        const can = master || e.fromUid === me;
        const body = <><Sparkles className="size-3 shrink-0" /> <span className="truncate">{e.title}</span></>;
        const cls = "inline-flex min-h-6 max-w-full items-center gap-1 rounded-md border border-violet-500/40 bg-violet-500/10 px-1.5 text-[0.6875rem] font-medium text-violet-700 dark:text-violet-300";
        const title = [`De ${e.fromName}`, e.duration, e.text].filter(Boolean).join("\n");
        return <li key={e.id} className="max-w-full list-none">{can ? <button type="button" title={`${title}\nToque para remover`} aria-label={`Remover ${e.title} de ${n.name}`} onClick={() => onRemoveEffect(e)} className={cn(cls, "hover:bg-violet-500/20")}>{body}</button> : <span title={title} className={cls}>{body}</span>}</li>;
      })}
    </ul>
  );
}

/** Situação e mostrar ou ocultar (só o mestre). */
function NpcControls({ n, group, onShow }) {
  const [busy, run] = useRun();
  return (
    <div className="mt-auto flex flex-wrap items-center gap-2 border-t pt-3">
      <div role="group" aria-label={`Situação de ${n.name}`} className="flex flex-1 gap-1">
        {STATUS.map(([k, s]) => <button key={k} type="button" aria-pressed={n.status === k} disabled={busy} title={s.label} onClick={() => n.status !== k && run(setGroupNpc(group.id, n.id, { status: k }))} className={cn("flex min-h-9 items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", n.status === k ? s.on : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}><s.icon className="size-3.5" /> <span className={n.status === k ? "" : "sr-only"}>{s.label}</span></button>)}
      </div>
      <Button size="sm" variant={n.shown ? "outline" : "default"} disabled={busy} onClick={() => (n.shown ? run(setGroupNpc(group.id, n.id, { shown: false }), `${n.name} está oculto`) : onShow())}>{n.shown ? <><EyeOff /> Ocultar</> : <><Eye /> Mostrar</>}</Button>
    </div>
  );
}

function NpcItem({ n, group, me, effects, onShow, onEdit, onNewCategory, onRemoveEffect }) {
  const master = group.isOwner;
  const st = NPC_STATUS[n.status] || NPC_STATUS.alive;
  return (
    <li className={cn("flex list-none flex-col gap-3 rounded-2xl border bg-card p-3", master && !n.shown && "border-dashed")}>
      <div className="flex items-start gap-3">
        <PortraitZoom n={n} master={master} className="size-16" />
        <div className="min-w-0 flex-1">
          <h3 className={cn("m-0 break-words text-sm font-semibold leading-tight", n.status === "dead" && "text-muted-foreground line-through decoration-1")}>{n.name}</h3>
          {n.alias && <p className="m-0 break-words text-xs text-muted-foreground">Para os jogadores: {n.alias}</p>}
          {!master && <p className={cn("m-0 mt-0.5 flex items-center gap-1 text-xs font-medium", st.tone)}><st.icon className="size-3.5" /> {st.label}</p>}
          {n.note && <p className="m-0 mt-1 whitespace-pre-line break-words text-xs text-muted-foreground">{n.note}</p>}
          {n.music && <div className="mt-2"><ThemeButton npc={n.music} /></div>}
          {master && n.gone && <p className="m-0 mt-1 text-xs text-amber-700 dark:text-amber-300">A ficha deste NPC foi excluída.</p>}
        </div>
        {master && <NpcMenu n={n} group={group} onEdit={onEdit} onNewCategory={onNewCategory} />}
      </div>
      <NpcEffects n={n} master={master} me={me} effects={effects} onRemoveEffect={onRemoveEffect} />
      {master && <NpcControls n={n} group={group} onShow={onShow} />}
    </li>
  );
}

/** Galeria: a foto em destaque. O toque abre o NPC, com os mesmos controles da lista. */
function NpcGallery({ items, master, openCard }) {
  const cards = items.map((n) => {
    const st = NPC_STATUS[n.status] || NPC_STATUS.alive;
    return {
      id: n.id,
      title: n.name,
      src: n.img,
      imgClass: n.status === "dead" ? "grayscale" : n.status === "missing" ? "opacity-60" : "",
      detail: n.status !== "alive" && <span className="flex items-center gap-1 text-xs font-medium text-neutral-200"><st.icon className="size-3.5" /> {st.label}</span>,
      badge: master && !n.shown && <span title="Oculto dos jogadores" className="grid size-7 place-items-center rounded-full bg-black/60 text-white"><EyeOff aria-label="Oculto dos jogadores" className="size-3.5" /></span>,
    };
  });
  return <FocusCards cards={cards} onOpen={openCard} />;
}

const VIEW_KEY = "aniq.groupNpcs.view";
/** Lista ou galeria: escolha de cada pessoa, guardada no aparelho. */
function useNpcView() {
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "gallery" ? "gallery" : "list";
    } catch {
      return "list";
    }
  });
  const change = (v) => {
    setView(v);
    try {
      localStorage.setItem(VIEW_KEY, v);
    } catch { /* sem armazenamento, vale só agora */ }
  };
  return [view, change];
}

/** NPCs da mesa: o mestre põe, diz como estão e escolhe quem os jogadores conhecem. */
export default function GroupNpcs({ group: g, me, onRemoveEffect }) {
  const group = useMemo(() => ({ ...g, npcs: g.npcs || [] }), [g]);
  const master = group.isOwner;
  const [adding, setAdding] = useState(false);
  const [showing, setShowing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const all = group.npcs;
  const is = { all: () => true, hidden: (n) => !n.shown, ...Object.fromEntries(STATUS.map(([k]) => [k, (n) => n.status === k])) };
  const options = [["all", "Todos"], ...STATUS.map(([k, s]) => [k, s.label]), ...(master ? [["hidden", "Ocultos"]] : [])].map(([k, label]) => [k, label, all.filter(is[k]).length]).filter(([k, , n]) => k === "all" || n || k === filter);
  const cats = catsOf(group);
  const [picked, setPicked] = useState(null); // aba de categoria; "" = sem categoria, null = todas
  const inCat = (c) => all.filter((n) => (n.cat || "") === c).length;
  // O mestre vê também as vazias; "Outros" só aparece se houver alguém fora das categorias.
  const tabs = cats.length ? [...cats, ...(inCat("") ? [{ name: "" }] : [])] : [];
  const cat = tabs.some((c) => c.name === picked) ? picked : null; // a categoria pode ter sumido
  const list = all.filter((n) => cat === null || (n.cat || "") === cat).filter(is[filter] || is.all).filter((n) => norm(`${n.name} ${n.alias || ""}`).includes(norm(q.trim()))).sort((a, b) => npcName(a).localeCompare(npcName(b), "pt-BR"));
  const [closed, toggleClosed] = useClosed(group.id);
  const [category, setCategory] = useState(null); // { cat, ids? } em edição, null = fechado
  const [ordering, setOrdering] = useState(false);
  const plain = filter === "all" && !q.trim();
  const sections = tabs.length && cat === null ? tabs.map((c) => ({ c, list: list.filter((n) => (n.cat || "") === c.name) })).filter((x) => x.list.length || (master && plain)) : [{ c: null, list }];
  const catMenu = (c) => master && c?.name && <CategoryMenu group={group} c={c} onEdit={() => setCategory({ cat: c.name })} onOrder={() => setOrdering(true)} />;
  const tab = (key, label, n, on, c) => (
    <button key={key} type="button" aria-pressed={on} onClick={(e) => (setPicked(c ? c.name : null), e.currentTarget.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" }))} className={cn("flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground hover:border-primary/50 hover:text-foreground")}>
      <span className="max-w-48 truncate">{label}</span>
      {c?.hidden && <EyeOff aria-label="Oculta dos jogadores" className="size-3.5 shrink-0" />}
      <span className="text-xs tabular-nums opacity-75">{n}</span>
    </button>
  );
  const [view, setView] = useNpcView();
  const [card, setCard] = useState(null); // NPC aberto na galeria
  const fxOf = (n) => (group.effects || []).filter((e) => e.targetId === n.id);
  const grid = (items) => view === "gallery" ? <NpcGallery items={items} master={master} openCard={setCard} /> : (
    <ul className="m-0 grid items-stretch gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((n) => <NpcItem key={n.id} n={n} group={group} me={me} effects={fxOf(n)} onShow={() => setShowing(n.id)} onEdit={() => setEditing(n.id)} onNewCategory={() => setCategory({ cat: "", ids: [n.id] })} onRemoveEffect={onRemoveEffect} />)}
    </ul>
  );
  const byId = (id) => all.find((n) => n.id === id) || null;
  const opened = byId(card);
  const leave = (fn) => () => (setCard(null), fn()); // fecha a carta antes de abrir outra janela
  return (
    <div className="flex flex-col gap-4">
      {all.length > 0 && (
        <div className="flex flex-col gap-3">
          {(master || all.length > 6) && (
            <div className="flex flex-wrap items-center gap-2">
              {master && <Button variant="outline" size="sm" onClick={() => setAdding(true)}><Plus /> Adicionar NPCs</Button>}
              {master && <Button variant="outline" size="sm" onClick={() => setCategory({ cat: "" })}><FolderPlus /> Nova categoria</Button>}
              {all.length > 6 && (
                <label className="relative block min-w-44 flex-1 sm:max-w-64">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input value={q} aria-label="Buscar NPC" placeholder="Buscar" onChange={(e) => setQ(e.target.value)} className="h-9 pl-8" />
                </label>
              )}
            </div>
          )}
          <div className="flex items-center gap-2">
            {tabs.length > 0 && (
              <div role="group" aria-label="Categoria" className="flex min-w-0 gap-1.5 overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {tab("all", "Todos", all.length, cat === null)}
                {tabs.map((c) => tab(`c:${c.name}`, c.name || OTHERS, inCat(c.name), cat === c.name, c))}
              </div>
            )}
            <span className="flex shrink-0 items-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" variant={filter === "all" ? "outline" : "secondary"} aria-label={`Situação: ${options.find(([k]) => k === filter)?.[1] || "Todos"}`}><ListFilter /> {filter === "all" ? <span className={tabs.length ? "max-sm:sr-only" : ""}>Situação</span> : options.find(([k]) => k === filter)?.[1]}</Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="tw">
                  <DropdownMenuRadioGroup value={filter} onValueChange={setFilter}>
                    {options.map(([k, label, n]) => <DropdownMenuRadioItem key={k} value={k}>{label} <span className="ml-auto pl-4 text-xs tabular-nums text-muted-foreground">{n}</span></DropdownMenuRadioItem>)}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              {cat && catMenu(tabs.find((c) => c.name === cat))}
            </span>
            <span role="group" aria-label="Visualização" className="ml-auto flex shrink-0 rounded-lg border p-0.5">
              {[["list", "Lista", List], ["gallery", "Galeria", GalleryVerticalEnd]].map(([k, label, Icon]) => (
                <button key={k} type="button" aria-pressed={view === k} aria-label={label} title={label} onClick={() => setView(k)} className={cn("grid size-8 place-items-center rounded-md outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring", view === k ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}><Icon className="size-4" /></button>
              ))}
            </span>
          </div>
        </div>
      )}
      {all.length ? (
        <div className="flex flex-col gap-5">
          {sections.map(({ c, list: items }) => {
            if (c === null) return <React.Fragment key="all">{grid(items)}</React.Fragment>;
            const shut = closed.includes(c.name) && !q.trim(); // a busca abre todas
            const title = c.name || OTHERS;
            return (
              <section key={c.name || "none"} aria-label={title} className="flex flex-col gap-2.5">
                <div className="flex items-center gap-1">
                  <button type="button" aria-expanded={!shut} onClick={() => toggleClosed(c.name)} className="flex min-h-9 min-w-0 items-center gap-2 rounded-lg pr-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    <ChevronDown className={cn("size-4 shrink-0 text-muted-foreground transition-transform", shut && "-rotate-90")} />
                    <span className={cn("min-w-0 break-words text-sm font-semibold", !c.name && "text-muted-foreground")}>{title}</span>
                    {c.hidden && <EyeOff aria-label="Oculta dos jogadores" className="size-3.5 shrink-0 text-muted-foreground" />}
                    <span className="text-xs tabular-nums text-muted-foreground">{items.length}</span>
                  </button>
                  {catMenu(c)}
                  <span aria-hidden="true" className="h-px flex-1 bg-border" />
                </div>
                {!shut && (items.length ? grid(items) : <p className="m-0 text-sm text-muted-foreground">Ninguém aqui ainda. Use “Mover para” no NPC.</p>)}
              </section>
            );
          })}
          {!list.length && (cat !== null || !plain) && <p className="m-0 py-8 text-center text-sm text-muted-foreground">{plain ? "Ninguém nesta categoria ainda." : "Nenhum NPC com esse filtro."}</p>}
        </div>
      ) : (
        <EmptyState icon={VenetianMask} title={master ? "Quem a mesa já conheceu?" : "Nenhum NPC ainda"} description={master ? "Adicione seus NPCs e marque se estão vivos, mortos ou desaparecidos. Só você vê, até mostrar." : "Os NPCs que o mestre mostrar aparecem aqui."} action={master && <Button onClick={() => setAdding(true)}><Plus /> Adicionar NPCs</Button>} />
      )}
      {opened && (
        <PortraitDialog n={opened} master={master} open onClose={() => setCard(null)}>
          {(master || fxOf(opened).length > 0) && (
            <>
              {master && <div className="flex justify-end"><NpcMenu n={opened} group={group} onEdit={leave(() => setEditing(opened.id))} onNewCategory={leave(() => setCategory({ cat: "", ids: [opened.id] }))} /></div>}
              <NpcEffects n={opened} master={master} me={me} effects={fxOf(opened)} onRemoveEffect={onRemoveEffect} />
              {master && <NpcControls n={opened} group={group} onShow={leave(() => setShowing(opened.id))} />}
            </>
          )}
        </PortraitDialog>
      )}
      {master && (
        <>
          <AddDialog group={group} open={adding} onClose={() => setAdding(false)} />
          <ShowDialog group={group} npc={byId(showing)} onClose={() => setShowing(null)} />
          <EditDialog group={group} npc={byId(editing)} cats={cats.map((c) => c.name)} onClose={() => setEditing(null)} />
          <CategoryDialog group={group} edit={category} onClose={() => setCategory(null)} />
          <OrderDialog group={group} open={ordering} onClose={() => setOrdering(false)} />
        </>
      )}
    </div>
  );
}
