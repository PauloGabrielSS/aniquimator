// Modo de armazenamento, definido no build:
// - Com VITE_API_URL: nuvem (Postgres no Render) + login com Google.
// - Sem VITE_API_URL: tudo local no navegador (SQLite), sem login.

function normalizeUrl(value) {
  const v = String(value || "").trim().replace(/\/+$/, "");
  if (!v) return "";
  return /^https?:\/\//.test(v) ? v : `https://${v}`;
}

export const API_URL = normalizeUrl(import.meta.env.VITE_API_URL);
export const GOOGLE_CLIENT_ID = String(import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();
export const CLOUD = Boolean(API_URL);
