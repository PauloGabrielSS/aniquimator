// Modo de armazenamento.
// - O build com VITE_API_URL oferece a nuvem (Postgres no Neon) com login
//   (Google ou e-mail e senha, pelo Neon Auth).
// - Mesmo assim, cada pessoa pode escolher usar SEM conta: aí tudo fica só no
//   navegador (SQLite local), como no build sem VITE_API_URL.
//   A escolha fica guardada neste aparelho; trocar recarrega a página.

function normalizeUrl(value) {
  const v = String(value || "").trim().replace(/\/+$/, "");
  if (!v) return "";
  const url = /^https?:\/\//.test(v) ? v : `https://${v}`;
  // Nome interno de serviço do Render (ex.: "aniquimator-api") não funciona no
  // navegador: completa com o domínio público.
  return url.replace(/^(https?:\/\/)([a-z0-9-]+)(?=[:/]|$)/i, (m, proto, host) =>
    host === "localhost" ? m : `${proto}${host}.onrender.com`
  );
}

const GUEST_KEY = "aniquimator.guest";
const WAS_GUEST_KEY = "aniquimator.wasGuest";

/** Este navegador já foi usado sem conta (pode ter fichas locais). */
export function wasGuestHere() {
  try {
    return localStorage.getItem(WAS_GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

function readGuest() {
  try {
    return localStorage.getItem(GUEST_KEY) === "1";
  } catch {
    return false;
  }
}

export const API_URL = normalizeUrl(import.meta.env.VITE_API_URL);
// Ligado só depois de cadastrar o Discord no Neon Auth (Settings > Auth).
export const DISCORD_LOGIN = import.meta.env.VITE_DISCORD_LOGIN === "1";
export const NEON_AUTH_URL = String(import.meta.env.VITE_NEON_AUTH_URL || "").trim().replace(/\/+$/, "");

/** O site tem servidor (dá para entrar com conta). */
export const CLOUD_AVAILABLE = Boolean(API_URL);
/** A pessoa escolheu usar sem conta, só neste navegador. */
export const GUEST = CLOUD_AVAILABLE && readGuest();
/** Dados na nuvem nesta sessão. */
export const CLOUD = CLOUD_AVAILABLE && !GUEST;

/** Liga/desliga o modo sem conta e recarrega o app no modo novo. */
export function setGuestMode(on) {
  try {
    if (on) {
      localStorage.setItem(GUEST_KEY, "1");
      localStorage.setItem(WAS_GUEST_KEY, "1");
    }
    else localStorage.removeItem(GUEST_KEY);
  } catch {
    /* sem armazenamento: não há como lembrar a escolha */
  }
  window.location.reload();
}
