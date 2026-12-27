import * as React from "react";
import { useParams } from "react-router-dom";
import { useBattle } from "@local-db/battles";
import { useGroups } from "@local-db/groups";
// @ts-ignore módulo em JSX
import PlayerBoard from "@/components/combatSim/PlayerBoard";

// Só o mapa do combate (rota /mapa/:mesa), para pôr numa janela ou monitor à parte.
// Mostra o que a mesa vê; quem é dono de uma ficha pode arrastá-la daqui.
export default function BoardWindow() {
  const { groupId = "" } = useParams();
  const { groups } = useGroups() as { groups: any[] };
  const group = groups.find((g) => g.id === groupId);
  const { battle } = useBattle(groupId || null) as { battle: any };
  const chars = new Map<string, any>((group?.characters || []).filter((c: any) => !c.groupHidden).map((c: any) => [c.id, c]));
  React.useEffect(() => {
    document.title = group ? `${group.name} · mapa do combate` : "Mapa do combate";
  }, [group]);
  return (
    <div className="tw flex h-dvh flex-col bg-background p-3 text-foreground">
      {battle?.board ? (
        <div className="min-h-0 flex-1">
          <PlayerBoard battle={battle} chars={chars} bref={groupId} full />
        </div>
      ) : (
        <p className="m-auto text-center text-sm text-muted-foreground">O mapa aparece aqui quando o mestre o mostrar à mesa.</p>
      )}
    </div>
  );
}
