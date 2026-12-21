import { SpotifyIcon, YoutubeIcon } from "@/components/shell/SpotifyPlayer";
import React from "react";
import { Music } from "lucide-react";
import SpotifyField from "@/components/shell/SpotifyField";
import { toast } from "@/components/shell/toast";
import { SectionCard } from "./EditPlayerBasics";
import { cleanSpotify, savedSpotify } from "../../../libs/spotify";
import { cleanYoutube, savedYoutube } from "../../../libs/youtube";

/** Playlists do personagem (`spotify` e `youtube`: { type, id }). Os botões de música aparecem no alto da ficha. */
export default function EditPlayerMusic({ player, setPlayer }) {
  const save = (url) => {
    const item = url && cleanSpotify({ url });
    setPlayer((p) => {
      const { spotify: _old, ...rest } = p;
      return item ? { ...rest, spotify: item } : rest;
    });
    toast.success(item ? "Playlist ligada à ficha" : "Playlist removida da ficha");
  };
  const saveYoutube = (url) => {
    const item = url && cleanYoutube({ url });
    setPlayer((p) => {
      const { youtube: _old, ...rest } = p;
      return item ? { ...rest, youtube: item } : rest;
    });
    toast.success(item ? "Playlist do YouTube ligada à ficha" : "Playlist do YouTube removida da ficha");
  };
  return (
    <SectionCard icon={Music} title="Música do personagem" subtitle="Uma playlist do Spotify e/ou do YouTube para tocar com a ficha aberta">
      <div className="tw flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-sm font-semibold"><SpotifyIcon /> Spotify</span>
          <SpotifyField item={savedSpotify(player.spotify)} onSave={save} hint="Cole o link de uma playlist ou de um álbum, e a ficha ganha o botão Música." />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="flex items-center gap-2 text-sm font-semibold"><YoutubeIcon /> YouTube</span>
          <SpotifyField provider="youtube" item={savedYoutube(player.youtube)} onSave={saveYoutube} hint="Cole o link de uma playlist (ou de um vídeo), e a ficha ganha o botão do YouTube." />
        </div>
      </div>
    </SectionCard>
  );
}
