// Link público da ficha (só leitura). Só no modo nuvem.
import { API_URL, CLOUD } from "./config";
import { api } from "./session";

export const SHARES_AVAILABLE = CLOUD;
const path = (id) => `/api/share/${encodeURIComponent(id)}`;
export const shareToken = (charId) => api("GET", path(charId)).then((r) => r.token || null);
export const createShare = (charId) => api("POST", path(charId), {}).then((r) => r.token);
export const revokeShare = (charId) => api("DELETE", path(charId));
/** Endereço que abre a ficha sem login. */
// Pela API (/s/), para o Discord e o WhatsApp mostrarem nome, nível e retrato; ela leva ao site.
export const shareUrl = (token) => (API_URL ? `${API_URL}/s/${token}` : `${window.location.origin}${window.location.pathname}#/ficha/${token}`);
/** Ficha de quem tem o link (sem login). */
export const readPublicSheet = (token) => api("GET", `/api/public/sheet/${encodeURIComponent(token)}`, undefined, { auth: false, timeoutMs: 30000 }).then((r) => r.sheet);

/* ---------- Link de espectador da mesa (o mestre cria) ---------- */
const watchPath = (gid) => `/api/groups/${encodeURIComponent(gid)}/watch`;
export const watchToken = (gid) => api("GET", watchPath(gid)).then((r) => r.token || null);
export const createWatch = (gid) => api("POST", watchPath(gid), {}).then((r) => r.token);
export const revokeWatch = (gid) => api("DELETE", watchPath(gid));
export const watchUrl = (token) => (API_URL ? `${API_URL}/w/${token}` : `${window.location.origin}${window.location.pathname}#/assistir/${token}`);
/** Combate da mesa para quem tem o link (sem login). `v`: versão já mostrada. */
export const readWatch = (token, v) => api("GET", `/api/public/watch/${encodeURIComponent(token)}${v ? `?v=${v}` : ""}`, undefined, { auth: false, timeoutMs: 30000 });
