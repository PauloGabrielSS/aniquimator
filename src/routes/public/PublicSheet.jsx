import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Eye, Swords, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { readPublicSheet } from "@local-db/shares";
import CharacterOverview from "../../components/player/playerSheet/CharacterOverview";
import { InfoBondsCard, InfoClassesCard, InfoProfileCard, InfoQuirkCard } from "../../components/player/playerSheet/InfoSheetCards";
import InfoTimelineCard from "../../components/player/playerSheet/InfoTimelineCard";
import EquipmentPanel from "../../components/player/playerSheet/EquipmentPanel";
import PlayerSkills from "../../components/player/playerSheet/PlayerSkills";
import PlayerSpells from "../../components/player/playerSheet/PlayerSpells";

// Ficha aberta pelo link público (rota /ficha/:código): só leitura, sem login.
// Nada aqui grava: as partes da ficha recebem isEditMode falso e um setPlayer vazio.

const noop = () => {};

export default function PublicSheet() {
  const { token = "" } = useParams();
  const [player, setPlayer] = useState(undefined); // undefined = carregando, null = não existe
  const [tab, setTab] = useState("info");
  useEffect(() => {
    readPublicSheet(token).then(
      (p) => setPlayer(p ? { ...p, id: `link-${token}` } : null),
      () => setPlayer(null)
    );
  }, [token]);
  useEffect(() => {
    if (player?.name) document.title = `${player.name} · Aniquimator`;
  }, [player?.name]);

  if (player === undefined) return <div className="tw grid min-h-screen place-items-center text-sm text-muted-foreground">Carregando a ficha…</div>;
  if (!player) {
    return (
      <div className="tw grid min-h-screen place-items-center p-6 text-center">
        <div className="max-w-sm space-y-2">
          <p className="m-0 text-lg font-semibold">Este link não abre mais</p>
          <p className="m-0 text-sm text-muted-foreground">O dono da ficha desligou o link, ou ela foi apagada. Peça um novo a quem mandou.</p>
          <a href="#/" onClick={() => window.location.assign(window.location.pathname)} className="text-sm font-medium text-primary underline">Conhecer o Aniquimator</a>
        </div>
      </div>
    );
  }
  return (
    <div className="tw mx-auto flex max-w-5xl flex-col gap-4 p-3 sm:p-6">
      <p role="status" className="m-0 flex items-center gap-2 rounded-xl border bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        <Eye className="size-4 shrink-0" /> Ficha compartilhada por link, só para ver. Feita no Aniquimator, para Fabula Ultima.
      </p>
      <CharacterOverview player={player} setPlayer={noop} isEditMode={false} />
      <div role="tablist" aria-label="Partes da ficha" className="grid grid-cols-2 gap-1 self-center rounded-xl bg-muted p-1">
        {[
          ["info", "Informações", UserRound],
          ["battle", "Combate", Swords],
        ].map(([k, label, Icon]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn("inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-4 text-sm font-medium", tab === k ? "bg-background shadow-sm" : "text-muted-foreground")}>
            <Icon className="size-4" /> {label}
          </button>
        ))}
      </div>
      {tab === "info" ? (
        <div className="flex flex-col gap-4">
          <InfoProfileCard player={player} isEditMode={false} />
          <InfoClassesCard player={player} isEditMode={false} />
          <InfoBondsCard player={player} isEditMode={false} />
          <InfoQuirkCard player={player} isEditMode={false} />
          <InfoTimelineCard player={player} setPlayer={noop} isEditMode={false} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <EquipmentPanel player={player} setPlayer={noop} isEditMode={false} />
          <PlayerSkills player={player} setPlayer={noop} isEditMode={false} />
          <PlayerSpells player={player} setPlayer={noop} isEditMode={false} />
        </div>
      )}
    </div>
  );
}
