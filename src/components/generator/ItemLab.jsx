import React, { useMemo, useRef, useState } from "react";
import { removeDocs } from "@/lib/undoRemove";
import { addDoc, collection, doc, query, updateDoc, where } from "@local-db/firestore";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { Copy, Download, FileJson, ImageDown, MoreHorizontal, PackagePlus, Pencil, Plus, Sparkles, Trash2, Upload, Wand2 } from "lucide-react";
import { auth, firestore } from "../../firebase";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { toast } from "@/components/shell/toast";
import useDownloadImage from "../../hooks/useDownloadImage";
import useUploadJSON from "../../hooks/useUploadJSON";
import { useTranslate } from "../../translation/translate";
import { normalizeCustom } from "../../libs/playerEquipment";
import { SectionCard } from "../player/informations/EditPlayerBasics";
import { Pills, SearchBox, norm } from "../player/informations/QuirkPicker";
import { ItemStats, KINDS } from "../player/equipment/EquipmentInventory";
import GearEditor from "../player/equipment/GearEditor";
import CustomWeaponEditor from "../player/equipment/customWeapons/CustomWeaponEditor";
import SpellArcanist from "../player/spells/SpellArcanist";
import SpellArcanistModal from "../player/spells/SpellArcanistModal";
import { Markdown } from "../shell/MarkdownField";
import PlaytestSwitch, { usePlaytestTools } from "../shell/PlaytestSwitch";

const GEAR = ["weapon", "custom", "armor", "shield", "accessory"];
const NEW_ARCANUM = { name: "Novo Arcano", domain: "", description: "", domainDesc: "", merge: "", mergeDesc: "", dismiss: "", dismissDesc: "", showInPlayerSheet: true };
const ARCANIST = { arcanist: "Arcanist", "arcanist-rework": "Arcanist-Rework" };
const run = (p, ok) => p.then(() => ok && toast.success(ok), (e) => toast.error(e?.message || "Não foi possível salvar"));

/** Criações guardadas na conta (só o dono vê): kind "creation", what = tipo do item ou "arcanum". */
export function useCreations() {
  const [user] = useAuthState(auth);
  const q = useMemo(() => (user ? query(collection(firestore, "gm-tools"), where("uid", "==", user.uid)) : null), [user?.uid]); // eslint-disable-line react-hooks/exhaustive-deps
  const [docs, loading] = useCollectionData(q, { idField: "id" });
  return {
    user,
    loading,
    list: (docs || []).filter((d) => d.kind === "creation" && d.item).sort((a, b) => b.createdAt - a.createdAt),
    add: (what, item) => run(addDoc(collection(firestore, "gm-tools"), { uid: user.uid, createdAt: Date.now(), kind: "creation", what, item }), "Guardado nas suas criações"),
    update: (id, item) => run(updateDoc(doc(firestore, "gm-tools", id), { item }), "Alterações salvas"),
    remove: (id, label) => run(removeDocs(doc(firestore, "gm-tools", id), label || "criação")),
  };
}

const nameOf = (what, item, t) => t((what === "custom" ? normalizeCustom(item).name : item.name) || "") || KINDS[what]?.label || "Arcano";
const costOf = (what, item) => (what === "custom" ? normalizeCustom(item).cost ?? item.cost : item.cost);

function asText(what, item, t) {
  if (what === "arcanum") {
    const line = (title, text) => (text ? `${title}: ${text}` : "");
    return [item.name, line("Domínios", item.domain), line(item.merge || "Fundir", item.mergeDesc), line(item.pulse || "Pulso", item.pulseDesc), line(item.dismiss || "Dispensar", item.dismissDesc)].filter(Boolean).join("\n").replace(/\*\*/g, "");
  }
  const cost = costOf(what, item);
  return [`${nameOf(what, item, t)} (${KINDS[what].label.toLowerCase()}${cost ? `, ${cost} z` : ""})`, String(item.quality || "").replace(/\*\*/g, "")].filter(Boolean).join("\n");
}

function saveFile(name, data) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `${norm(name).replace(/[^a-z0-9]+/g, "-") || "item"}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Escolhe um personagem seu e põe a criação na ficha dele. */
function SendDialog({ target, onClose, user }) {
  const { t } = useTranslate();
  const q = useMemo(() => (user && target ? query(collection(firestore, "player-personal"), where("uid", "==", user.uid)) : null), [user?.uid, !!target]); // eslint-disable-line react-hooks/exhaustive-deps
  const [pcs, loading] = useCollectionData(q, { idField: "id" });
  const arcana = target?.what === "arcanum";
  const cls = arcana ? ARCANIST[target.item.spellType] || "Arcanist" : null;
  const list = (pcs || []).filter((p) => !arcana || (p.classes || []).some((c) => c.name === cls)).sort((a, b) => String(a.name).localeCompare(String(b.name), "pt-BR"));
  const send = (p) => {
    const patch = arcana
      ? { classes: p.classes.map((c) => (c.name === cls ? { ...c, spells: [...(c.spells || []), { ...target.item, spellType: target.item.spellType || "arcanist", showInPlayerSheet: true }] } : c)) }
      : { [KINDS[target.what].list]: [...(p[KINDS[target.what].list] || []), { ...target.item, isEquipped: false }] };
    run(updateDoc(doc(firestore, "player-personal", p.id), patch), `${nameOf(target.what, target.item, t)} foi para a ficha de ${p.name || "Sem nome"}`);
    onClose();
  };
  return (
    <Dialog open={!!target} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="tw max-h-[85vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pôr numa ficha</DialogTitle>
          <DialogDescription>{arcana ? `Só aparecem personagens com a classe ${t(cls)}.` : "O item entra guardado no inventário, sem gastar zênites."}</DialogDescription>
        </DialogHeader>
        {loading && <p className="text-sm text-muted-foreground">Carregando…</p>}
        {!loading && !list.length && <p className="text-sm text-muted-foreground">Nenhum personagem seu pode receber isto.</p>}
        <ul className="m-0 space-y-1.5">
          {list.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => send(p)} className="flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors hover:border-primary hover:bg-primary/5">
                <span className="min-w-0 break-words font-semibold">{p.name || "Sem nome"}</span>
                <span className="shrink-0 text-xs text-muted-foreground">Nível {p.lvl}</span>
              </button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

function CreationCard({ entry, onEdit, onRemove, onSend }) {
  const { t } = useTranslate();
  const ref = useRef(null);
  const { what, item } = entry;
  const name = nameOf(what, item, t);
  const [image] = useDownloadImage(name, ref);
  const arcana = what === "arcanum";
  const K = KINDS[what];
  const cost = arcana ? 0 : costOf(what, item);
  const copy = () => navigator.clipboard?.writeText(asText(what, item, t)).then(() => toast.success("Copiado"), () => toast.error("Não foi possível copiar"));
  return (
    <li className="flex min-w-0 flex-col rounded-2xl border bg-card">
      <div ref={ref} className="flex-1 p-3">
        {arcana ? (
          <SpellArcanist arcana={item} rework={item.spellType === "arcanist-rework"} className="mb-0 border-0 bg-transparent" />
        ) : (
          <>
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><K.icon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <h4 className="m-0 break-words font-bold leading-tight">{name}</h4>
                <p className="m-0 text-xs text-muted-foreground">{K.label}{item.martial ? " · marcial" : ""}</p>
              </div>
              {cost ? <b className="shrink-0 text-sm tabular-nums">{cost} z</b> : null}
            </div>
            <div className="mt-2 flex flex-wrap gap-1"><ItemStats kind={what} item={item} t={t} /></div>
            {String(item.quality || "").trim() && (
              <div className="mt-2 flex gap-1.5 rounded-lg bg-muted/40 px-2 py-1.5">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-primary" />
                <Markdown className="min-w-0 text-sm">{item.quality}</Markdown>
              </div>
            )}
          </>
        )}
      </div>
      <div className="flex items-center gap-1 border-t px-2 py-1.5">
        <Button size="sm" onClick={onSend}><PackagePlus /> Pôr numa ficha</Button>
        <Button size="sm" variant="ghost" className="ml-auto" onClick={onEdit}><Pencil /> Editar</Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="icon-sm" variant="ghost" aria-label={`Mais opções de ${name}`}><MoreHorizontal /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="tw">
            <DropdownMenuItem onSelect={copy}><Copy /> Copiar texto</DropdownMenuItem>
            <DropdownMenuItem onSelect={image}><ImageDown /> Baixar imagem</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => saveFile(name, { ...item, dataType: arcana ? "arcana" : what === "custom" ? "weapon" : what })}><FileJson /> Baixar JSON</DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={onRemove}><Trash2 /> Excluir</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );
}

/** Descobre o tipo de um JSON exportado (pelo gerador novo, pelo antigo ou pela ficha). */
export function kindFromJson(d) {
  if (!d || typeof d !== "object" || Array.isArray(d)) return null;
  if (d.customizations) return "custom";
  if (GEAR.includes(d.dataType)) return d.dataType;
  if (d.dataType === "arcana" || d.mergeDesc !== undefined) return "arcanum";
  return null;
}

/**
 * Oficina: cria itens ou Arcanos com os mesmos editores da ficha e guarda na conta.
 * mode "gear" = equipamentos; "arcana" = Arcanos. `seed` abre o editor já com uma qualidade.
 */
export default function ItemLab({ mode = "gear", creations, seed, onSeedUsed }) {
  const { t } = useTranslate();
  const arcana = mode === "arcana";
  const [edit, setEdit] = useState(() => (seed ? { what: seed.what, preset: { quality: seed.quality } } : null));
  const [send, setSend] = useState(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const file = useRef(null);
  const all = creations.list.filter((c) => (c.what === "arcanum") === arcana);
  const shown = all.filter((c) => (filter === "all" || c.what === filter) && (!q.trim() || norm(`${nameOf(c.what, c.item, t)} ${c.item.quality || ""} ${c.item.domain || ""}`).includes(norm(q.trim()))));
  const { handleFileUpload } = useUploadJSON((data) => {
    const what = kindFromJson(data);
    if (!what || (what === "arcanum") !== arcana) return toast.error(arcana ? "Este arquivo não é de um Arcano." : "Este arquivo não é de um equipamento.");
    const { dataType: _d, ...item } = data;
    creations.add(what, item);
  });
  const close = () => {
    setEdit(null);
    onSeedUsed?.();
  };
  const save = (item) => {
    if (edit.entry) creations.update(edit.entry.id, item);
    else creations.add(edit.what, item);
    close();
  };
  const del = (c) => creations.remove(c.id, nameOf(c.what, c.item, t));
  // Um editor por tipo de item: trocar o tipo com a janela montada misturaria o estado de um com o do outro.
  const [playtest, setPlaytest] = usePlaytestTools();
  const arcanum = useMemo(() => edit?.entry?.item || (edit?.rework ? { ...NEW_ARCANUM, spellType: "arcanist-rework", pulse: "", pulseDesc: "" } : { ...NEW_ARCANUM, spellType: "arcanist" }), [edit]);

  return (
    <div className="space-y-4">
      <SectionCard
        icon={arcana ? Wand2 : Plus}
        title={arcana ? "Criar Arcano" : "Criar item"}
        subtitle={arcana ? "Comece do zero ou de um Arcano dos livros" : "O preço, a precisão e o dano são calculados para você"}
        action={
          <>
            <Button size="sm" variant="ghost" onClick={() => file.current?.click()}><Upload /> Importar</Button>
            <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => { handleFileUpload(e); e.target.value = ""; }} />
          </>
        }
      >
        {arcana ? (
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setEdit({ what: "arcanum" })}><Plus /> Novo Arcano</Button>
            {playtest && <Button variant="outline" onClick={() => setEdit({ what: "arcanum", rework: true })}><Plus /> Novo Arcano com Pulso</Button>}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {GEAR.map((k) => {
              const K = KINDS[k];
              return (
                <button key={k} type="button" onClick={() => setEdit({ what: k })} className="flex flex-col items-center gap-2 rounded-xl border bg-background/50 px-2 py-3.5 text-center text-sm font-semibold outline-none transition-colors hover:border-primary hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring">
                  <span className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary"><K.icon className="size-5" /></span>
                  {K.label}
                </button>
              );
            })}
          </div>
        )}
        <PlaytestSwitch className="mt-3" on={playtest} onChange={setPlaytest} />
      </SectionCard>

      <SectionCard icon={Download} title="Suas criações" subtitle={creations.loading ? "Carregando…" : all.length ? `${all.length} guardada${all.length === 1 ? "" : "s"} · só você vê` : "O que você criar fica guardado aqui"}>
        {all.length > 3 && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {!arcana && <Pills label="Tipo" value={filter} onChange={setFilter} options={[["all", "Tudo"], ...GEAR.filter((k) => all.some((c) => c.what === k)).map((k) => [k, KINDS[k].plural])]} />}
            <SearchBox value={q} onChange={setQ} placeholder="Buscar nas criações" />
          </div>
        )}
        {!creations.loading && !shown.length ? (
          <p className="m-0 rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">
            {all.length ? "Nada encontrado com esse filtro." : "Crie algo acima. Depois é só pôr numa ficha, copiar ou baixar como imagem."}
          </p>
        ) : (
          <ul className="m-0 grid grid-cols-1 gap-3 md:grid-cols-2">
            {shown.map((c) => <CreationCard key={c.id} entry={c} onEdit={() => setEdit({ what: c.what, entry: c })} onRemove={() => del(c)} onSend={() => setSend(c)} />)}
          </ul>
        )}
      </SectionCard>

      {!arcana && GEAR.filter((k) => k !== "custom").map((k) => (
        <GearEditor key={k} playtest={playtest} kind={k} open={edit?.what === k} item={(edit?.what === k && edit.entry?.item) || null} preset={edit?.preset} onClose={close} onSave={save} />
      ))}
      <CustomWeaponEditor open={edit?.what === "custom"} item={edit?.entry?.item || null} onClose={close} onSave={save} />
      {edit?.what === "arcanum" && (
        <SpellArcanistModal open playtest={playtest} onClose={close} spell={arcanum} isRework={arcanum.spellType === "arcanist-rework"} onSave={(_i, item) => save(item)} onDelete={() => { if (edit.entry) del(edit.entry); close(); }} />
      )}
      <SendDialog target={send} onClose={() => setSend(null)} user={creations.user} />
    </div>
  );
}
