import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, History, Hourglass, Plus, Settings2, Swords, Trash2, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "@/components/shell/toast";
import { HoldButton } from "@/components/ui/fx-buttons";
// @ts-ignore módulo em JSX
import CombatSettings from "@/components/combatSim/SettingsDialog";
import NewEncounterDialog from "@/components/combatSim/NewEncounterDialog";
import { CombatIcon } from "@/components/combatSim/CombatLookDialog";
import { clearHistory, removeFromHistory, useCombatHistory } from "@/lib/combatHistory";
import { useAuthState } from "@local-db/hooks-auth";
import { useCollectionData } from "@local-db/hooks-firestore";
import { addDoc, collection, query, where } from "@local-db/firestore";
import { auth, firestore } from "@/firebase";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shell/PageHeader";
import { battleKey, battlePath, useGroupBattles } from "@local-db/battles";

export type Battle = { id: string; img?: string; icon?: string; title: string; round: number; calm?: boolean; scenario?: boolean; openedAt: number; roundAt?: number; own: boolean; side?: string; party: string[]; npcs: number; watchers: number; map?: { src?: string; img?: any; tok?: number; pins: { k: string; x: number; y: number; s?: number }[] }; faces?: Record<string, { name?: string; img?: string }>; turn?: { pc?: string; npc?: string } };

export const ago = (ms: number) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return `há ${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
};

/**
 * Preparar › Combates (para o jogador, a página aberta pelo cartão do topo), com duas abas: Ativos (os combates abertos agora; uma mesa pode ter
 * vários, e o mestre vê também os encontros preparados para esta mesa) e Encerrados (o
 * histórico deste aparelho, `lib/combatHistory`). O mestre cria um combate daqui, já nesta mesa.
 */
export default function GroupBattles({ group, nameOf, view }: { group: any; nameOf: (id: string) => string; view?: boolean }) {
  const [tab, setTab] = useState<"active" | "ended">("active");
  const [creating, setCreating] = useState(false);
  const [settings, setSettings] = useState(false);
  const navigate = useNavigate();
  const master = group.isOwner && !view;
  const history = (useCombatHistory() as any[]).filter((h) => h.endedAt && h.groupId === group.id);
  const { battles, loaded } = useGroupBattles(group.id) as { battles: Battle[]; loaded: boolean };
  return (
    <div className="tw flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Combates da mesa" className="inline-flex rounded-lg bg-muted p-0.5 text-sm font-medium">
          {([["active", "Ativos", battles.length], ["ended", "Encerrados", history.length]] as const).map(([id, label, n]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("inline-flex min-h-8 items-center gap-1.5 rounded-md px-3", tab === id ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {label} <span className="text-xs tabular-nums text-muted-foreground">{n}</span>
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {tab === "ended" && history.length > 0 && (
            <HoldButton size="sm" variant="ghost" onConfirm={() => (history.forEach((h) => removeFromHistory(h.key)), toast("Histórico desta mesa limpo"))} title="Segure para apagar os encerrados desta mesa deste aparelho">
              <Trash2 /> Segure para limpar
            </HoldButton>
          )}
          {master && (
            <Button size="sm" variant="outline" onClick={() => setSettings(true)}>
              <Settings2 /> Configurações
            </Button>
          )}
          {master && (
            <Button size="sm" onClick={() => setCreating(true)}>
              <Plus /> Criar combate
            </Button>
          )}
        </div>
      </div>
      {tab === "active" ? <ActiveBattles group={group} nameOf={nameOf} view={view} battles={battles} loaded={loaded} onCreate={master ? () => setCreating(true) : undefined} /> : <EndedBattles list={history} navigate={navigate} />}
      {master && <CombatSettings open={settings} onClose={() => setSettings(false)} />}
      {master && <CreateHere group={group} open={creating} onClose={() => setCreating(false)} />}
    </div>
  );
}

/** Painel de novo encontro, já na mesa; abre o encontro criado. */
export function CreateHere({ group, open, onClose }: { group: any; open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [user] = useAuthState(auth) as any;
  const create = async (data: any) => {
    try {
      const ref: any = await addDoc(collection(firestore, "encounters"), { ...data, uid: user.uid });
      toast.success("Encontro criado");
      onClose();
      navigate(`/combat-sim/${ref.id}`, { state: { from: `/groups/${group.id}` } });
    } catch (e: any) {
      toast.error(e?.message || "Não deu para criar o encontro");
    }
  };
  return <NewEncounterDialog open={open} onClose={onClose} onCreate={create} groupId={group.id} />;
}

function EndedBattles({ list, navigate }: { list: any[]; navigate: (p: string) => void }) {
  if (!list.length)
    return <EmptyState icon={History} title="Nenhum combate encerrado" description="Os combates desta mesa que você viu abertos aparecem aqui quando o mestre encerra. O histórico fica só neste aparelho." />;
  return (
    <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {[...list].sort((a, b) => b.endedAt - a.endedAt).map((h) => (
        <li key={h.key} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
          <div className="flex items-start gap-3">
            <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-muted text-muted-foreground"><CombatIcon look={{ img: h.img, icon: h.icon }} className={h.img ? "" : "size-5"} /></span>
            <div className="min-w-0 flex-1">
              <h3 className="m-0 break-words text-base font-semibold leading-tight">{h.title}</h3>
              <p className="m-0 mt-0.5 text-xs text-muted-foreground">{h.role === "master" ? "Você conduziu" : "Você jogou"} · até a rodada {h.round} · encerrado {ago(h.endedAt)}</p>
            </div>
          </div>
          <div className="mt-auto flex justify-end gap-2">
            {h.role === "master" && <Button variant="outline" size="sm" onClick={() => navigate(`/combat-sim/${h.encounterId}`)}>Abrir o encontro</Button>}
            <Button variant="ghost" size="sm" onClick={() => removeFromHistory(h.key)} aria-label={`Apagar ${h.title} do histórico`}><Trash2 /> Apagar</Button>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Encontros do mestre preparados para esta mesa e ainda fechados. */
function Prepared({ group, open }: { group: any; open: Set<string> }) {
  const navigate = useNavigate();
  const [user] = useAuthState(auth) as any;
  const [encs] = useCollectionData(user ? query(collection(firestore, "encounters"), where("uid", "==", user.uid)) : null, { idField: "id" }) as any;
  const list = (encs || [])
    .filter((e: any) => !open.has(e.id) && !e.live && !e.simulation && !e.scenario && ((e.party || []).some((m: any) => m.groupId === group.id) || e.liveDefaults?.groupId === group.id))
    .sort((a: any, b: any) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
  if (!list.length) return null;
  return (
    <section aria-label="Preparados para esta mesa" className="flex flex-col gap-2">
      <h3 className="m-0 text-sm font-semibold">Preparados para esta mesa <span className="text-xs font-normal text-muted-foreground">fechados para os jogadores</span></h3>
      <ul className="m-0 grid list-none gap-2 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((e: any) => (
          <li key={e.id}>
            <button type="button" onClick={() => navigate(`/combat-sim/${e.id}`)} className="flex w-full items-center gap-3 rounded-xl border bg-card p-3 text-left hover:bg-accent/50">
              <span className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-muted text-primary"><CombatIcon look={e.look} className={e.look?.img ? "" : "size-4"} /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{e.name || "Sem nome"}</span>
                <span className="block text-xs text-muted-foreground">{(e.party || []).length} personagens · {(e.selectedNPCs || []).length} NPCs · rodada {e.round || 1}</span>
              </span>
              <span className="text-xs font-semibold text-primary">Preparar</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActiveBattles({ group, nameOf, view, battles, loaded, onCreate }: { group: any; nameOf: (id: string) => string; view?: boolean; battles: Battle[]; loaded: boolean; onCreate?: () => void }) {
  const navigate = useNavigate();
  const prepared = onCreate ? <Prepared group={group} open={new Set(battles.map((b) => b.id))} /> : null;
  if (!loaded) return <p className="m-0 py-8 text-center text-sm text-muted-foreground">Procurando combates…</p>;
  if (!battles.length)
    return (
      <>
      <EmptyState
        icon={Swords}
        title="Nenhum combate aberto"
        description={onCreate ? "Crie um combate e use \"Abrir para a mesa\" na tela dele. A mesa pode ter vários combates abertos ao mesmo tempo." : "Quando o mestre abrir um combate para a mesa, ele aparece aqui."}
        action={onCreate ? <Button onClick={onCreate}><Plus /> Criar combate</Button> : undefined}
      />
      {prepared}
      </>
    );
  return (
    <>
    <ul className="tw m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {battles.map((b) => {
        const conduct = b.own && !view;
        const names = b.party.map(nameOf).filter(Boolean);
        return (
          <li key={b.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-emerald-600 text-white"><CombatIcon look={{ img: b.img, icon: b.icon }} className={b.img ? "" : "size-5"} /></span>
              <div className="min-w-0 flex-1">
                <h3 className="m-0 break-words text-base font-semibold leading-tight">{b.title}</h3>
                <p className="m-0 mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{b.calm ? "Cenário, sem combate" : `Rodada ${b.round}`}</span>
                  <span className="inline-flex items-center gap-1"><Hourglass className="size-3" /> aberto {ago(b.openedAt)}</span>
                  {conduct && b.watchers > 0 && <span className="inline-flex items-center gap-1"><Eye className="size-3" /> {b.watchers} assistindo</span>}
                </p>
              </div>
            </div>
            <p className="m-0 flex items-start gap-1.5 text-sm">
              <Users className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 break-words">{names.length ? names.join(", ") : "Nenhum personagem da mesa ainda"}{b.npcs > 0 && <span className="text-muted-foreground"> · {b.npcs} {b.npcs === 1 ? "adversário" : "adversários"} à vista</span>}</span>
            </p>
            <div className="mt-auto flex justify-end">
              {conduct ? (
                <Button onClick={() => navigate(`/combat-sim/${b.id}`)}>Conduzir</Button>
              ) : (
                <Button className={view ? undefined : "aq-pulse"} onClick={() => (view ? undefined : navigate(battlePath(battleKey(group.id, b.id))))} disabled={view} title={view ? "Na visão do jogador, o botão leva o jogador ao combate" : undefined}>Entrar</Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
    {prepared}
    </>
  );
}
