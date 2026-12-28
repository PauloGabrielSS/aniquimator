// Título e capa de uma música, playlist ou álbum, pelo serviço público de prévia (oEmbed) do
// Spotify e do YouTube. O endereço é montado por nós a partir do tipo e do id já conferidos, e
// a resposta fica só em memória: nada vai ao banco.
import { musicOf } from "./groups.js";

const DAY = 86_400_000;
const PAGE = {
  spotify: ({ type, id }) => `https://open.spotify.com/${type}/${id}`,
  youtube: ({ type, id }) => (type === "video" ? `https://www.youtube.com/watch?v=${id}` : `https://www.youtube.com/playlist?list=${id}`),
};
const OEMBED = { spotify: "https://open.spotify.com/oembed?url=", youtube: "https://www.youtube.com/oembed?format=json&url=" };
const HOSTS = { spotify: /(^|\.)(scdn\.co|spotifycdn\.com)$/, youtube: /(^|\.)ytimg\.com$/ };

/** Só imagens https dos servidores deles. */
function image(provider, value) {
  try {
    const u = new URL(String(value));
    if (u.protocol !== "https:" || !HOSTS[provider].test(u.hostname)) return undefined;
    return provider === "youtube" ? u.href.replace("/hqdefault.jpg", "/mqdefault.jpg") : u.href; // mq já vem em 16:9, sem as faixas pretas
  } catch {
    return undefined;
  }
}

export function createMusicPreview({ fetchImpl = fetch, now = () => Date.now(), max = 500 } = {}) {
  const cache = new Map(); // "youtube:video:id" -> { until, value }
  /** { title?, by?, image? } ou null quando o item não é válido. */
  return async function preview(provider, type, id) {
    const item = PAGE[provider] && musicOf(...(provider === "spotify" ? [{ type, id }, null] : [null, { type, id }]))?.[provider];
    if (!item) return null;
    const key = `${provider}:${type}:${id}`;
    const kept = cache.get(key);
    if (kept && kept.until > now()) return kept.value;
    let value = {};
    let ttl = 600_000; // sem resposta: tenta de novo em 10 minutos
    try {
      const r = await fetchImpl(OEMBED[provider] + encodeURIComponent(PAGE[provider](item)), { signal: AbortSignal.timeout(6000) });
      const data = r.ok ? await r.json() : null;
      if (data) {
        value = { title: String(data.title || "").slice(0, 200) || undefined, by: String(data.author_name || "").slice(0, 100) || undefined, image: image(provider, data.thumbnail_url) };
        ttl = DAY;
      }
    } catch {
      /* fica sem prévia */
    }
    cache.delete(key);
    cache.set(key, { until: now() + ttl, value });
    if (cache.size > max) cache.delete(cache.keys().next().value);
    return value;
  };
}
