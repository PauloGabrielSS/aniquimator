import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import { StatefulButton } from "@/components/ui/fx-buttons";
import { BookOpenText, Crosshair, Crown, Dices, Gem, Link2, SearchX, Shield, Shirt, Sparkles, Sword, UserRoundPen, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/shell/PageHeader";
import { Markdown } from "@/components/shell/MarkdownField";
import { toast } from "@/components/shell/toast";
import { appUrl } from "@/lib/appUrl";
import { cn } from "@/lib/utils";
import { Pills, SearchBox } from "../../components/player/informations/QuirkPicker";
import { CONDITION_ICON } from "../../components/player/playerSheet/CharacterOverview";
import { ClassBadge } from "../../libs/classIcons";
import { damageType } from "../../libs/damageTypes";
import { BOOKS, KINDS, KIND_LABEL, buildLibrary, plain, searchLibrary, sourceText } from "../../libs/library";
import { SkillIcon } from "../../libs/skillIcons";
import { ArcanaBadge } from "../../components/player/spells/ArcanaBadge";
import { SpellTile } from "../../libs/spellIcons";
import { useTranslate } from "../../translation/translate";

const PAGE = 48;
const ITEM_ICON = { weapon: Sword, armor: Shirt, shield: Shield, accessory: Gem, module: Wrench };

function EntryIcon({ e }) {
  if (e.kind === "class") return <ClassBadge name={e.cls} />;
  if (e.kind === "arcana") return <ArcanaBadge arcana={{ name: e.name, description: e.text }} size="sm" />;
  if (e.kind === "spell") return <SpellTile spell={e.spell} cls={e.cls} targets={e.spell?.maxTargets} className="size-9 rounded-xl" glyph="size-5" />;
  const color = e.item?.type ? damageType(e.item.type)?.color : undefined;
  let icon;
  if (e.kind === "skill") icon = <SkillIcon skillName={e.icon} className="size-5" />;
  else if (e.kind === "heroic") icon = <SkillIcon skillName={e.name} fallback={Crown} className="size-5 opacity-100" />;
  else {
    const Icon =
      e.kind === "heroic" ? Crown : e.kind === "quirk" ? UserRoundPen : e.kind === "item" ? (e.item.kind === "weapon" && !e.item.melee ? Crosshair : ITEM_ICON[e.item.kind] || Sparkles) : (e.condition && CONDITION_ICON[e.condition]) || Dices;
    icon = <Icon className="size-[18px]" />;
  }
  return (
    <span
      className={cn("grid size-9 shrink-0 place-items-center rounded-xl", e.kind === "heroic" ? "bg-amber-500/15 text-amber-800 dark:text-amber-300" : e.condition ? "bg-rose-500/12 text-rose-700 dark:text-rose-300" : "bg-primary/12 text-primary")}
      style={color ? { background: `${color}22`, color } : undefined}
    >
      {icon}
    </span>
  );
}

function EntryCard({ e, showKind, onOpen }) {
  return (
    <li className="list-none">
      <button type="button" onClick={onOpen} className="flex h-full w-full gap-3 rounded-2xl border bg-card p-3 text-left text-card-foreground outline-none transition-colors hover:border-primary/50 hover:bg-primary/5 focus-visible:ring-2 focus-visible:ring-ring">
        <EntryIcon e={e} />
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2">
            <b className="min-w-0 break-words text-sm font-semibold leading-tight">{e.name}</b>
            {showKind && <span className="shrink-0 rounded-md bg-muted px-1.5 py-px text-[0.625rem] font-medium text-muted-foreground">{KIND_LABEL[e.kind]}</span>}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{e.sub}</span>
          <span className="mt-1.5 line-clamp-2 text-xs leading-snug text-foreground/80">{plain(e.brief || e.text)}</span>
        </span>
      </button>
    </li>
  );
}

function EntryDialog({ e, onClose, onFind }) {
  // Guarda a última entrada para o conteúdo não sumir enquanto a janela fecha.
  const [last, setLast] = useState(e);
  useEffect(() => {
    if (e) setLast(e);
  }, [e]);
  const x = e || last;
  const copy = async () => {
    await navigator.clipboard.writeText(appUrl(`/npc-compedium?ver=${x.id}`));
  };
  return (
    <Dialog open={!!e} onOpenChange={(v) => !v && onClose()}>
      {x && (
        <DialogContent className="tw flex max-h-[88vh] flex-col gap-3 sm:max-w-xl" onOpenAutoFocus={(ev) => ev.preventDefault()}>
          <DialogHeader>
            <div className="flex items-center gap-3 pr-6 text-left">
              <EntryIcon e={x} />
              <div className="min-w-0">
                <DialogTitle className="break-words">{x.name}</DialogTitle>
                <DialogDescription>{x.kind === "skill" || x.kind === "rule" ? `${x.kind === "rule" ? "" : "Poder de "}${x.sub}` : KIND_LABEL[x.kind]}</DialogDescription>
              </div>
            </div>
          </DialogHeader>
          <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1">
            {x.facts.length > 0 && (
              <dl className="m-0 grid gap-1.5 sm:grid-cols-2">
                {x.facts.map(([k, v]) => (
                  <div key={k} className={cn("rounded-lg bg-muted/60 px-2.5 py-1.5", String(v).length > 32 && "sm:col-span-2")}>
                    <dt className="text-[0.6875rem] font-medium text-muted-foreground">{k}</dt>
                    <dd className="m-0 text-sm font-semibold">{v}</dd>
                  </div>
                ))}
              </dl>
            )}
            {x.skills ? (
              <ul className="m-0 flex flex-col gap-2 p-0">
                {x.skills.map((s) => (
                  <li key={s.name} className="flex list-none gap-2.5 rounded-xl border p-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary"><SkillIcon skillName={s.icon} className="size-[18px]" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="m-0 flex flex-wrap items-baseline gap-x-2 text-sm font-semibold">
                        {s.name} {s.max > 1 && <span className="text-xs font-medium text-muted-foreground">até {s.max} níveis</span>}
                      </p>
                      <Markdown className="mt-1 text-sm text-muted-foreground">{s.text}</Markdown>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Markdown className="text-sm leading-relaxed">{x.text}</Markdown>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <span className="flex min-w-0 flex-1 basis-48 items-center gap-1.5 text-xs text-muted-foreground"><BookOpenText className="size-3.5 shrink-0" /> {sourceText(x)} · resumo próprio</span>
            <span className="flex gap-1.5">
              {x.kind === "skill" && <Button size="sm" variant="ghost" onClick={() => onFind(x.cls)}>Ver a classe</Button>}
              <StatefulButton size="sm" variant="outline" onClick={copy} busy={<><Link2 /> Copiar link</>} done="Link copiado"><Link2 /> Copiar link</StatefulButton>
            </span>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

/** Consulta de tudo que o site traz dos livros: busca, tipo e livro. */
export default function Library({ params, setParam }) {
  const { t } = useTranslate();
  const all = useMemo(() => buildLibrary(t), [t]);
  const [q, setQ] = useState(params.get("q") || "");
  const kind = params.get("tipo") || "all";
  const book = params.get("livro") || "all";
  const [shown, setShown] = useState(PAGE);
  const query = useDeferredValue(q);
  const inBook = useMemo(() => searchLibrary(all, { q: query, book }), [all, query, book]);
  const list = useMemo(() => (kind === "all" ? inBook : inBook.filter((e) => e.kind === kind)), [inBook, kind]);
  const counts = useMemo(() => inBook.reduce((m, e) => ({ ...m, [e.kind]: (m[e.kind] || 0) + 1 }), {}), [inBook]);
  useEffect(() => setShown(PAGE), [query, kind, book]);
  // A busca vai para o endereço com uma pausa, para o Voltar e o link guardarem onde você estava.
  useEffect(() => {
    const id = setTimeout(() => setParam({ q: q.trim() || null }), 400);
    return () => clearTimeout(id);
  }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = all.find((e) => e.id === params.get("ver")) || null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-3 sm:p-4">
        <SearchBox value={q} onChange={setQ} placeholder="Buscar nome, efeito ou classe" />
        <Pills label="Tipo" value={kind} onChange={(k) => setParam({ tipo: k === "all" ? null : k })} options={[["all", `Tudo ${inBook.length}`], ...KINDS.map(([k, label]) => [k, `${label} ${counts[k] || 0}`])]} />
        <Pills label="Livro" value={book} onChange={(b) => setParam({ livro: b === "all" ? null : b })} options={[["all", "Todos os livros"], ...Object.entries(BOOKS)]} />
      </div>
      <p className="sr-only" role="status">{list.length} resultados</p>
      {list.length === 0 ? (
        <EmptyState icon={SearchX} title="Nada encontrado" description="Tente outra palavra ou tire um dos filtros." action={<Button size="sm" variant="outline" onClick={() => { setQ(""); setParam({ q: null, tipo: null, livro: null }); }}>Limpar busca e filtros</Button>} />
      ) : (
        <ul className="m-0 grid grid-cols-1 gap-2.5 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {list.slice(0, shown).map((e) => <EntryCard key={e.id} e={e} showKind={kind === "all"} onOpen={() => setParam({ ver: e.id }, true)} />)}
        </ul>
      )}
      {list.length > shown && (
        <Button variant="outline" className="self-center" onClick={() => setShown((n) => n + PAGE)}>Mostrar mais ({list.length - shown})</Button>
      )}
      <EntryDialog e={open} onClose={() => setParam({ ver: null })} onFind={(cls) => setParam({ ver: all.find((e) => e.kind === "class" && e.cls === cls)?.id || null })} />
    </div>
  );
}
