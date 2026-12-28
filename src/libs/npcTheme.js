// Música tema do NPC: uma só, do YouTube ou do Spotify, nos mesmos campos da ficha do
// personagem (`youtube` / `spotify`: { type, id }). Cada fase pode ter a sua.
import { cleanSpotify, savedSpotify, spotifyItem } from "./spotify";
import { cleanYoutube, savedYoutube } from "./youtube";

/** O tema no formato do player, ou null. */
export function npcTheme(npc) {
  const y = savedYoutube(npc?.youtube);
  if (y) return { provider: "youtube", ...y };
  return savedSpotify(npc?.spotify);
}
/** O NPC com o tema do link ("" tira). Lança Error com o motivo quando o link não serve. */
export function withTheme(npc, url) {
  const { youtube: _y, spotify: _s, ...rest } = npc;
  const link = String(url || "").trim();
  if (!link) return rest;
  if (spotifyItem(link) || /spotify/i.test(link)) return { ...rest, spotify: cleanSpotify({ url: link }) };
  if (!/youtu/i.test(link)) throw new Error("Cole um link do YouTube ou do Spotify.");
  // Link copiado com um vídeo aberto dentro de uma playlist: o tema é a música, não a lista toda.
  const one = /[?&]v=/.test(link) || /youtu\.be\//i.test(link) ? link.replace(/([?&])list=[^&#]*/i, "$1") : link;
  return { ...rest, youtube: cleanYoutube({ url: one }) };
}
