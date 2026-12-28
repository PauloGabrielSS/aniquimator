// Playlist (ou vídeo) do YouTube do personagem. O começo é cópia de server/src/youtube.js: mude
// junto (server/test/youtube.test.js confere).

const LIST = /^[A-Za-z0-9_-]{12,64}$/;
const VIDEO = /^[A-Za-z0-9_-]{11}$/;
const HOST = /^(?:https?:\/\/)?(?:(?:www|m|music)\.)?(?:youtube\.com|youtube-nocookie\.com)(\/[^\s"'<>]*)?$/i;

/** { type: "playlist" | "video", id } do link ou do código de incorporar. null = não é do YouTube. */
export function youtubeItem(value) {
  let text = String(value || "").trim();
  text = text.match(/^<iframe\b[^>]*\bsrc="([^"]+)"/i)?.[1] || text;
  const short = text.match(/^(?:https?:\/\/)?youtu\.be\/([A-Za-z0-9_-]{11})(?:[?#&].*)?$/i);
  let path = "";
  let params = new URLSearchParams();
  if (short) {
    params = new URLSearchParams(text.split("?")[1] || "");
    path = `/watch`;
    params.set("v", short[1]);
  } else {
    const m = text.match(HOST);
    if (!m) return null;
    const rest = m[1] || "/";
    path = rest.split(/[?#]/)[0];
    params = new URLSearchParams(rest.split("?")[1]?.split("#")[0] || "");
  }
  const list = params.get("list");
  // "RD…" é a lista automática que o YouTube cria em volta de um vídeo: vale o vídeo.
  if (list && LIST.test(list) && !list.startsWith("RD")) return { type: "playlist", id: list };
  const video = path === "/watch" ? params.get("v") : path.match(/^\/(?:embed|shorts|live)\/([A-Za-z0-9_-]{11})$/)?.[1];
  return video && VIDEO.test(video) ? { type: "video", id: video } : null;
}

/** Corpo { url } -> { type, id } para guardar. Lança Error com o motivo. */
export function cleanYoutube(body) {
  const url = String(body?.url || "");
  const item = youtubeItem(url);
  if (item) return item;
  if (/youtube\.com|youtu\.be/i.test(url)) throw new Error("Use o link de uma playlist (com list=…) ou de um vídeo do YouTube.");
  throw new Error("Cole o link de uma playlist do YouTube, como https://www.youtube.com/playlist?list=…");
}

/** O que está guardado serve? A ficha pode ter sido importada ou editada fora do site. */
export const savedYoutube = (x) => (x && ((x.type === "playlist" && LIST.test(x.id)) || (x.type === "video" && VIDEO.test(x.id))) ? { type: x.type, id: x.id } : null);
