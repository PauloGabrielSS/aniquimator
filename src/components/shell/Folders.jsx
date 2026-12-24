import React, { useEffect, useMemo, useState } from "react";
import { Folder, FolderInput, FolderOpen, FolderPlus, Inbox, Layers, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { removeDocs, toastUndo } from "@/lib/undoRemove";
import { toast } from "@/components/shell/toast";
import ImagePicker from "@/components/shell/ImagePicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";

export const cleanFolder = (name) => String(name || "").trim().replace(/\s+/g, " ").slice(0, 40);

// Pastas de personagens e de NPCs ficam na mesma coleção (só o dono vê); `kind`
// separa as de NPC. As antigas, sem `kind`, são de personagens.
const TEXT = {
  pc: { docs: "player-personal", one: "Personagem", back: "Os personagens não são apagados: voltam para “Sem pasta”.", move: "O personagem será movido para ela.", hint: "Ex.: Campanha de Ardis, Rascunhos, Aposentados." },
  npc: { docs: "npc-personal", one: "NPC", back: "Os NPCs não são apagados: voltam para “Sem pasta”.", move: "O NPC será movido para ela.", hint: "Ex.: Vilões, Cidade Alta, Feras do pântano." },
};

const readView = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key)) || { type: "all" };
  } catch {
    return { type: "all" };
  }
};

/** Pastas de uma galeria. `items`: todos os registros da pessoa (com `folder`). */
export function useFolders({ user, kind, items }) {
  const tx = TEXT[kind];
  const viewKey = `aniq.${kind}Folder`;
  const uid = user?.uid;
  const q = useMemo(() => (uid ? query(collection(firestore, "pc-folders"), where("uid", "==", uid)) : null), [uid]);
  const [all, loading] = useCollectionData(q, { idField: "id" });
  const docs = useMemo(() => (all || []).filter((f) => (f.kind || "pc") === kind), [all, kind]);
  const docOf = (name) => docs.find((f) => f.name === name);
  const [view, setViewState] = useState(() => readView(viewKey)); // all | none | folder | group
  const setView = (v) => {
    setViewState(v);
    try {
      sessionStorage.setItem(viewKey, JSON.stringify(v));
    } catch {
      /* só não lembra */
    }
  };
  const [dialog, setDialog] = useState(null); // { mode: "new"|"edit", from?, value, image, moveId? }
  const [asking, setAsking] = useState(null); // pasta a apagar

  const names = useMemo(() => {
    const set = new Set(docs.map((f) => f.name));
    items.forEach((c) => c.folder && set.add(c.folder));
    return [...set].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [items, docs]);
  // A pasta lembrada pode ter sido apagada ou renomeada em outro aparelho.
  useEffect(() => {
    if (view.type === "folder" && all && !loading && items.length && !names.includes(view.name)) setView({ type: "all" });
  }, [all, loading, names, view]); // eslint-disable-line react-hooks/exhaustive-deps

  const put = (id, folder) => updateDoc(doc(firestore, tx.docs, id), { folder: cleanFolder(folder) });
  const create = (name, image = "") => addDoc(collection(firestore, "pc-folders"), { uid, name, image, ...(kind !== "pc" && { kind }) });
  const ensure = async (name, image) => {
    const f = docOf(name);
    if (!f) return create(name, image || "");
    if (image !== undefined && image !== f.image) await updateDoc(doc(firestore, "pc-folders", f.id), { image });
  };
  const moveTo = async (id, folder) => {
    const name = cleanFolder(folder);
    await put(id, name);
    if (name) await ensure(name);
    const who = items.find((x) => x.id === id)?.name || tx.one;
    toast.success(name ? `${who} → ${name}` : `${who} saiu da pasta`);
  };
  const submit = async (e) => {
    e.preventDefault();
    const name = cleanFolder(dialog.value);
    if (!name) return;
    const image = dialog.image || "";
    if (dialog.mode === "edit") {
      const from = dialog.from;
      if (name !== from && names.includes(name)) return toast.error("Já existe uma pasta com esse nome.");
      const f = docOf(from);
      if (f) await updateDoc(doc(firestore, "pc-folders", f.id), { name, image });
      else await create(name, image);
      if (name !== from) {
        await Promise.all(items.filter((c) => c.folder === from).map((c) => put(c.id, name)));
        if (view.type === "folder" && view.name === from) setView({ type: "folder", name });
      }
    } else {
      await ensure(name, image || undefined);
      if (dialog.moveId) await moveTo(dialog.moveId, name);
      else setView({ type: "folder", name });
    }
    setDialog(null);
  };
  const remove = async (name) => {
    setAsking(null);
    try {
      const inside = items.filter((c) => c.folder === name).map((c) => c.id);
      await Promise.all(inside.map((id) => put(id, "")));
      const putBack = () => Promise.all(inside.map((id) => put(id, name)));
      const refs = docs.filter((f) => f.name === name).map((f) => doc(firestore, "pc-folders", f.id));
      if (refs.length) await removeDocs(refs, `pasta ${name}`, { onUndo: putBack });
      else toastUndo(`pasta ${name}`, putBack);
      if (view.type === "folder" && view.name === name) setView({ type: "all" });
    } catch (err) {
      toast.error(err.message);
    }
  };

  const dialogs = (
    <>
      <Dialog open={!!dialog} onOpenChange={(v) => !v && setDialog(null)}>
        <DialogContent className="tw sm:max-w-md">
          <form onSubmit={submit} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{dialog?.mode === "edit" ? "Editar pasta" : "Nova pasta"}</DialogTitle>
              <DialogDescription>{dialog?.moveId ? tx.move : tx.hint}</DialogDescription>
            </DialogHeader>
            <Input autoFocus value={dialog?.value || ""} maxLength={40} placeholder="Nome da pasta" onChange={(e) => setDialog((d) => ({ ...d, value: e.target.value }))} />
            <div>
              <p className="mb-2 text-sm font-medium">Imagem da pasta (opcional)</p>
              <ImagePicker preset="folder" compact value={dialog?.image || ""} onChange={(image) => setDialog((d) => ({ ...d, image }))} />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setDialog(null)}>Cancelar</Button>
              <Button type="submit" disabled={!cleanFolder(dialog?.value)}>{dialog?.mode === "edit" ? "Salvar" : "Criar pasta"}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!asking} onOpenChange={(v) => !v && setAsking(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar a pasta “{asking}”?</AlertDialogTitle>
            <AlertDialogDescription>{tx.back}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => remove(asking)}>Apagar pasta</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  return {
    kind,
    docs: all ? docs : null,
    names,
    docOf,
    view,
    setView,
    moveTo,
    dialogs,
    create,
    count: (f) => items.filter((c) => (c.folder || "") === f).length,
    total: items.length,
    /** Pasta em que algo novo deve nascer. */
    current: view.type === "folder" ? view.name : "",
    filter: (c) => (view.type === "none" ? !c.folder : view.type === "folder" ? c.folder === view.name : true),
    openNew: (moveId) => setDialog({ mode: "new", value: "", image: "", moveId }),
    openEdit: (name) => setDialog({ mode: "edit", from: name, value: name, image: docOf(name)?.image || "" }),
    askRemove: setAsking,
  };
}

/** Submenu "Mover para pasta". `K` são as peças do menu (veja CardMenu). */
export function FolderMenu({ K, F, item }) {
  return (
    <K.Sub>
      <K.SubTrigger><FolderInput className="size-4 text-muted-foreground" /> Mover para pasta</K.SubTrigger>
      <K.SubContent className="max-h-72 overflow-y-auto">
        {F.names.length > 0 && <K.Label>Pastas</K.Label>}
        {F.names.map((f) => <K.Item key={f} disabled={item.folder === f} onSelect={() => F.moveTo(item.id, f)}><Folder /> {f}</K.Item>)}
        {item.folder && <K.Item onSelect={() => F.moveTo(item.id, "")}><Inbox /> Tirar da pasta</K.Item>}
        {(F.names.length > 0 || item.folder) && <K.Sep />}
        <K.Item onSelect={() => F.openNew(item.id)}><FolderPlus /> Nova pasta…</K.Item>
      </K.SubContent>
    </K.Sub>
  );
}

/** Item da barra lateral (pasta, grupo ou filtro). Aceita soltar cartões. */
export function SideItem({ active, icon: Icon, label, count, onClick, onDrop, dragType, swatch, image, imageWide, menu }) {
  const [over, setOver] = useState(false);
  return (
    <div
      className={cn(
        "group flex items-center rounded-lg transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
        over && "ring-2 ring-primary"
      )}
      onDragOver={onDrop ? (e) => (e.preventDefault(), setOver(true)) : undefined}
      onDragLeave={onDrop ? () => setOver(false) : undefined}
      onDrop={
        onDrop
          ? (e) => {
              e.preventDefault();
              setOver(false);
              const id = e.dataTransfer.getData(dragType);
              if (id) onDrop(id);
            }
          : undefined
      }
    >
      <button type="button" onClick={onClick} className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-left text-sm" aria-pressed={active}>
        {image ? (
          <span
            aria-hidden
            className={cn("block shrink-0 rounded bg-center bg-no-repeat", imageWide ? "bg-muted bg-contain" : "bg-cover")}
            style={{ width: imageWide ? 30 : 20, height: 20, minWidth: imageWide ? 30 : 20, backgroundImage: `url("${image}")` }}
          />
        ) : swatch ? (
          <span className="size-3.5 shrink-0 rounded" style={{ background: swatch }} />
        ) : (
          <Icon className="size-4 shrink-0" />
        )}
        <span className="min-w-0 flex-1 truncate font-medium">{label}</span>
        <span className="text-xs tabular-nums opacity-70">{count}</span>
      </button>
      {menu}
    </div>
  );
}

export const dragTypeOf = (kind) => `text/aniq-${kind}`;

/** Barra lateral do computador: Todos, Sem pasta e as pastas. `children` vem depois. */
export function FolderRail({ F, empty, tip, children }) {
  const drop = { dragType: dragTypeOf(F.kind) };
  return (
    <nav className="space-y-4" aria-label="Pastas">
      <div className="space-y-0.5">
        <SideItem active={F.view.type === "all"} icon={Layers} label="Todos" count={F.total} onClick={() => F.setView({ type: "all" })} />
        <SideItem active={F.view.type === "none"} icon={Inbox} label="Sem pasta" count={F.count("")} onClick={() => F.setView({ type: "none" })} {...drop} onDrop={(id) => F.moveTo(id, "")} />
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between px-2.5">
          <span className="text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">PASTAS</span>
          <Button variant="ghost" size="icon-xs" aria-label="Nova pasta" onClick={() => F.openNew()}><FolderPlus /></Button>
        </div>
        <div className="space-y-0.5">
          {F.names.map((f) => {
            const active = F.view.type === "folder" && F.view.name === f;
            return (
              <SideItem
                key={f}
                active={active}
                icon={active ? FolderOpen : Folder}
                image={F.docOf(f)?.image}
                label={f}
                count={F.count(f)}
                onClick={() => F.setView({ type: "folder", name: f })}
                {...drop}
                onDrop={(id) => F.moveTo(id, f)}
                menu={
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button type="button" className="mr-1 rounded-md p-1 opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 focus-visible:opacity-100" aria-label={`Opções da pasta ${f}`}>
                        <MoreHorizontal className="size-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onSelect={() => F.openEdit(f)}><Pencil /> Editar (nome e imagem)</DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => F.askRemove(f)}><Trash2 /> Apagar pasta</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
            );
          })}
          {!F.names.length && <p className="px-2.5 py-1 text-xs text-muted-foreground">{empty}</p>}
        </div>
      </div>
      {children}
      <p className="px-2.5 text-[0.6875rem] text-muted-foreground">{tip}</p>
    </nav>
  );
}

/** Celular: as pastas numa faixa que rola. `extra`: [{ key, label, on, go }]. */
export function FolderStrip({ F, extra = [], className }) {
  const items = [
    { key: "all", label: `Todos · ${F.total}`, on: F.view.type === "all", go: () => F.setView({ type: "all" }) },
    { key: "none", label: `Sem pasta · ${F.count("")}`, on: F.view.type === "none", go: () => F.setView({ type: "none" }) },
    ...F.names.map((f) => ({ key: "f" + f, label: `${f} · ${F.count(f)}`, on: F.view.type === "folder" && F.view.name === f, go: () => F.setView({ type: "folder", name: f }) })),
    ...extra,
  ];
  return (
    <div className={cn("-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1", className)}>
      {items.map((x) => (
        <button key={x.key} type="button" aria-pressed={x.on} onClick={x.go} className={cn("min-h-8 shrink-0 rounded-full border px-3 py-1 text-xs font-medium", x.on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground")}>
          {x.label}
        </button>
      ))}
      <button type="button" onClick={() => F.openNew()} className="min-h-8 shrink-0 rounded-full border border-dashed px-3 py-1 text-xs text-muted-foreground">+ Pasta</button>
    </div>
  );
}

/** Título da pasta aberta, com imagem, total e os botões de editar e apagar. */
export function FolderTitle({ F, title, icon, count }) {
  const folder = F.view.type === "folder" ? F.view.name : null;
  const img = folder && F.docOf(folder)?.image;
  return (
    <h2 className="mr-auto flex min-w-0 items-center gap-2 text-lg font-semibold">
      {folder ? img ? <img src={img} alt="" className="size-9 shrink-0 rounded-lg object-cover" /> : <FolderOpen className="size-5 shrink-0 text-muted-foreground" /> : icon}
      <span className="min-w-0 break-words">{folder || title}</span>
      <span className="text-sm font-normal text-muted-foreground">{count}</span>
      {folder && (
        <span className="flex">
          <Button variant="ghost" size="icon-sm" aria-label="Editar pasta" onClick={() => F.openEdit(folder)}><Pencil /></Button>
          <Button variant="ghost" size="icon-sm" aria-label="Apagar pasta" className="lg:hidden" onClick={() => F.askRemove(folder)}><Trash2 /></Button>
        </span>
      )}
    </h2>
  );
}
