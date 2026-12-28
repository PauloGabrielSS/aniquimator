import React from "react";
import { Music } from "lucide-react";
import { SectionCard } from "./EditPlayerBasics";
import { Button } from "@/components/ui/button";
import { ThemeField } from "../../npc/NpcTheme";
import { savedSpotify } from "../../../libs/spotify";
import { savedYoutube } from "../../../libs/youtube";

/** Música do personagem: um link só, do YouTube ou do Spotify, nos mesmos campos do tema do NPC. */
export default function EditPlayerMusic({ player, setPlayer }) {
  // Fichas de quando havia um campo para cada serviço: vale a do YouTube até a pessoa escolher.
  const both = savedYoutube(player.youtube) && savedSpotify(player.spotify);
  const keep = (gone) => setPlayer(({ [gone]: _old, ...rest }) => rest);
  return (
    <SectionCard icon={Music} title="Música do personagem" subtitle="Toca com a ficha aberta. O botão fica no retrato, ao lado do humor.">
      <div className="tw space-y-2">
        <ThemeField npc={player} setNpc={setPlayer} />
        {both && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed px-3 py-2 text-xs text-muted-foreground">
            <span className="min-w-0 flex-1 basis-52">Esta ficha tem uma música do YouTube e outra do Spotify. A que toca é a do YouTube.</span>
            <Button type="button" size="sm" variant="outline" onClick={() => keep("youtube")}>Usar a do Spotify</Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => keep("spotify")}>Ficar com a do YouTube</Button>
          </div>
        )}
      </div>
    </SectionCard>
  );
}
