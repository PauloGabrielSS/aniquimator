// Playlist do personagem no Spotify. O começo é cópia de server/src/spotify.js: mude junto
// (server/test/spotify.test.js confere).

const ID = /^[A-Za-z0-9]{22}$/;
const KINDS = ["track", "playlist", "album"];

/** { type, id } do link, do código de incorporar ou do URI. null = não é música, playlist nem álbum do Spotify. */
export function spotifyItem(value) {
  let text = String(value || "").trim();
  text = text.match(/^<iframe\b[^>]*\bsrc="([^"]+)"/i)?.[1] || text;
  const uri = text.match(/^spotify:(\w+):(\w+)$/);
  const url = text.match(/^(?:https?:\/\/)?open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(\w+)\/(\w+)\/?(?:[?#].*)?$/i);
  const [, type, id] = uri || url || [];
  return KINDS.includes(type) && ID.test(id) ? { type, id } : null;
}

/** Corpo { url } -> { type, id } para guardar. Lança Error com o motivo. */
export function cleanSpotify(body) {
  const url = String(body?.url || "");
  const item = spotifyItem(url);
  if (item) return item;
  if (/spotify\.link|spotify\.app\.link/i.test(url)) throw new Error("Esse é o link curto do celular. Abra-o no navegador e copie o endereço que começa com open.spotify.com.");
  if (/open\.spotify\.com|^spotify:/i.test(url)) throw new Error("Use o link de uma música, de uma playlist ou de um álbum. Artistas e podcasts não servem.");
  throw new Error("Cole o link de uma música ou playlist do Spotify, como https://open.spotify.com/track/…");
}

/** O que está guardado serve? A ficha pode ter sido importada ou editada fora do site. */
export const savedSpotify = (x) => (x && KINDS.includes(x.type) && ID.test(x.id) ? { type: x.type, id: x.id } : null);
