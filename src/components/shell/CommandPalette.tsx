import * as React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { BookOpenText, CornerDownLeft, Search, SearchX, Skull, Swords, UserRound, UsersRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { firestore } from "@/firebase";
import { collection, query, where } from "@local-db/firestore";
import { useCollectionData } from "@local-db/hooks-firestore";
import { getCurrentUser } from "@local-db/auth";
import { useGroups } from "@local-db/groups";
import { tabPath, useCharTabs } from "@/libs/charTabs";
import { useTranslate } from "@/translation/translate";
import { useRole } from "@/lib/role";
import { navFor } from "./nav";
import { speciesView } from "@/libs/npcSpecies";

const listeners = new Set<() => void>();
/** Abre a busca rápida (também por Ctrl+K). */
export const openSearch = () => listeners.forEach((fn) => fn());

export const SEARCH_KEYS = typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform) ? "⌘ K" : "Ctrl K";

interface Item {
  key: string;
  section: string;
  label: string;
  hint?: string;
  to: string;
  icon: React.ElementType;
  img?: string;
  /** Texto extra em que a busca também procura. */
  extra?: string;
}

const plain = (s: unknown) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Todas as palavras precisam aparecer; nome que começa com o texto vem primeiro. */
export function search<T extends { label: string; hint?: string; extra?: string }>(items: T[], text: string): T[] {
  const q = plain(text).trim();
  const words = q.split(/\s+/);
  return items
    .map((it) => {
      const name = plain(it.label);
      const all = `${name} ${plain(it.hint)} ${plain(it.extra)}`;
      if (!words.every((w) => all.includes(w))) return null;
      const score = name.startsWith(q) ? 0 : name.split(/\s+/).some((p) => p.startsWith(words[0])) ? 1 : words.every((w) => name.includes(w)) ? 2 : 3;
      return { it, score };
    })
    .filter((x): x is { it: NonNullable<typeof x>["it"]; score: number } => !!x)
    .sort((a, b) => a.score - b.score)
    .map((x) => x.it);
}

const PER_SECTION = 6;

function Palette({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslate();
  const uid = (getCurrentUser() as { uid?: string } | null)?.uid || "";
  const mine = React.useCallback((name: string) => query(collection(firestore, name), where("uid", "==", uid)), [uid]);
  const [pcs] = useCollectionData(React.useMemo(() => mine("player-personal"), [mine]), { idField: "id" }) as any[];
  const [npcs] = useCollectionData(React.useMemo(() => mine("npc-personal"), [mine]), { idField: "id" }) as any[];
  const [encs] = useCollectionData(React.useMemo(() => mine("encounters"), [mine]), { idField: "id" }) as any[];
  const { groups } = useGroups() as { groups: any[] };
  const tabs = useCharTabs() as any[];
  const role = useRole();
  const [text, setText] = React.useState("");
  const [at, setAt] = React.useState(0);
  const list = React.useRef<HTMLDivElement>(null);

  const items = React.useMemo<Item[]>(() => {
    const own = new Set((pcs || []).map((c: any) => c.id));
    const pc = (c: any, hint: string): Item => ({
      key: `pc:${c.id}`, section: "Personagens", label: c.name || "Sem nome", hint, to: `/pc-gallery/${c.id}`, icon: UserRound, img: c.info?.imgurl,
      extra: [c.info?.identity, c.folder, ...(c.classes || []).map((k: any) => t(k?.name || ""))].join(" "),
    });
    // Dos outros jogadores, só as fichas que o mestre pode abrir.
    const table = groups.filter((g) => g.isOwner).flatMap((g) => (g.characters || []).filter((c: any) => !own.has(c.id)).map((c: any) => pc(c, `Mesa ${g.name}`)));
    const heroes = [...(pcs || []).map((c: any) => pc(c, `Nível ${c.lvl ?? 5}`)), ...new Map(table.map((x) => [x.key, x])).values()];
    const prep = [
      ...(npcs || []).map((n: any): Item => ({
        key: `npc:${n.id}`, section: "NPCs", label: n.name || "Sem nome", hint: [`Nível ${n.lvl ?? 5}`, speciesView(n, t).name].filter(Boolean).join(" · "), to: `/npc-gallery/${n.id}`, icon: Skull, img: n.imgurl,
        extra: [t(n.rank || ""), n.traits, n.folder, ...(n.tags || []).map((x: any) => x?.name)].join(" "),
      })),
      ...(encs || []).map((e: any): Item => ({ key: `combat:${e.id}`, section: "Combates", label: e.name || "Encontro sem nome", hint: e.live ? "Aberto para a mesa" : `Rodada ${e.round || 1}`, to: `/combat-sim/${e.id}`, icon: Swords })),
    ];
    const nav = navFor(role);
    return [
      ...(role === "master" ? [...prep, ...heroes] : [...heroes, ...prep]), // com a mesma pontuação, vem primeiro o do modo atual
      ...groups.map((g): Item => ({ key: `group:${g.id}`, section: "Mesas", label: g.name, hint: g.isOwner ? "Você é o mestre" : "Jogador", to: `/groups/${g.id}`, icon: UsersRound, img: g.avatar || g.image })),
      ...[...nav.main, ...nav.more].map((n): Item => ({ key: n.to, section: "Páginas", label: n.label, to: n.to, icon: n.icon, extra: PAGE_WORDS[n.to] })),
      { key: "/books", section: "Páginas", label: "Livros de referência", to: "/books", icon: BookOpenText, extra: "fontes creditos codex atlas basico playtest" } as Item,
    ];
  }, [pcs, npcs, encs, groups, role, t]);

  const found = React.useMemo(() => {
    if (text.trim()) {
      const hits = search(items, text);
      const order = [...new Set(hits.map((x) => x.section))];
      return order.flatMap((s) => hits.filter((x) => x.section === s).slice(0, PER_SECTION));
    }
    // Sem texto: o que está aberto nas abas, os grupos e as páginas.
    const byKey = new Map(items.map((x) => [x.key, x]));
    const open = tabs
      .filter((x) => tabPath(x).split("?")[0] !== pathname)
      .map((x) => ({ ...(byKey.get(x.key) || { key: x.key, label: x.name || "Sem nome", to: tabPath(x), icon: UserRound, img: x.img }), section: "Abertos" }) as Item);
    return [...open, ...items.filter((x) => x.section === "Mesas").slice(0, 4), ...items.filter((x) => x.section === "Páginas")];
  }, [items, text, tabs, pathname]);

  const current = Math.min(at, found.length - 1);
  React.useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [current, text]);

  const go = (it?: Item) => {
    if (!it) return;
    onClose();
    if (it.to !== pathname) navigate(it.to, { state: { from: pathname } });
  };
  const keys = (e: React.KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (step && found.length) {
      e.preventDefault();
      setAt((current + step + found.length) % found.length);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      go(found[current]);
    }
  };

  return (
    <>
      <div className="flex items-center gap-2.5 border-b px-4 max-sm:pt-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setAt(0);
          }}
          onKeyDown={keys}
          role="combobox"
          aria-expanded="true"
          aria-controls="aq-search-list"
          aria-activedescendant={found.length ? `aq-search-${current}` : undefined}
          aria-label="Buscar"
          placeholder="Buscar fichas, NPCs, mesas, combates…"
          autoComplete="off"
          spellCheck={false}
          className="h-[52px] min-w-0 flex-1 border-0 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground"
        />
        <button type="button" onClick={onClose} className="shrink-0 rounded border bg-muted px-1.5 py-0.5 text-[0.6875rem] font-medium text-muted-foreground hover:text-foreground">
          <span className="max-sm:hidden">Esc</span>
          <span className="sm:hidden">Fechar</span>
        </button>
      </div>
      <div ref={list} id="aq-search-list" role="listbox" aria-label="Resultados" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {found.map((it, i) => (
          <React.Fragment key={`${it.section}:${it.key}`}>
            {found[i - 1]?.section !== it.section && (
              <p role="presentation" className="m-0 px-2.5 pb-1 pt-2.5 text-[0.6875rem] font-semibold text-muted-foreground">{it.section}</p>
            )}
            <div
              id={`aq-search-${i}`}
              role="option"
              aria-selected={i === current}
              onPointerMove={() => i !== current && setAt(i)}
              onClick={() => go(it)}
              className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5", i === current && "bg-accent text-accent-foreground")}
            >
              <span className="relative grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-muted-foreground">
                {it.img ? <span className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url("${it.img}")` }} /> : <it.icon className="size-4" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{it.label}</span>
                {it.hint && <span className="block truncate text-xs text-muted-foreground">{it.hint}</span>}
              </span>
              {i === current && <CornerDownLeft className="size-4 shrink-0 text-muted-foreground max-sm:hidden" />}
            </div>
          </React.Fragment>
        ))}
        {!found.length && (
          <div className="flex flex-col items-center gap-2 px-6 py-10 text-center text-sm text-muted-foreground">
            <SearchX className="size-6" />
            Nada encontrado para “{text.trim()}”.
          </div>
        )}
      </div>
    </>
  );
}

const PAGE_WORDS: Record<string, string> = {
  "/gm": "mestre roteiro sessao viagem masmorra recompensa tesouro jornada ferramentas",
  "/generate": "itens raros rituais projetos criar",
  "/roller": "rolar rolagem sala",
  "/combat-sim": "encontros iniciativa luta",
  "/npc-compedium": "publicados comunidade biblioteca regras livros classes poderes heroicos feiticos itens raros arcanos peculiaridades condicoes oportunidades",
  "/npc-gallery": "inimigos viloes bestiario",
  "/pc-gallery": "fichas pastas",
  "/groups": "grupo campanha convite",
};

/** Busca rápida do site inteiro. Fica montada uma vez, fora das páginas. */
export default function CommandPalette() {
  const [open, setOpen] = React.useState(false);
  React.useEffect(() => {
    const show = () => setOpen(true);
    listeners.add(show);
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      listeners.delete(show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="tw flex h-[min(70vh,32rem)] flex-col gap-0 overflow-hidden p-0 max-sm:h-[85dvh] sm:max-w-xl">
        <DialogTitle className="sr-only">Busca rápida</DialogTitle>
        <DialogDescription className="sr-only">Digite um nome e escolha com as setas e Enter.</DialogDescription>
        <Palette onClose={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
