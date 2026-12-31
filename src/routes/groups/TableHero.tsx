import * as React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, FolderOpen, History, Map as MapIcon, Plus, Swords } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { CombatIcon } from "@/components/combatSim/CombatLookDialog";
import { MapImage } from "@/components/combatSim/BattleBoard";
import { useCombatHistory } from "@/lib/combatHistory";
import { battleKey, battlePath, useGroupBattles } from "@local-db/battles";
import { ago, type Battle } from "./GroupBattles";
import { ScenarioDialog, reopenScenario, useScenario } from "./Scenario";
import { toast } from "@/components/shell/toast";
import { groupTab } from "./groupTabs";

type Who = { name?: string; img?: string };

/** Prévia parada do mapa que a mesa está vendo: a imagem e os tokens, sem controles. */
function MapPreview({ map, faces, who }: { map: NonNullable<Battle["map"]>; faces: Record<string, Who>; who: (id: string) => Who }) {
  return (
    <div aria-hidden="true" className="relative aspect-video w-full overflow-hidden bg-neutral-900">
      {map.src && <MapImage src={map.src} img={map.img} />}
      {map.pins.map((p) => {
        const pc = p.k.startsWith("pc:");
        const x = pc ? who(p.k.slice(3)) : faces[p.k] || {};
        return (
          <span
            key={p.k}
            className={cn("absolute grid aspect-square min-w-5 -translate-x-1/2 -translate-y-1/2 place-items-center overflow-hidden rounded-full border-2 bg-neutral-700 text-[0.625rem] font-bold text-white", pc ? "border-emerald-500" : "border-rose-500")}
            style={{ left: `${p.x}%`, top: `${p.y}%`, width: `${(map.tok || 4) * 1.4 * (p.s || 1)}%` }}
          >
            {x.img ? <img src={x.img} alt="" loading="lazy" className="size-full object-cover" /> : (x.name || "?").trim()[0]?.toUpperCase()}
          </span>
        );
      })}
    </div>
  );
}

/**
 * O que está acontecendo na mesa, no topo da primeira página: o cenário (ou o combate, quando há um), com a prévia
 * do mapa e o botão de entrar. Com mais de um aberto, o combate vem na frente e os outros, numa lista curta.
 * Sem nenhum, o mestre cria ou reabre o cenário da mesa, e o jogador não vê o cartão.
 */
export default function TableHero({ group, characters, who, view, live }: { group: any; characters: any[]; who: (id: string) => Who; view?: boolean; live: number }) {
  const navigate = useNavigate();
  const [creating, setCreating] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const master = group.isOwner && !view;
  const scenario = useScenario(group.id);
  const { battles, loaded } = useGroupBattles(group.id) as { battles: Battle[]; loaded: boolean };
  const ended = (useCombatHistory() as any[]).filter((h) => h.endedAt && h.groupId === group.id).length;
  const enter = (b: Battle) => (b.own && !view ? navigate(`/combat-sim/${b.id}`) : navigate(battlePath(battleKey(group.id, b.id))));
  const label = (b: Battle) => (b.calm ? (b.own && !view ? "Voltar ao cenário" : "Entrar no cenário") : b.own && !view ? "Voltar ao combate" : "Entrar no combate");
  const all = (text: string, Icon: React.ElementType) => (
    <Button variant="ghost" size="sm" onClick={() => navigate(groupTab(group.id, "combates"))}><Icon /> {text}</Button>
  );
  const [b, ...others] = [...battles].sort((x, y) => Number(!!x.calm) - Number(!!y.calm));
  const reopen = async () => {
    setBusy(true);
    try {
      await reopenScenario(scenario, group.id);
      navigate(`/combat-sim/${scenario.id}`, { state: { from: `/groups/${group.id}` } });
    } catch (e) {
      toast.error((e as Error).message || "Não deu para abrir o cenário");
      setBusy(false);
    }
  };

  if (!b && live > 0 && !loaded) return <div role="status" aria-label="Carregando o combate" className="mb-6 h-56 animate-pulse rounded-2xl border bg-muted/40" />;
  if (!b)
    return master ? (
      <section aria-label="Agora na mesa" className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-dashed p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground"><MapIcon className="size-5" /></span>
        <div className="min-w-48 flex-1">
          <h2 className="m-0 text-sm font-semibold">{scenario ? `${scenario.name || "Cenário"} está fechado` : "A mesa ainda não tem um cenário"}</h2>
          <p className="m-0 text-xs text-muted-foreground">{scenario ? "Abra para os jogadores entrarem de novo." : "Um mapa sempre aberto, onde o grupo explora e os combates começam."}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {all("Combates", FolderOpen)}
          {scenario ? <Button size="sm" disabled={busy} onClick={reopen}><MapIcon /> {busy ? "Abrindo…" : "Abrir cenário"}</Button> : <Button size="sm" onClick={() => setCreating(true)}><Plus /> Criar cenário</Button>}
        </div>
        <ScenarioDialog group={group} characters={characters} open={creating} onClose={() => setCreating(false)} />
      </section>
    ) : ended > 0 ? (
      <div className="-mt-1 mb-3">{all("Combates encerrados", History)}</div>
    ) : null;

  const turn = b.turn?.pc ? who(b.turn.pc).name : b.turn?.npc;
  const names = b.party.map((id) => who(id).name).filter(Boolean);
  return (
    <section aria-label="Agora na mesa" className="@container mb-6 overflow-hidden rounded-2xl border bg-card text-card-foreground">
      <div className={cn("grid", b.map && "@2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]")}>
        {b.map && (
          <button type="button" tabIndex={-1} aria-hidden="true" disabled={view} onClick={() => enter(b)} className="grid w-full items-center bg-neutral-900 p-0">
            <MapPreview map={b.map} faces={b.faces || {}} who={who} />
          </button>
        )}
        <div className="flex min-w-0 flex-col gap-3 p-4">
          <div className="flex items-start gap-3">
            <span className={cn("grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl text-white", b.calm ? "bg-emerald-600" : "bg-rose-600")}>{b.calm && !b.img ? <MapIcon className="size-5" /> : <CombatIcon look={{ img: b.img, icon: b.icon }} className={b.img ? "" : "size-5"} />}</span>
            <div className="min-w-0 flex-1">
              <p className={cn("m-0 text-xs font-semibold", b.calm ? "text-emerald-700 dark:text-emerald-300" : "text-rose-700 dark:text-rose-300")}>{b.calm ? "Cenário da mesa" : `Em combate · rodada ${b.round}`}</p>
              <h2 className="m-0 line-clamp-2 break-words text-lg font-semibold leading-tight">{b.title}</h2>
            </div>
          </div>
          <div className="text-sm">
            {turn && !b.calm && <p className="m-0 break-words">Vez de <b className="font-semibold">{turn}</b></p>}
            <p className="m-0 break-words text-muted-foreground">{names.length ? names.join(", ") : "Nenhum personagem da mesa ainda"}{!b.calm && b.npcs > 0 && ` · ${b.npcs} ${b.npcs === 1 ? "adversário" : "adversários"} à vista`}</p>
            <p className="m-0 mt-1 text-xs text-muted-foreground">Aberto {ago(b.openedAt)}{b.own && !view && b.watchers > 0 ? ` · ${b.watchers} assistindo` : ""}</p>
          </div>
          <div className="mt-auto flex flex-wrap items-center gap-2">
            <Button className={cn("h-11 flex-1", !(b.own && !view) && !view && "aq-pulse")} disabled={view} title={view ? "Na visão do jogador, o botão leva o jogador ao combate" : undefined} onClick={() => enter(b)}>{b.calm ? <MapIcon /> : <Swords />} {label(b)}</Button>
            {master ? all("Todos", FolderOpen) : ended > 0 && all("Encerrados", History)}
          </div>
        </div>
      </div>
      {master && !battles.some((x) => x.calm || x.scenario) && (
        <div className="flex flex-wrap items-center gap-2 border-t px-4 py-2 text-sm text-muted-foreground">
          <span className="min-w-40 flex-1">Este combate é separado do cenário da mesa.</span>
          <Button size="sm" variant="outline" disabled={busy} onClick={scenario ? reopen : () => setCreating(true)}><MapIcon /> {scenario ? "Abrir cenário" : "Criar cenário"}</Button>
          <ScenarioDialog group={group} characters={characters} open={creating} onClose={() => setCreating(false)} />
        </div>
      )}
      {others.length > 0 && (
        <ul aria-label="Outros combates abertos" className="m-0 list-none divide-y border-t p-0">
          {others.map((x) => (
            <li key={x.id}>
              <button type="button" disabled={view} onClick={() => enter(x)} className="flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left hover:bg-accent/50">
                <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-primary"><CombatIcon look={{ img: x.img, icon: x.icon }} className={x.img ? "" : "size-4"} /></span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium">{x.title} <span className="font-normal text-muted-foreground">{x.calm ? "cenário" : `rodada ${x.round}`}</span></span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
