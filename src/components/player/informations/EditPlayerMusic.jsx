import React from "react";
import { Music } from "lucide-react";
import SpotifyField from "@/components/shell/SpotifyField";
import { toast } from "@/components/shell/toast";
import { SectionCard } from "./EditPlayerBasics";
import { cleanSpotify, savedSpotify } from "../../../libs/spotify";

/** Playlist do personagem (`spotify: { type, id }`). O botão Música aparece no alto da ficha. */
export default function EditPlayerMusic({ player, setPlayer }) {
  const save = (url) => {
    const item = url && cleanSpotify({ url });
    setPlayer((p) => {
      const { spotify: _old, ...rest } = p;
      return item ? { ...rest, spotify: item } : rest;
    });
    toast.success(item ? "Playlist ligada à ficha" : "Playlist removida da ficha");
  };
  return (
    <SectionCard icon={Music} title="Música do personagem" subtitle="Uma playlist do Spotify para tocar com a ficha aberta">
      <SpotifyField item={savedSpotify(player.spotify)} onSave={save} hint="Cole o link de uma playlist ou de um álbum, e a ficha ganha o botão Música." />
    </SectionCard>
  );
}
