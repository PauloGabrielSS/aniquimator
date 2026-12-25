import React from "react";
import { useNavigate } from "react-router-dom";
import { Eye, Hourglass, Swords, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shell/PageHeader";
import { battleKey, battlePath, useGroupBattles } from "@local-db/battles";

type Battle = { id: string; title: string; round: number; openedAt: number; roundAt?: number; own: boolean; side?: string; party: string[]; npcs: number; watchers: number };

const ago = (ms: number) => {
  const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60);
  return `há ${h} h${m % 60 ? ` ${m % 60} min` : ""}`;
};

/**
 * Aba Combates da mesa: os combates abertos agora (uma mesa pode ter vários). Quem abriu
 * conduz pela tela de combate; os outros entram para acompanhar e agir.
 */
export default function GroupBattles({ group, nameOf, view }: { group: any; nameOf: (id: string) => string; view?: boolean }) {
  const navigate = useNavigate();
  const { battles, loaded } = useGroupBattles(group.id) as { battles: Battle[]; loaded: boolean };
  if (!loaded) return <p className="m-0 py-8 text-center text-sm text-muted-foreground">Procurando combates…</p>;
  if (!battles.length)
    return (
      <EmptyState
        icon={Swords}
        title="Nenhum combate aberto"
        description={group.isOwner && !view ? "Abra um encontro na tela de combate e use \"Abrir para a mesa\". A mesa pode ter vários combates abertos ao mesmo tempo." : "Quando o mestre abrir um combate para a mesa, ele aparece aqui."}
        action={group.isOwner && !view ? <Button variant="outline" onClick={() => navigate("/combat-sim")}><Swords /> Ir para os encontros</Button> : undefined}
      />
    );
  return (
    <ul className="tw m-0 grid list-none gap-3 p-0 sm:grid-cols-2 xl:grid-cols-3">
      {battles.map((b) => {
        const conduct = b.own && !view;
        const names = b.party.map(nameOf).filter(Boolean);
        return (
          <li key={b.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4 text-card-foreground">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-600 text-white"><Swords className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <h3 className="m-0 break-words text-base font-semibold leading-tight">{b.title}</h3>
                <p className="m-0 mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Rodada {b.round}</span>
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
                <Button onClick={() => (view ? undefined : navigate(battlePath(battleKey(group.id, b.id))))} disabled={view} title={view ? "Na visão do jogador, o botão leva o jogador ao combate" : undefined}>Entrar</Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
