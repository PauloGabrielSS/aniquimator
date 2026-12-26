import React, { useEffect, useMemo, useRef, useState } from "react";
import { removeDocs } from "@/lib/undoRemove";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowDownAZ,
  Copy,
  Download,
  Folder,
  FolderOpen,
  Link2,
  Pencil,
  Plus,
  Printer,
  Search,
  Trash2,
  Upload,
  UserRound,
  UsersRound,
  Hourglass,
} from "lucide-react";
import Layout from "../../components/Layout";
import PageHeader, { EmptyState } from "@/components/shell/PageHeader";
import CharacterCard from "@/components/shell/CharacterCard";
import { CardContext, CardMenu } from "@/components/shell/CardMenu";
import { FolderMenu, FolderRail, FolderStrip, FolderTitle, SideItem, dragTypeOf, useFolders } from "@/components/shell/Folders";
import { toast } from "@/components/shell/toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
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
import { appUrl } from "@/lib/appUrl";
import { firestore, auth } from "../../firebase";
import { addDoc, collection, deleteDoc, doc, query, where } from "@local-db/firestore";
import { isSessionCopy, sessionCopyOf, sessionExpired, SESSION_HOURS } from "../../libs/sessionCopy";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";
import { IMPORT_ACCEPT, importFiles, reportImport, sheetFileName } from "@/lib/importFile";
import { FileDropOverlay, useFileDrop } from "@/components/shell/FileDrop";
import { Switch } from "@/components/ui/switch";
import { newPlayer } from "../../libs/newPlayer";
import { guideWanted, rememberGuide } from "../../libs/creationGuide";
import { closeCharTab } from "../../libs/charTabs";
import { getPalette } from "../../theme/palettes";
import { SPRING } from "@/lib/motion";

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

export default function PlayerGallery() {
  const navigate = useNavigate();
  const [user, loadingUser] = useAuthState(auth);

  const personalQuery = useMemo(
    () => (user ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null),
    [user]
  );
  const [list, loading] = useCollectionData(personalQuery, { idField: "id" });
  const characters = (list || []).filter((c) => !sessionExpired(c));
  // Cópias de sessão vencidas: apaga as suas (as de outros só ficam escondidas).
  useEffect(() => {
    if (!user || !list) return;
    list.filter((c) => sessionExpired(c) && c.uid === user.uid).forEach((c) => deleteDoc(doc(firestore, "player-personal", c.id)).catch(() => {}));
  }, [user, list]);
  const { groups } = useGroups();

  const F = useFolders({ user, kind: "pc", items: characters });
  const { view, setView } = F;

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(() => localStorage.getItem("aniquimator.pcSort") || "name-asc");

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);
  const [guide, setGuide] = useState(guideWanted);
  const [confirm, setConfirm] = useState(null);
  const fileRef = useRef(null);

  // Pastas vazias criadas antes neste aparelho (guardadas no navegador) viram registros.
  useEffect(() => {
    if (!user || !F.docs) return;
    const old = readEmptyFolders();
    if (!old.length) return;
    saveEmptyFolders([]);
    old.filter((n) => !F.docs.some((f) => f.name === n)).forEach((name) => F.create(name));
  }, [user, F.docs]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ---------- Personagens ---------- */
  const create = async (e) => {
    e.preventDefault();
    if (!newName.trim() || creating || !user) return;
    setCreating(true);
    try {
      const ref = await addDoc(collection(firestore, "player-personal"), newPlayer({ uid: user.uid, name: newName, folder: F.current, guide }));
      rememberGuide(guide);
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

  const sessionCopy = async (c) => {
    const ref = await addDoc(collection(firestore, "player-personal"), sessionCopyOf(c, user.uid));
    toast.success(`Cópia de sessão criada: some sozinha em ${SESSION_HOURS} h`);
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
    a.download = sheetFileName(c.name || "personagem");
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Vários arquivos de uma vez (.json, .aniq ou o .zip de exportar), escolhidos ou soltos na tela.
  const [importing, setImporting] = useState(false);
  const importMany = async (files) => {
    if (importing) return;
    setImporting(true);
    try {
      reportImport(await importFiles(files, { only: "pc", folder: F.current || undefined }), { only: "pc" });
    } finally {
      setImporting(false);
    }
  };
  const dragging = useFileDrop(importMany);

  /* ---------- Filtro ---------- */
  const visible = useMemo(() => {
    let out = characters;
    out = out.filter(F.filter);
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

  const openGroup = view.type === "group" ? groups.find((g) => g.id === view.id) : null;
  const viewTitle = view.type === "none" ? "Sem pasta" : view.type === "group" ? openGroup?.name || "Mesa" : "Todos os personagens";

  const isLoading = loadingUser || (loading && !list);

  const menuOf = (c) => (K) => (
    <>
      <K.Item onSelect={() => open(c)}><Pencil /> Abrir ficha</K.Item>
      <K.Item onSelect={() => navigate(`/character-sheet/${c.id}`, { state: { from: "/pc-gallery" } })}><Printer /> Ficha para imprimir</K.Item>
      <K.Item onSelect={() => duplicate(c)}><Copy /> Duplicar</K.Item>
      {!isSessionCopy(c) && <K.Item onSelect={() => sessionCopy(c)}><Hourglass /> Cópia de sessão ({SESSION_HOURS} h)</K.Item>}
      <FolderMenu K={K} F={F} item={c} />
      <K.Sep />
      <K.Item onSelect={() => copyLink(c)}><Link2 /> Copiar link</K.Item>
      <K.Item onSelect={() => exportJson(c)}><Download /> Exportar JSON</K.Item>
      <K.Sep />
      <K.Item variant="destructive" onSelect={() => remove(c)}><Trash2 /> Apagar</K.Item>
    </>
  );
  const open = (c) => navigate(`/pc-gallery/${c.id}`, { state: { from: "/pc-gallery" } });

  return (
    <Layout>
      <FileDropOverlay show={dragging} title="Solte para importar fichas" hint="Um ou vários arquivos .json, .aniq ou o .zip de exportar." />
      <PageHeader
        title="Personagens"
        description={`${characters.length} ${characters.length === 1 ? "personagem" : "personagens"}. Organize em pastas e coloque nas suas mesas.`}
        actions={
          <>
            <Button variant="outline" onClick={() => fileRef.current?.click()}>
              <Upload /> {importing ? "Importando…" : "Importar"}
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
        accept={IMPORT_ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          e.target.value = "";
          if (files.length) importMany(files);
        }}
      />

      <div className="tw grid grid-cols-1 gap-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <FolderStrip
          F={F}
          className="lg:hidden"
          extra={(GROUPS_AVAILABLE ? groups : []).map((g) => ({ key: "g" + g.id, label: `👥 ${g.name}`, on: view.type === "group" && view.id === g.id, go: () => setView({ type: "group", id: g.id }) }))}
        />
        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <FolderRail F={F} empty="Crie pastas para separar campanhas, personagens antigos ou rascunhos." tip="Dica: arraste um personagem para uma pasta, ou use o botão direito nele.">
              {GROUPS_AVAILABLE && groups.length > 0 && (
                <div>
                  <div className="mb-1 px-2.5 text-[0.6875rem] font-semibold tracking-wide text-muted-foreground">MESAS</div>
                  <div className="space-y-0.5">
                    {groups.map((g) => (
                      <SideItem
                        key={g.id}
                        active={view.type === "group" && view.id === g.id}
                        icon={UsersRound}
                        swatch={g.theme ? getPalette(g.theme).base : null}
                        image={g.avatar || g.image || undefined}
                        imageWide={!g.avatar}
                        label={g.name}
                        count={characters.filter((c) => (c.groups || []).includes(g.id)).length}
                        onClick={() => setView({ type: "group", id: g.id })}
                      />
                    ))}
                  </div>
                </div>
              )}
            </FolderRail>
          </div>
        </aside>

        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <FolderTitle
              F={F}
              title={viewTitle}
              count={visible.length}
              icon={
                !openGroup ? null : openGroup.avatar ? (
                  <img src={openGroup.avatar} alt="" className="size-9 shrink-0 rounded-lg border object-cover" />
                ) : openGroup.image ? (
                  <span aria-hidden className="block shrink-0 rounded-lg border bg-muted bg-contain bg-center bg-no-repeat" style={{ width: 54, height: 36, minWidth: 54, backgroundImage: `url("${openGroup.image}")` }} />
                ) : (
                  <UsersRound className="size-5 text-muted-foreground" />
                )
              }
            />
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
                  ? "Coloque personagens nesta mesa pela página da mesa."
                  : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((c, i) => (
                  <motion.div key={c.id} layout layoutDependency={i} exit={{ opacity: 0, scale: 0.97 }} transition={{ ...SPRING }}>
                    <CardContext items={menuOf(c)} drag={{ type: dragTypeOf("pc"), id: c.id }}>
                      <CharacterCard
                        character={c}
                        index={i}
                        onOpen={() => open(c)}
                        meta={
                          c.folder && view.type !== "folder" ? (
                            <span className="inline-flex items-center gap-1 truncate text-[0.6875rem] text-muted-foreground">
                              <Folder className="size-3" /> {c.folder}
                            </span>
                          ) : null
                        }
                        action={<CardMenu label={`Opções de ${c.name}`} items={menuOf(c)} />}
                      />
                    </CardContext>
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
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-sm">
              <span><b className="font-medium">Guia de criação</b><span className="block text-xs text-muted-foreground">Passo a passo com dicas no alto da ficha. Dá para fechar quando quiser.</span></span>
              <Switch checked={guide} onCheckedChange={setGuide} aria-label="Guia de criação" />
            </label>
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

      {F.dialogs}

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

