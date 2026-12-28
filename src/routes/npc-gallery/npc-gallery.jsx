import { closeCharTab } from "../../libs/charTabs";
import { appConfirm } from "@/components/shell/appDialog";
import { removeDocs } from "@/lib/undoRemove";
import { appUrl, goTo } from "@/lib/appUrl";
import {
  useSearchParams,
  useNavigate,
  useLocation,
} from "react-router-dom";

import {
  query,
  orderBy,
  collection,
  where,
  doc,
  addDoc,
  } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";

import { firestore } from "../../firebase";
import { auth } from "../../firebase";

import { toast } from "@/components/shell/toast";
import PageSkeleton from "@/components/shell/PageSkeleton";
import Layout from "../../components/Layout";
import { SignIn } from "../../components/auth";
import NpcCreateDialog from "../../components/npc/NpcCreateDialog";
import SendToCombat from "../../components/npc/SendToCombat";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import NpcCard, { RANK_LABEL } from "../../components/npc/NpcCard";
import NpcInPlay, { useMyEncounters } from "../../components/npc/NpcInPlay";
import PageHeader from "@/components/shell/PageHeader";
import { AnimatePresence, motion } from "motion/react";
import { CardContext, CardMenu } from "@/components/shell/CardMenu";
import { FolderMenu, FolderRail, FolderStrip, FolderTitle, dragTypeOf, useFolders } from "@/components/shell/Folders";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowUp,
  Copy as CopyIcon,
  Download as DownloadIcon,
  Eye,
  FileUp,
  LayoutGrid,
  Pencil,
  Plus,
  Rows3,
  Search as SearchIcon,
  Share2,
  Skull,
  Swords,
  Trash2,
  X,
} from "lucide-react";
import { useCollectionData } from "@local-db/hooks-firestore";
import { useEffect, useMemo, useRef, useState } from "react";
import { fixNpc } from "../../libs/npcShape";
import { CHAMPION_BOOK, championOf } from "../../libs/npcs";
import { norm } from "../../libs/library";
import useDownloadImage from "../../hooks/useDownloadImage";
import { useTranslate } from "../../translation/translate";
import { sheetFileName } from "@/lib/importFile";
import ExportAllNPCs from "../../components/common/ExportAllNPCs";
import { IMPORT_ACCEPT, importFiles, reportImport } from "@/lib/importFile";
import { FileDropOverlay, useFileDrop } from "@/components/shell/FileDrop";
import { SPRING } from "@/lib/motion";

export default function NpcGallery() {
  const { t } = useTranslate();
  const [user, loading] = useAuthState(auth);

  return (
    <Layout>
      {loading && <PageSkeleton kind="gallery" />}

      {!loading && !user && (
        <>
          <p className="tw my-2 text-sm text-muted-foreground">{t("You have to be logged in to access this feature")}</p>
          <SignIn />
        </>
      )}

      {user && <Personal user={user} />}
    </Layout>
  );
}

const NONE = [];

function Personal({ user }) {
  const { t } = useTranslate();
  const navigate = useNavigate();
  const location = useLocation();

  const personalRef = collection(firestore, "npc-personal");
  const personalQuery = query(
    personalRef,
    where("uid", "==", user.uid),
    orderBy("lvl", "asc"),
    orderBy("name", "asc")
  );
  const encounters = useMyEncounters(user.uid);
  const [stored, loading, err] = useCollectionData(personalQuery, {
    idField: "id",
  });
  const personalList = useMemo(() => stored?.map(fixNpc), [stored]);

  const [searchParams] = useSearchParams();

  const [name, setName] = useState(searchParams.get("name") || "");
  const [rank, setRank] = useState(searchParams.get("rank") || "");
  const [species, setSpecies] = useState(searchParams.get("species") || "");
  const [sort, setSort] = useState(searchParams.get("sort") || "name");
  const [direction, setDirection] = useState(
    searchParams.get("direction") || "ascending"
  );
  const [tagSearch] = useState("");
  const [tagSort, setTagSort] = useState(searchParams.get("tagSort") || null);
  const [view, setViewState] = useState(() => {
    try {
      return localStorage.getItem("aniq.npcView") || "cards";
    } catch {
      return "cards";
    }
  });
  const setView = (v) => {
    setViewState(v);
    try {
      localStorage.setItem("aniq.npcView", v);
    } catch {
      /* opcional */
    }
  };
  const F = useFolders({ user, kind: "npc", items: personalList || NONE });
  const [filteredParams, setFilteredParams] = useState(location.search || "");

  const fileInputRef = useRef(null);

  const tagCounts = personalList
    ? personalList.reduce((accumulator, npc) => {
        if (npc.tags) {
          npc.tags.forEach((tag) => {
            if (tag.name) {
              const tagName = tag.name.toUpperCase(); // Convert to UpperCase
              accumulator[tagName] = (accumulator[tagName] || 0) + 1;
            }
          });
        }
        return accumulator;
      }, {})
    : {};

  const sortedTags = Object.keys(tagCounts).sort(
    (a, b) => tagCounts[b] - tagCounts[a]
  );

  // Create wrapper functions for state updates that also update URL
  const updateName = (value) => {
    setName(value);
    updateUrlParams({ name: value });
  };

  const updateRank = (value) => {
    setRank(value);
    updateUrlParams({ rank: value });
  };

  const updateSpecies = (value) => {
    setSpecies(value);
    updateUrlParams({ species: value });
  };

  const updateSort = (value) => {
    setSort(value);
    updateUrlParams({ sort: value });
  };

  const updateDirection = (value) => {
    setDirection(value);
    updateUrlParams({ direction: value });
  };

  const updateTagSort = (value) => {
    setTagSort(value);
    updateUrlParams({ tagSort: value });
  };

  // Function to update URL parameters
  const updateUrlParams = (updatedParams) => {
    if (loading) return; // Don't update URL while loading

    const currentParams = {
      name,
      rank,
      species,
      tagSort,
      sort,
      direction,
      ...updatedParams,
    };

    // Build the query string
    const queryString = new URLSearchParams(
      Object.entries(currentParams).reduce((acc, [key, value]) => {
        if (value) acc[key] = value; // Only include non-empty values
        return acc;
      }, {})
    ).toString();

    // Set it for later use
    setFilteredParams(queryString);

    // Update the URL with the new query string
    navigate(`${location.pathname}?${queryString}`, {
      replace: true,
      state: {
        from: "/npc-gallery",
        search: location.search,
      },
    });
  };

  const clearSearchFilters = () => {
    // Reset all filter states
    setName("");
    setRank("");
    setSpecies("");
    setTagSort(null);
    setSort("name"); // Reset to default sort
    setDirection("ascending"); // Reset to default direction

    // Clear the URL parameters
    setFilteredParams("");

    // Update the URL to remove all query parameters
    navigate(location.pathname, { replace: true });
  };

  const [creating, setCreating] = useState(false);
  const [peek, setPeek] = useState(null); // ficha aberta por cima da lista
  const [sending, setSending] = useState(null); // indo para um combate

  // Cria a partir do assistente e abre o editor do NPC novo.
  const createNpc = async (npcData) => {
    const ref = collection(firestore, "npc-personal");
    const res = await addDoc(ref, { ...npcData, uid: user.uid, ...(F.current && { folder: F.current }) });
    if (res?.id) goTo(`/npc-gallery/${res.id}`);
  };

  // Vários arquivos de uma vez (.json, .aniq ou o .zip de "Exportar todos"), escolhidos ou soltos na tela.
  const [importing, setImporting] = useState(false);
  const importMany = async (files) => {
    if (importing) return;
    setImporting(true);
    try {
      reportImport(await importFiles(files, { only: "npc", folder: F.current || undefined }), { only: "npc" });
    } finally {
      setImporting(false);
    }
  };
  const dragging = useFileDrop(importMany);

  const copyNpc = function (npc) {
    return async function () {
      const data = Object.assign({}, npc);
      data.uid = user.uid;
      delete data.id;
      delete data.publishedAt;
      data.published = false;

      const ref = collection(firestore, "npc-personal");
      if (await appConfirm({ title: `Duplicar ${npc.name || "este NPC"}?`, ok: "Duplicar" })) {
        addDoc(ref, data)
          .then(function (docRef) {
            goTo(`/npc-gallery/${docRef.id}`);
          })
          .catch(function (error) {
            console.error("Error adding document: ", error);
          });
      }
    };
  };

  const deleteNpc = function (npc) {
    return async function () {
      if (await appConfirm({ title: `Excluir ${npc.name || "este NPC"}?`, ok: "Excluir", danger: true })) {
        closeCharTab(`npc:${npc.id}`);
        removeDocs(doc(firestore, "npc-personal", npc.id), npc.name || "NPC");
      }
    };
  };

  const shareNpc = async (id) => {
    const fullUrl = appUrl(`/npc-gallery/${id}`);
    await navigator.clipboard.writeText(fullUrl).then(
      () => toast.success(t("Copied to Clipboard!")),
      () => toast.error("Não foi possível copiar")
    );
  };

  if (err?.code === "resource-exhausted") {
    return (
      <div className="tw mb-5 rounded-2xl border bg-card p-6 text-sm">Não foi possível carregar os dados agora. Tente de novo em instantes.</div>
    );
  }

  const filteredList = personalList
    ? personalList
        .filter((item) => {
          // Filter based on name, species, and rank
          if (
            name !== "" &&
            !norm(item.name).includes(norm(name.trim()))
          )
            return false;

          if (
            tagSearch !== "" &&
            !item.tags?.some(
              (tag) =>
                tag.name &&
                tag.name.toLowerCase().includes(tagSearch.toLowerCase())
            )
          )
            return false;

          if (!F.filter(item)) return false;

          if (species && item.species !== species) return false;

          if (rank && item.rank !== rank) return false;

          return true;
        })
        // eslint-disable-next-line array-callback-return
        .sort((item1, item2) => {
          // Sort based on selected sort and direction
          if (direction === "ascending") {
            if (sort === "name") {
              return item1.name.localeCompare(item2.name, "pt-BR");
            } else if (sort === "level") {
              return item1.lvl - item2.lvl;
            } else if (sort === "publishedAt") {
              return (
                (item1.publishedAt ? item1.publishedAt : 0) -
                (item2.publishedAt ? item2.publishedAt : 0)
              );
            }
          } else {
            if (sort === "name") {
              return item2.name.localeCompare(item1.name, "pt-BR");
            } else if (sort === "level") {
              return item2.lvl - item1.lvl;
            } else if (sort === "publishedAt") {
              return (
                (item2.publishedAt ? item2.publishedAt : 0) -
                (item1.publishedAt ? item1.publishedAt : 0)
              );
            }
          }
        })
        .filter((item) => {
          // Filter based on selected tag sort
          if (
            tagSort !== "" &&
            tagSort !== null &&
            !item.tags?.some(
              (tag) => tag.name.toUpperCase() === tagSort.toUpperCase()
            )
          ) {
            return false;
          }
          return true;
        })
    : [];

  const editUrl = (id) =>
    `/npc-gallery/${id}${filteredParams ? (filteredParams.startsWith("?") ? filteredParams : `?${filteredParams}`) : ""}`;

  const exportJson = (npc) => {
    const data = { ...npc };
    delete data.id;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = sheetFileName((npc.name || "npc").replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "npc");
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const hasFilters = !!(name || rank || species || tagSort || sort !== "name" || direction !== "ascending");
  const total = personalList?.length || 0;
  const menuOf = (npc) => (K) => (
    <>
      <K.Item onSelect={() => setPeek(npc)}><Eye /> Ver a ficha</K.Item>
      <K.Item onSelect={() => navigate(editUrl(npc.id))}><Pencil /> Editar</K.Item>
      <K.Item onSelect={() => setSending(npc)}><Swords /> Levar para o combate</K.Item>
      <K.Item onSelect={() => copyNpc(npc)()}><CopyIcon /> Duplicar</K.Item>
      <FolderMenu K={K} F={F} item={npc} />
      <K.Sep />
      <K.Item onSelect={() => shareNpc(npc.id)}><Share2 /> Copiar link</K.Item>
      <K.Item onSelect={() => exportJson(npc)}><DownloadIcon /> Exportar JSON</K.Item>
      <K.Sep />
      <K.Item variant="destructive" onSelect={() => deleteNpc(npc)()}><Trash2 /> Excluir</K.Item>
    </>
  );

  return (
    <div>
      <FileDropOverlay show={dragging} title="Solte para importar NPCs" hint="Um ou vários arquivos .json, .aniq ou o .zip de Exportar todos." />
      <PageHeader
        title="NPC's"
        description={
          loading
            ? "Carregando…"
            : total
            ? `${filteredList.length === total ? total : `${filteredList.length} de ${total}`} NPC${total === 1 ? "" : "s"}`
            : "Inimigos, aliados e criaturas da sua mesa."
        }
        actions={
          <>
            <Button variant="outline" onClick={() => fileInputRef.current.click()}>
              <FileUp /> {importing ? "Importando…" : "Importar"}
            </Button>
            <ExportAllNPCs npcs={filteredList?.length > 0 ? filteredList : []} />
            <Button onClick={() => setCreating(true)}>
              <Plus /> Criar NPC
            </Button>
          </>
        }
      />
      <input
        ref={fileInputRef}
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
      <NpcCreateDialog open={creating} onOpenChange={setCreating} onCreate={createNpc} />
      <SendToCombat npc={sending} encounters={encounters} uid={user.uid} onClose={() => setSending(null)} />
      <Dialog open={!!peek} onOpenChange={(v) => !v && setPeek(null)}>
        <DialogContent className="tw flex max-h-[92vh] flex-col gap-3 sm:max-w-xl" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle>{peek?.name || "NPC"}</DialogTitle>
            <DialogDescription className="sr-only">Ficha do NPC, só para ver</DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto">{peek && <NpcInPlay npc={peek} encounters={encounters} />}</div>
          <DialogFooter className="flex-row justify-end gap-2">
            <Button variant="outline" onClick={() => (setSending(peek), setPeek(null))}><Swords /> Levar para o combate</Button>
            <Button onClick={() => navigate(editUrl(peek.id))}><Pencil /> Editar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {F.dialogs}
      <div className="tw grid grid-cols-1 gap-4 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6">
      <FolderStrip F={F} className="lg:hidden" />
      <aside className="hidden lg:block">
        <div className="sticky top-20">
          <FolderRail F={F} empty="Crie pastas para separar campanhas, vilões ou criaturas de cada região." tip="Dica: arraste um NPC para uma pasta, ou use o botão direito nele." />
        </div>
      </aside>
      <section className="min-w-0">
      {F.view.type !== "all" && <div className="mb-3 flex"><FolderTitle F={F} title="Sem pasta" count={filteredList.length} /></div>}

      {/* Filtros */}
      <div className="tw mb-4 flex flex-wrap items-center gap-2 rounded-2xl border bg-card p-2">
        <div className="relative min-w-[200px] flex-1">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={name} onChange={(e) => updateName(e.target.value)} placeholder="Buscar NPC pelo nome" className="pl-8" />
        </div>
        <FilterSelect value={species} onChange={updateSpecies} label="Espécie">
          <option value="">Todas as espécies</option>
          {["Beast", "Construct", "Demon", "Elemental", "Monster", "Plant", "Undead", "Humanoid", "Variant Humanoid"].map((s) => (
            <option key={s} value={s}>
              {t(s)}
            </option>
          ))}
        </FilterSelect>
        <FilterSelect value={rank} onChange={updateRank} label="Patente">
          <option value="">Todas as patentes</option>
          {Object.entries(RANK_LABEL).filter(([id]) => championOf(id) <= CHAMPION_BOOK || id === rank || (personalList || []).some((n) => n.rank === id)).map(([id, label]) => (
            <option key={id} value={id}>
              {t(label)}
            </option>
          ))}
        </FilterSelect>
        {sortedTags.length > 0 && (
          <FilterSelect value={tagSort || ""} onChange={(v) => updateTagSort(v || null)} label="Tag">
            <option value="">Todas as tags</option>
            {sortedTags.map((tg) => (
              <option key={tg} value={tg}>
                {tg} ({tagCounts[tg]})
              </option>
            ))}
          </FilterSelect>
        )}
        <div className="flex items-center rounded-lg border">
          {[
            ["name", "Nome"],
            ["level", "Nível"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => (sort === id ? updateDirection(direction === "ascending" ? "descending" : "ascending") : updateSort(id))}
              className={cn(
                "flex h-9 items-center gap-1 px-2.5 text-sm first:rounded-l-lg last:rounded-r-lg",
                sort === id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
              title={sort === id ? "Inverter ordem" : `Ordenar por ${label.toLowerCase()}`}
            >
              {label}
              {sort === id && (direction === "ascending" ? <ArrowUp className="size-3.5" /> : <ArrowDown className="size-3.5" />)}
            </button>
          ))}
        </div>
        <div className="flex items-center rounded-lg border" role="group" aria-label="Visualização">
          <button
            type="button"
            onClick={() => setView("cards")}
            className={cn("grid size-9 place-items-center rounded-l-lg", view === "cards" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
            title="Cartões"
            aria-pressed={view === "cards"}
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => setView("sheets")}
            className={cn("grid size-9 place-items-center rounded-r-lg", view === "sheets" ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground")}
            title="Fichas completas"
            aria-pressed={view === "sheets"}
          >
            <Rows3 className="size-4" />
          </button>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearSearchFilters}>
            <X /> Limpar
          </Button>
        )}
      </div>

      {loading && !personalList ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : !total ? (
        <div className="tw flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <Skull className="size-10 text-muted-foreground/50" />
          <div>
            <p className="font-semibold">Nenhum NPC ainda</p>
            <p className="text-sm text-muted-foreground">Crie o primeiro com o assistente ou importe um JSON.</p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Plus /> Criar NPC
          </Button>
        </div>
      ) : !filteredList.length ? (
        <div className="tw rounded-2xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground">
          {hasFilters ? "Nenhum NPC com esses filtros. " : F.view.type === "folder" ? "Pasta vazia. Arraste NPCs para ela ou use “Mover para pasta” no menu do cartão." : "Todos os NPCs estão em pastas."}
          {hasFilters && (
            <button type="button" className="font-medium text-primary underline-offset-2 hover:underline" onClick={clearSearchFilters}>
              Limpar filtros
            </button>
          )}
        </div>
      ) : view === "cards" ? (
        <div className="tw grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <AnimatePresence initial={false} mode="popLayout">
            {filteredList.map((npc, i) => (
              <motion.div key={npc.id} layout={filteredList.length <= 80} layoutDependency={i} exit={{ opacity: 0, scale: 0.97 }} transition={{ ...SPRING }}>
                <CardContext items={menuOf(npc)} drag={{ type: dragTypeOf("npc"), id: npc.id }}>
                  <NpcCard
                    npc={npc}
                    index={i}
                    folder={F.view.type !== "folder" ? npc.folder : ""}
                    onOpen={() => navigate(editUrl(npc.id))}
                    onPeek={() => setPeek(npc)}
                    menu={<CardMenu label={`Opções de ${npc.name}`} items={menuOf(npc)} />}
                  />
                </CardContext>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
          {filteredList.map((npc) => (
            <Npc
              key={npc.id}
              npc={npc}
              encounters={encounters}
              copyNpc={copyNpc}
              deleteNpc={deleteNpc}
              shareNpc={shareNpc}
              collapseGet={false}
              editUrl={editUrl(npc.id)}
            />
          ))}
        </div>
      )}
      </section>
      </div>
    </div>
  );
}

function FilterSelect({ value, onChange, label, children }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-9 rounded-lg border bg-background px-2.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring",
        value ? "text-foreground" : "text-muted-foreground"
      )}
    >
      {children}
    </select>
  );
}

function Npc({ npc, encounters, copyNpc, deleteNpc, shareNpc, collapseGet, editUrl }) {
  const ref = useRef();
  const navigate = useNavigate();
  const [downloadImage] = useDownloadImage(npc.name, ref);
  const [collapse, setCollapse] = useState(false);

  useEffect(() => {
    setCollapse(collapseGet);
  }, [collapseGet]);

  function expandAndDownloadImage() {
    setCollapse(true);
    setTimeout(downloadImage, 100);
  }

  return (
    <div className="@container space-y-1.5">
      <NpcInPlay npc={npc} encounters={encounters} ref={ref} compact={!collapse} onToggle={() => setCollapse(!collapse)} />
      <div className="tw flex flex-nowrap items-center gap-0.5">
        <Button variant="outline" size="xs" className="h-7" onClick={() => navigate(editUrl)}>
          <Pencil /> Editar
        </Button>
        <Button variant="ghost" size="xs" className="h-7" onClick={copyNpc(npc)}>
          <CopyIcon /> Duplicar
        </Button>
        <Button variant="ghost" size="xs" className="h-7" onClick={() => shareNpc(npc.id)}>
          <Share2 /> Link
        </Button>
        <Button variant="ghost" size="xs" className="h-7" onClick={expandAndDownloadImage}>
          <DownloadIcon /> Imagem
        </Button>
        <Button variant="ghost" size="xs" className="ml-auto h-7 shrink-0 text-destructive hover:text-destructive" title="Excluir" aria-label={`Excluir ${npc.name || "NPC"}`} onClick={deleteNpc(npc)}>
          <Trash2 /> <span className="hidden @[26rem]:inline">Excluir</span>
        </Button>
      </div>
    </div>
  );
}
