import React, { useEffect, useMemo, useRef, useState } from "react";
import { removeDocs, toastUndo } from "@/lib/undoRemove";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownAZ,
  Copy,
  Download,
  Folder,
  FolderInput,
  FolderOpen,
  FolderPlus,
  Inbox,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  UserRound,
  UsersRound,
  Layers,
} from "lucide-react";
import Layout from "../../components/Layout";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import CharacterCard from "@/components/shell/CharacterCard";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { appUrl } from "@/lib/appUrl";
import { firestore, auth } from "../../firebase";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { validateCharacter } from "../../utility/validateJson";
import { newPlayer } from "../../libs/newPlayer";
import { closeCharTab } from "../../libs/charTabs";
import { getPalette } from "../../theme/palettes";
import ImagePicker from "@/components/shell/ImagePicker";

const EMPTY_FOLDERS_KEY = "aniquimator.pcFolders";
const SORTS = {
  "name-asc": { label: "Nome (A–Z)", fn: (a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR") },
  "name-desc": { label: "Nome (Z–A)", fn: (a, b) => (b.name || "").localeCompare(a.name || "", "pt-BR") },
  "lvl-desc": { label: "Maior nível", fn: (a, b) => (b.lvl || 0) - (a.lvl || 0) || (a.name || "").localeCompare(b.name || "") },
  "lvl-asc": { label: "Menor nível", fn: (a, b) => (a.lvl || 0) - (b.lvl || 0) || (a.name || "").localeCompare(b.name || "") },
};

const readEmptyFolders = () => {
  try {
    return JSON.parse(localStorage.getItem(EMPTY_FOLDERS_KEY) || "[]");
  } catch {
    return [];
  }
};
const saveEmptyFolders = (list) => {
  try {
    localStorage.setItem(EMPTY_FOLDERS_KEY, JSON.stringify(list));
  } catch {
    /* ignora */
  }
};

const cleanFolder = (name) => String(name || "").trim().replace(/\s+/g, " ").slice(0, 40);

/** Item da barra lateral (pasta, grupo ou filtro). Aceita soltar personagens. */
function SideItem({ active, icon: Icon, label, count, onClick, onDrop, swatch, image, imageWide, menu }) {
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
              const id = e.dataTransfer.getData("text/aniq-pc");
              if (id) onDrop(id);
            }
          : undefined
      }
    >
      <button
        type="button"
        onClick={onClick}
        className="flex min-w-0 flex-1 items-center gap-2 px-2.5 py-1.5 text-left text-sm"
        aria-pressed={active}
      >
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

export default function PlayerGallery() {
  const navigate = useNavigate();
  const [user, loadingUser] = useAuthState(auth);

  const personalQuery = useMemo(
    () => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null),
    [user]
  );
  const [list, loading] = useCollectionData(personalQuery, { idField: "id" });
  const characters = list || [];
  const { groups } = useGroups();

  // Pastas: cada uma é um registro { uid, name, image } (só o dono vê).
  const folderQuery = useMemo(
    () => (user ? query(collection(firestore, "pc-folders"), where("uid", "==", user.uid)) : null),
    [user]
  );
  const [folderList, foldersLoading] = useCollectionData(folderQuery, { idField: "id" });
  const folderDocs = folderList || [];
  const folderDoc = (name) => folderDocs.find((f) => f.name === name);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(() => localStorage.getItem("aniquimator.pcSort") || "name-asc");
  const [view, setView] = useState({ type: "all" }); // all | none | folder | group

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [folderDialog, setFolderDialog] = useState(null); // { mode: "new"|"edit", from?, value, image, moveId? }
  const [confirm, setConfirm] = useState(null);
  const fileRef = useRef(null);

  /* ---------- Pastas ---------- */
  const folders = useMemo(() => {
    const names = new Set(folderDocs.map((f) => f.name));
    characters.forEach((c) => c.folder && names.add(c.folder));
    return [...names].sort((a, b) => a.localeCompare(b, "pt-BR"));
  }, [characters, folderDocs]);

  // Pastas vazias criadas antes neste aparelho (guardadas no navegador) viram registros.
  useEffect(() => {
    if (!user || foldersLoading || !folderList) return;
    const old = readEmptyFolders();
    if (!old.length) return;
    saveEmptyFolders([]);
    old
      .filter((n) => !folderList.some((f) => f.name === n))
      .forEach((name) => addDoc(collection(firestore, "pc-folders"), { uid: user.uid, name, image: "" }));
  }, [user, foldersLoading, folderList]);
  const countIn = (f) => characters.filter((c) => (c.folder || "") === f).length;

  const setFolderOf = async (id, folder) => {
    await updateDoc(doc(firestore, "player-personal", id), { folder: cleanFolder(folder) });
  };

  const ensureFolderDoc = async (name, image) => {
    const existing = folderDoc(name);
    if (existing) {
      if (image !== undefined && image !== existing.image) {
        await updateDoc(doc(firestore, "pc-folders", existing.id), { image });
      }
      return;
    }
    await addDoc(collection(firestore, "pc-folders"), { uid: user.uid, name, image: image || "" });
  };

  const moveTo = async (id, folder) => {
    const name = cleanFolder(folder);
    await setFolderOf(id, name);
    if (name) await ensureFolderDoc(name);
    const c = characters.find((x) => x.id === id);
    toast.success(name ? `${c?.name || "Personagem"} → ${name}` : `${c?.name || "Personagem"} saiu da pasta`);
  };

  const submitFolder = async (e) => {
    e.preventDefault();
    const name = cleanFolder(folderDialog.value);
    if (!name) return;
    const image = folderDialog.image || "";
    if (folderDialog.mode === "edit") {
      const from = folderDialog.from;
      if (name !== from && folders.includes(name)) return toast.error("Já existe uma pasta com esse nome.");
      const existing = folderDoc(from);
      if (existing) await updateDoc(doc(firestore, "pc-folders", existing.id), { name, image });
      else await addDoc(collection(firestore, "pc-folders"), { uid: user.uid, name, image });
      if (name !== from) {
        await Promise.all(characters.filter((c) => c.folder === from).map((c) => setFolderOf(c.id, name)));
        if (view.type === "folder" && view.name === from) setView({ type: "folder", name });
      }
    } else {
      if (folders.includes(name)) {
        await ensureFolderDoc(name, image || undefined);
      } else {
        await addDoc(collection(firestore, "pc-folders"), { uid: user.uid, name, image });
      }
      if (folderDialog.moveId) await moveTo(folderDialog.moveId, name);
      else setView({ type: "folder", name });
    }
    setFolderDialog(null);
  };

  const removeFolder = (name) =>
    setConfirm({
      title: `Apagar a pasta “${name}”?`,
      text: "Os personagens não são apagados: voltam para “Sem pasta”.",
      action: async () => {
        const inside = characters.filter((c) => c.folder === name).map((c) => c.id);
        await Promise.all(inside.map((id) => setFolderOf(id, "")));
        const putBack = () => Promise.all(inside.map((id) => setFolderOf(id, name)));
        const docs = folderDocs.filter((f) => f.name === name).map((f) => doc(firestore, "pc-folders", f.id));
        if (docs.length) await removeDocs(docs, `pasta ${name}`, { onUndo: putBack });
        else toastUndo(`pasta ${name}`, putBack);
        if (view.type === "folder" && view.name === name) setView({ type: "all" });
      },
    });

  /* ---------- Personagens ---------- */
  const create = async (e) => {
    e.preventDefault();
    if (!newName.trim() || creating || !user) return;
    setCreating(true);
    try {
      const folder = view.type === "folder" ? view.name : "";
      const ref = await addDoc(collection(firestore, "player-personal"), newPlayer({ uid: user.uid, name: newName, folder }));
      setCreateOpen(false);
      setNewName("");
      navigate(`/pc-gallery/${ref.id}`, { state: { from: "/pc-gallery" } });
    } finally {
      setCreating(false);
    }
  };

  const duplicate = async (c) => {
    const data = { ...c, uid: user.uid, published: false, name: `${c.name} (cópia)` };
    delete data.id;
    const ref = await addDoc(collection(firestore, "player-personal"), data);
    toast.success("Cópia criada");
    navigate(`/pc-gallery/${ref.id}`, { state: { from: "/pc-gallery" } });
  };

  const remove = (c) =>
    setConfirm({
      title: `Apagar ${c.name || "este personagem"}?`,
      text: "Dá para desfazer por alguns segundos. Depois disso, só com um backup: exporte o JSON antes, se quiser guardar.",
      destructive: true,
      action: () => (closeCharTab(`pc:${c.id}`), removeDocs(doc(firestore, "player-personal", c.id), c.name || "personagem")),
    });

  const copyLink = async (c) => {
    await navigator.clipboard.writeText(appUrl(`/pc-gallery/${c.id}`));
    toast.success("Link copiado");
  };

  const exportJson = (c) => {
    const blob = new Blob([JSON.stringify({ ...c, dataType: "pc" })], { type: "text/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${c.name || "personagem"}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const importJson = async (file) => {
    try {
      const data = JSON.parse(await file.text());
      if (!validateCharacter(data)) return toast.error("Este arquivo não é uma ficha de personagem válida.");
      delete data.id;
      data.uid = user.uid;
      data.published = false;
      data.folder = view.type === "folder" ? view.name : data.folder || "";
      await addDoc(collection(firestore, "player-personal"), data);
      toast.success(`${data.name || "Personagem"} importado`);
    } catch {
      toast.error("Não foi possível ler o arquivo JSON.");
    }
  };

  /* ---------- Filtro ---------- */
  const visible = useMemo(() => {
    let out = characters;
    if (view.type === "none") out = out.filter((c) => !c.folder);
    if (view.type === "folder") out = out.filter((c) => c.folder === view.name);
    if (view.type === "group") out = out.filter((c) => (c.groups || []).includes(view.id));
    const q = search.trim().toLowerCase();
    if (q) {
      out = out.filter((c) =>
        [c.name, c.info?.identity, c.folder, ...(c.classes || []).map((k) => k.name)]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      );
    }
    return [...out].sort(SORTS[sort]?.fn || SORTS["name-asc"].fn);
  }, [characters, view, search, sort]);

  const viewTitle =
    view.type === "folder"
      ? view.name
      : view.type === "none"
      ? "Sem pasta"
      : view.type === "group"
      ? groups.find((g) => g.id === view.id)?.name || "Grupo"
      : "Todos os personagens";

  const isLoading = loadingUser || (loading && !list);

  const sidebar = (
    <nav className="space-y-4" aria-label="Pastas e grupos">
      <div className="space-y-0.5">
        <SideItem active={view.type === "all"} icon={Layers} label="Todos" count={characters.length} onClick={() => setView({ type: "all" })} />
        <SideItem
          active={view.type === "none"}
          icon={Inbox}
          label="Sem pasta"
          count={countIn("")}
          onClick={() => setView({ type: "none" })}
          onDrop={(id) => moveTo(id, "")}
        />
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between px-2.5">
          <span className="text-[11px] font-semibold tracking-wide text-muted-foreground">PASTAS</span>
          <Button variant="ghost" size="icon-xs" aria-label="Nova pasta" onClick={() => setFolderDialog({ mode: "new", value: "", image: "" })}>
            <FolderPlus />
          </Button>
        </div>
        <div className="space-y-0.5">
          {folders.map((f) => {
            const active = view.type === "folder" && view.name === f;
            return (
              <SideItem
                key={f}
                active={active}
                icon={active ? FolderOpen : Folder}
                image={folderDoc(f)?.image}
                label={f}
                count={countIn(f)}
                onClick={() => setView({ type: "folder", name: f })}
                onDrop={(id) => moveTo(id, f)}
                menu={
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="mr-1 rounded-md p-1 opacity-0 transition-opacity hover:bg-background group-hover:opacity-100 focus-visible:opacity-100"
                        aria-label={`Opções da pasta ${f}`}
                      >
                        <MoreHorizontal className="size-3.5" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      <DropdownMenuItem onSelect={() => setFolderDialog({ mode: "edit", from: f, value: f, image: folderDoc(f)?.image || "" })}>
                        <Pencil /> Editar (nome e imagem)
                      </DropdownMenuItem>
                      <DropdownMenuItem variant="destructive" onSelect={() => removeFolder(f)}>
                        <Trash2 /> Apagar pasta
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                }
              />
            );
          })}
          {!folders.length && (
            <p className="px-2.5 py-1 text-xs text-muted-foreground">
              Crie pastas para separar campanhas, personagens antigos ou rascunhos.
            </p>
          )}
        </div>
      </div>

      {GROUPS_AVAILABLE && groups.length > 0 && (
        <div>
          <div className="mb-1 px-2.5 text-[11px] font-semibold tracking-wide text-muted-foreground">GRUPOS</div>
          <div className="space-y-0.5">
            {groups.map((g) => (
              <SideItem
                key={g.id}
                active={view.type === "group" && view.id === g.id}
                icon={UsersRound}
                swatch={g.theme ? getPalette(g.theme).base : null}
                image={g.image || undefined}
                imageWide
                label={g.name}
                count={characters.filter((c) => (c.groups || []).includes(g.id)).length}
                onClick={() => setView({ type: "group", id: g.id })}
              />
            ))}
          </div>
        </div>
      )}
      <p className="px-2.5 text-[11px] text-muted-foreground">Dica: arraste um personagem para uma pasta.</p>
    </nav>
  );

  return (
    <Layout>
      <PageHeader
        title="Personagens"
        description={`${characters.length} ${characters.length === 1 ? "personagem" : "personagens"}. Organize em pastas e coloque nos grupos da sua mesa.`}
        actions={
          <>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload /> Importar JSON
            </Button>
            <Button onClick={() => setCreateOpen(true)}>
              <Plus /> Novo personagem
            </Button>
          </>
        }
      />
      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) importJson(f);
        }}
      />

      <div className="tw grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        {/* Celular: pastas em faixa rolável */}
        <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden">
          {[
            { key: "all", label: `Todos · ${characters.length}`, on: view.type === "all", go: () => setView({ type: "all" }) },
            { key: "none", label: `Sem pasta · ${countIn("")}`, on: view.type === "none", go: () => setView({ type: "none" }) },
            ...folders.map((f) => ({ key: "f" + f, label: `${f} · ${countIn(f)}`, on: view.type === "folder" && view.name === f, go: () => setView({ type: "folder", name: f }) })),
            ...(GROUPS_AVAILABLE ? groups : []).map((g) => ({ key: "g" + g.id, label: `👥 ${g.name}`, on: view.type === "group" && view.id === g.id, go: () => setView({ type: "group", id: g.id }) })),
          ].map((x) => (
            <button
              key={x.key}
              type="button"
              onClick={x.go}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-xs font-medium",
                x.on ? "border-primary bg-primary text-primary-foreground" : "text-muted-foreground"
              )}
            >
              {x.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFolderDialog({ mode: "new", value: "", image: "" })}
            className="shrink-0 rounded-full border border-dashed px-3 py-1 text-xs text-muted-foreground"
          >
            + Pasta
          </button>
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-20">{sidebar}</div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-auto flex items-center gap-2 text-lg font-semibold">
              {view.type === "folder" ? (
                folderDoc(view.name)?.image ? (
                  <img src={folderDoc(view.name).image} alt="" className="size-9 rounded-lg object-cover" />
                ) : (
                  <FolderOpen className="size-5 text-muted-foreground" />
                )
              ) : view.type === "group" ? (
                groups.find((g) => g.id === view.id)?.image ? (
                  <span
                    aria-hidden
                    className="block shrink-0 rounded-lg border bg-muted bg-contain bg-center bg-no-repeat"
                    style={{ width: 54, height: 36, minWidth: 54, backgroundImage: `url("${groups.find((g) => g.id === view.id).image}")` }}
                  />
                ) : (
                  <UsersRound className="size-5 text-muted-foreground" />
                )
              ) : null}
              {viewTitle}
              <span className="text-sm font-normal text-muted-foreground">{visible.length}</span>
              {view.type === "folder" && (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Editar pasta"
                  onClick={() => setFolderDialog({ mode: "edit", from: view.name, value: view.name, image: folderDoc(view.name)?.image || "" })}
                >
                  <Pencil />
                </Button>
              )}
            </h2>
            <div className="relative w-full sm:w-60">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar nome, classe, identidade…" className="pl-8" />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <ArrowDownAZ /> {SORTS[sort]?.label}
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {Object.entries(SORTS).map(([k, v]) => (
                  <DropdownMenuItem
                    key={k}
                    onSelect={() => {
                      setSort(k);
                      localStorage.setItem("aniquimator.pcSort", k);
                    }}
                  >
                    {v.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : !characters.length ? (
            <EmptyState
              icon={UserRound}
              title="Nenhum personagem ainda"
              description="Crie seu primeiro personagem ou importe uma ficha em JSON."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus /> Novo personagem
                </Button>
              }
            />
          ) : !visible.length ? (
            <EmptyState
              icon={view.type === "folder" ? FolderOpen : Search}
              title={search ? "Nada encontrado" : "Nenhum personagem aqui"}
              description={
                search
                  ? "Tente outro termo de busca."
                  : view.type === "folder"
                  ? "Arraste personagens para esta pasta ou use “Mover para pasta” no menu do cartão."
                  : view.type === "group"
                  ? "Coloque personagens neste grupo pela página do grupo."
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false}>
                {visible.map((c, i) => (
                  <motion.div key={c.id} layout>
                    <div
                      draggable
                      onDragStart={(e) => {
                        e.dataTransfer.setData("text/aniq-pc", c.id);
                        e.dataTransfer.effectAllowed = "move";
                      }}
                    >
                    <CharacterCard
                      character={c}
                      index={i}
                      onOpen={() => navigate(`/pc-gallery/${c.id}`, { state: { from: "/pc-gallery" } })}
                      meta={
                        c.folder && view.type !== "folder" ? (
                          <span className="inline-flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                            <Folder className="size-3" /> {c.folder}
                          </span>
                        ) : null
                      }
                      action={
                        <CardMenu
                          c={c}
                          folders={folders}
                          onOpen={() => navigate(`/pc-gallery/${c.id}`, { state: { from: "/pc-gallery" } })}
                          onPrint={() => navigate(`/character-sheet/${c.id}`, { state: { from: "/pc-gallery" } })}
                          onDuplicate={() => duplicate(c)}
                          onMove={(f) => moveTo(c.id, f)}
                          onNewFolder={() => setFolderDialog({ mode: "new", value: "", image: "", moveId: c.id })}
                          onLink={() => copyLink(c)}
                          onExport={() => exportJson(c)}
                          onDelete={() => remove(c)}
                        />
                      }
                    />
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </section>

      </div>

      {/* Novo personagem */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="tw sm:max-w-sm">
          <form onSubmit={create} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Novo personagem</DialogTitle>
              <DialogDescription>
                Como o personagem se chama? Dá para mudar depois na ficha.
                {view.type === "folder" ? ` Ele será criado na pasta “${view.name}”.` : ""}
              </DialogDescription>
            </DialogHeader>
            <Input autoFocus value={newName} maxLength={50} placeholder="Nome do personagem" onChange={(e) => setNewName(e.target.value)} />
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!newName.trim() || creating}>
                Criar e abrir ficha
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Nova pasta / renomear */}
      <Dialog open={!!folderDialog} onOpenChange={(v) => !v && setFolderDialog(null)}>
        <DialogContent className="tw sm:max-w-md">
          <form onSubmit={submitFolder} className="space-y-4">
            <DialogHeader>
              <DialogTitle>{folderDialog?.mode === "edit" ? "Editar pasta" : "Nova pasta"}</DialogTitle>
              <DialogDescription>
                {folderDialog?.moveId ? "O personagem será movido para ela." : "Ex.: Campanha de Ardis, Rascunhos, Aposentados."}
              </DialogDescription>
            </DialogHeader>
            <Input
              autoFocus
              value={folderDialog?.value || ""}
              maxLength={40}
              placeholder="Nome da pasta"
              onChange={(e) => setFolderDialog((d) => ({ ...d, value: e.target.value }))}
            />
            <div>
              <p className="mb-2 text-sm font-medium">Imagem da pasta (opcional)</p>
              <ImagePicker
                preset="folder"
                compact
                value={folderDialog?.image || ""}
                onChange={(image) => setFolderDialog((d) => ({ ...d, image }))}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setFolderDialog(null)}>
                Cancelar
              </Button>
              <Button type="submit" disabled={!cleanFolder(folderDialog?.value)}>
                {folderDialog?.mode === "edit" ? "Salvar" : "Criar pasta"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Confirmações */}
      <AlertDialog open={!!confirm} onOpenChange={(v) => !v && setConfirm(null)}>
        <AlertDialogContent className="tw">
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirm?.text}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              className={confirm?.destructive ? "bg-destructive text-white hover:bg-destructive/90" : undefined}
              onClick={async () => {
                const c = confirm;
                setConfirm(null);
                try {
                  await c?.action();
                } catch (err) {
                  toast.error(err.message);
                }
              }}
            >
              {confirm?.destructive ? "Apagar" : "Confirmar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Layout>
  );
}

function CardMenu({ c, folders, onOpen, onPrint, onDuplicate, onMove, onNewFolder, onLink, onExport, onDelete }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Opções de ${c.name}`} onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuItem onSelect={onOpen}>
          <Pencil /> Abrir ficha
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onPrint}>
          <Printer /> Ficha para imprimir
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy /> Duplicar
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <FolderInput className="size-4 text-muted-foreground" /> Mover para pasta
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent className="max-h-72 overflow-y-auto">
            {folders.length > 0 && <DropdownMenuLabel>Pastas</DropdownMenuLabel>}
            {folders.map((f) => (
              <DropdownMenuItem key={f} disabled={c.folder === f} onSelect={() => onMove(f)}>
                <Folder /> {f}
              </DropdownMenuItem>
            ))}
            {c.folder && (
              <DropdownMenuItem onSelect={() => onMove("")}>
                <Inbox /> Tirar da pasta
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onNewFolder}>
              <FolderPlus /> Nova pasta…
            </DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onLink}>
          <Link2 /> Copiar link
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onExport}>
          <Download /> Exportar JSON
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onDelete}>
          <Trash2 /> Apagar
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
