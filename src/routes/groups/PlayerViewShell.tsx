import * as React from "react";
import { Eye } from "lucide-react";
import Layout from "@/components/Layout";
import { Button } from "@/components/ui/button";
import { PlayerView, usePlayerView } from "@local-db/playerView";

/** Página do grupo. Em "Ver como jogador", só o miolo é de jogador: a barra do topo segue sendo do mestre. */
export default function PlayerViewShell({ onExit, children }: { onExit: () => void; children: React.ReactNode }) {
  const view = usePlayerView();
  if (!view) return <Layout>{children}</Layout>;
  return (
    <PlayerView.Provider value={null}>
      <Layout>
        <div role="status" className="tw sticky top-16 z-30 mb-4 flex items-center gap-3 rounded-2xl border border-amber-500/60 bg-card p-3 shadow-md">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-800 dark:text-amber-300"><Eye className="size-5" /></span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">Você está vendo como jogador</span>
            <span className="hidden text-xs text-muted-foreground sm:block">Nada do que você fizer aqui é enviado. Cada jogador também vê os próprios personagens por inteiro.</span>
          </span>
          <Button size="sm" onClick={onExit}>Voltar a mestre</Button>
        </div>
        <PlayerView.Provider value={view}>{children}</PlayerView.Provider>
      </Layout>
    </PlayerView.Provider>
  );
}
