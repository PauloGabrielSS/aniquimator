import { useEffect, useState } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

const kept = new Map(); // só nesta visita
/** Título e capa de uma música (item do player). No modo local, só a imagem de vídeos do YouTube. */
export function useMusicPreview(item) {
  const provider = item?.provider === "youtube" ? "youtube" : "spotify";
  const key = item ? `${provider}/${item.type}/${item.id}` : "";
  const [, redraw] = useState(0);
  useEffect(() => {
    if (!key || !CLOUD || kept.has(key)) return undefined;
    let on = true;
    api("GET", `/api/music/${key}`)
      .then((data) => (kept.set(key, data || {}), on && redraw((n) => n + 1)))
      .catch(() => {}); // sem prévia, fica o ícone
    return () => {
      on = false;
    };
  }, [key]);
  const now = kept.get(key) || {};
  const own = provider === "youtube" && item?.type === "video" ? `https://i.ytimg.com/vi/${item.id}/mqdefault.jpg` : undefined;
  return { ...now, image: now.image || own };
}
