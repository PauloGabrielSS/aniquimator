import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Copy, Image as ImageIcon, Link2, SearchX, Skull } from "lucide-react";
import { addDoc, collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import PageSkeleton from "@/components/shell/PageSkeleton";
import { EmptyState } from "@/components/shell/PageHeader";
import { CardMenu } from "@/components/shell/CardMenu";
import { toast } from "@/components/shell/toast";
import { appUrl, goTo } from "@/lib/appUrl";
import { cn } from "@/lib/utils";
import { firestore } from "../../firebase";
import Export from "../../components/Export";
import NpcCard, { RANK_LABEL } from "../../components/npc/NpcCard";
import NpcSheet from "../../components/npc/NpcSheet";
import { SearchBox } from "../../components/player/informations/QuirkPicker";
import useDownloadImage from "../../hooks/useDownloadImage";
import { norm } from "../../libs/library";
import { fixNpc } from "../../libs/npcShape";
import { languageOptions, useTranslate } from "../../translation/translate";
import allToken from "../icons/All-token.webp";
import beast from "../icons/Beast-token.webp";
import construct from "../icons/Construct-token.webp";
import demon from "../icons/Demon-token.webp";
import elemental from "../icons/Elemental-token.webp";
import human from "../icons/Human-token.webp";
import monster from "../icons/Monster-token.webp";
import plant from "../icons/Plant-token.webp";
import undead from "../icons/Undead-token.webp";

const SPECIES = [["", allToken], ["Beast", beast], ["Construct", construct], ["Demon", demon], ["Elemental", elemental], ["Humanoid", human], ["Monster", monster], ["Plant", plant], ["Undead", undead]];
const LEVELS = [["", "Qualquer nível"], ["5-10", "Nível 5 a 10"], ["11-20", "Nível 11 a 20"], ["21-30", "Nível 21 a 30"], ["31-40", "Nível 31 a 40"], ["41-60", "Nível 41 a 60"]];
const SORTS = { new: ["Mais recentes", (a, b) => (b.publishedAt || 0) - (a.publishedAt || 0)], name: ["Nome", (a, b) => String(a.name || "").localeCompare(b.name || "", "pt-BR")], level: ["Nível", (a, b) => (a.lvl || 0) - (b.lvl || 0)] };
const PAGE = 24;
// O humanoide variante fica junto dos humanoides.
const speciesOf = (n) => (n.species === "Variant Humanoid" ? "Humanoid" : n.species || "Beast");

function Choice({ label, value, onChange, children }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className="h-9 min-w-0 flex-1 basis-36 rounded-lg border bg-background px-2 text-sm outline-none focus:border-primary">
      {children}
    </select>
  );
}

function NpcDialog({ npc, onClose, onCopy, onShare, mine }) {
  const sheet = useRef(null);
  const [saveImage] = useDownloadImage(npc?.name || "npc", sheet);
  return (
    <Dialog open={!!npc} onOpenChange={(v) => !v && onClose()}>
      {npc && (
        <DialogContent className="tw flex max-h-[90vh] flex-col gap-3 p-3 pt-11 sm:max-w-2xl sm:p-4 sm:pt-11" onOpenAutoFocus={(e) => e.preventDefault()}>
          <DialogTitle className="sr-only">{npc.name}</DialogTitle>
          <DialogDescription className="sr-only">Ficha do NPC publicado</DialogDescription>
          <div className="min-h-0 flex-1 overflow-y-auto"><NpcSheet npc={npc} ref={sheet} /></div>
          <div className="flex flex-wrap items-center gap-1.5 border-t pt-3">
            <span className="min-w-0 flex-1 basis-40 truncate text-xs text-muted-foreground">{npc.createdBy ? `Criado por ${npc.createdBy}` : ""}</span>
            <Export name={`${npc.name}`} dataType="npc" data={npc} />
            <Button size="icon-sm" variant="ghost" onClick={saveImage} aria-label="Baixar como imagem" title="Baixar como imagem"><ImageIcon /></Button>
            <Button size="icon-sm" variant="ghost" onClick={() => onShare(npc)} aria-label="Copiar link" title="Copiar link"><Link2 /></Button>
            <Button size="sm" onClick={() => (mine ? goTo(`/npc-gallery/${npc.id}`) : onCopy(npc))}>{mine ? "Editar meu NPC" : <><Copy /> Copiar para os meus</>}</Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** NPCs que as pessoas publicaram: filtros na hora, ficha numa janela e cópia para os seus. */
export default function PublishedNpcs({ user }) {
  const { t } = useTranslate();
  const [list, loading, error] = useCollectionData(query(collection(firestore, "npc-personal"), where("published", "==", true)), { idField: "id" });
  const [q, setQ] = useState("");
  const [species, setSpecies] = useState("");
  const [rank, setRank] = useState("");
  const [levels, setLevels] = useState("");
  const [lang, setLang] = useState("");
  const [sort, setSort] = useState("new");
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState(null);

  const all = useMemo(() => (list || []).map(fixNpc), [list]);
  const langs = useMemo(() => [...new Set(all.map((n) => n.language).filter(Boolean))], [all]);
  const found = useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    const [min, max] = levels ? levels.split("-").map(Number) : [0, 999];
    return all
      .filter((n) => {
        const text = norm(`${n.name} ${n.traits} ${n.createdBy} ${(n.tags || []).map((x) => x?.name).join(" ")}`);
        const lvl = Number(n.lvl) || 5;
        return words.every((w) => text.includes(w)) && (!rank || (n.rank || "soldier") === rank || (rank === "champion" && String(n.rank).startsWith("champion"))) && lvl >= min && lvl <= max && (!lang || n.language === lang);
      })
      .sort(SORTS[sort][1]);
  }, [all, q, rank, levels, lang, sort]);
  const visible = species ? found.filter((n) => speciesOf(n) === species) : found;
  const open = all.find((n) => n.id === openId) || null;

  const copy = async (npc) => {
    // Pasta e grupos são de quem criou; a cópia nasce fora do compêndio.
    const { id: _id, folder: _f, groups: _g, publishedAt: _p, ...data } = npc;
    try {
      const ref = await addDoc(collection(firestore, "npc-personal"), { ...data, uid: user.uid, published: false });
      toast.success(`${npc.name || "NPC"} copiado para os seus NPCs`);
      goTo(`/npc-gallery/${ref.id}`);
    } catch {
      toast.error("Não foi possível copiar. Tente de novo.");
    }
  };
  const share = async (npc) => {
    await navigator.clipboard.writeText(appUrl(`/npc-gallery/${npc.id}`));
    toast.success("Link copiado");
  };
  const clear = () => {
    setQ("");
    setSpecies("");
    setRank("");
    setLevels("");
    setLang("");
  };

  if (loading) return <PageSkeleton kind="gallery" />;
  if (error) return <EmptyState icon={SearchX} title="Não deu para carregar os NPCs" description="Confira a conexão e recarregue a página." />;
  if (!all.length)
    return (
      <EmptyState
        icon={Skull}
        title="Nenhum NPC publicado ainda"
        description="Abra um NPC seu e use “Publicar no compêndio” para ele aparecer aqui para todos."
        action={<Button asChild size="sm" className="aq-arrow"><Link to="/npc-gallery">Ir para os meus NPCs <ArrowRight /></Link></Button>}
      />
    );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4">
        <div className="grid grid-cols-5 gap-1 sm:grid-cols-9" role="group" aria-label="Espécie">
          {SPECIES.map(([k, img]) => {
            const on = species === k;
            const n = k ? found.filter((x) => speciesOf(x) === k).length : found.length;
            return (
              <button key={k || "all"} type="button" aria-pressed={on} onClick={() => setSpecies(k)} className={cn("flex min-w-0 flex-col items-center gap-1 rounded-xl border border-transparent px-0.5 py-1.5 text-center outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", on && "border-primary/50 bg-primary/10", !n && !on && "opacity-45")}>
                <img src={img} alt="" className="size-11 rounded-full bg-white object-cover sm:size-14" />
                <span className={cn("max-w-full truncate text-[0.6875rem] sm:text-xs", on ? "font-semibold" : "text-muted-foreground")}>{k ? t(k) : "Todas"}</span>
                <span className="text-[0.625rem] tabular-nums text-muted-foreground">{n}</span>
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <SearchBox value={q} onChange={setQ} placeholder="Buscar nome, traço ou autor" />
          <Choice label="Patente" value={rank} onChange={setRank}>
            <option value="">Qualquer patente</option>
            <option value="champion">Campeões</option>
            {Object.entries(RANK_LABEL).filter(([k]) => !k.startsWith("champion")).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}
          </Choice>
          <Choice label="Nível" value={levels} onChange={setLevels}>{LEVELS.map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Choice>
          {langs.length > 1 && (
            <Choice label="Idioma" value={lang} onChange={setLang}>
              <option value="">Todos os idiomas</option>
              {languageOptions.filter((o) => langs.includes(o.code)).map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}
            </Choice>
          )}
          <Choice label="Ordenar" value={sort} onChange={setSort}>{Object.entries(SORTS).map(([k, [v]]) => <option key={k} value={k}>{v}</option>)}</Choice>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={SearchX} title="Nenhum NPC com esses filtros" action={<Button size="sm" variant="outline" onClick={clear}>Limpar filtros</Button>} />
      ) : (
        <ul className="m-0 grid grid-cols-1 gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {visible.slice(0, shown).map((npc, i) => (
            <li key={npc.id} className="flex min-w-0 list-none flex-col gap-1">
              <NpcCard
                npc={npc}
                index={i}
                label={`Ver ${npc.name || "NPC"}`}
                onOpen={() => setOpenId(npc.id)}
                menu={
                  <CardMenu
                    label={`Mais ações de ${npc.name || "NPC"}`}
                    items={({ Item }) => (
                      <>
                        {npc.uid !== user.uid && <Item onSelect={() => copy(npc)}><Copy /> Copiar para os meus</Item>}
                        <Item onSelect={() => share(npc)}><Link2 /> Copiar link</Item>
                      </>
                    )}
                  />
                }
              />
              <p className="m-0 truncate px-2 text-[0.6875rem] text-muted-foreground">{npc.uid === user.uid ? "Publicado por você" : npc.createdBy ? `Criado por ${npc.createdBy}` : "Autor não informado"}</p>
            </li>
          ))}
        </ul>
      )}
      {visible.length > shown && <Button variant="outline" className="self-center" onClick={() => setShown((n) => n + PAGE)}>Mostrar mais ({visible.length - shown})</Button>}
      <NpcDialog npc={open} mine={open?.uid === user.uid} onClose={() => setOpenId(null)} onCopy={copy} onShare={share} />
    </div>
  );
}
