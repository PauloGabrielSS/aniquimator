// Link público da ficha (só leitura). Só no modo nuvem.
import { CLOUD } from "./config";
import { api } from "./session";

export const SHARES_AVAILABLE = CLOUD;
const path = (id) => `/api/share/${encodeURIComponent(id)}`;
export const shareToken = (charId) => api("GET", path(charId)).then((r) => r.token || null);
export const createShare = (charId) => api("POST", path(charId), {}).then((r) => r.token);
export const revokeShare = (charId) => api("DELETE", path(charId));
/** Endereço que abre a ficha sem login. */
export const shareUrl = (token) => `${window.location.origin}${window.location.pathname}#/ficha/${token}`;
/** Ficha de quem tem o link (sem login). */
export const readPublicSheet = (token) => api("GET", `/api/public/sheet/${encodeURIComponent(token)}`, undefined, { auth: false, timeoutMs: 30000 }).then((r) => r.sheet);
