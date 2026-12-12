// Modo de armazenamento, definido no build:
// - Com VITE_API_URL: nuvem (Postgres no Neon) + login (Google ou e-mail e senha) pelo Neon Auth.
// - Sem VITE_API_URL: tudo local no navegador (SQLite), sem login.

function normalizeUrl(value) {
  const v = String(value || "").trim().replace(/\/+$/, "");
  if (!v) return "";
  return /^https?:\/\//.test(v) ? v : `https://${v}`;
}

export const API_URL = normalizeUrl(import.meta.env.VITE_API_URL);
export const NEON_AUTH_URL = String(import.meta.env.VITE_NEON_AUTH_URL || "").trim().replace(/\/+$/, "");
export const CLOUD = Boolean(API_URL);
