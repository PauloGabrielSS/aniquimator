// Sessão de login (modo nuvem) e chamadas autenticadas à API.

import { API_URL } from "./config";

const KEY = "aniquimator.session";
const listeners = new Set();

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

let session = load(); // { token, user }

export function getSession() {
  return session;
}

export function onSessionChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setSession(next) {
  session = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch (e) {
    /* opcional */
  }
  listeners.forEach((fn) => fn(session));
}

export class ApiError extends Error {
  constructor(status, message, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

// Endereços que só podem ser lidos agora ("Ver como jogador").
let readOnly = null; // { prefix, message }
export function blockWrites(prefix, message) {
  const mine = { prefix, message };
  readOnly = mine;
  return () => {
    if (readOnly === mine) readOnly = null;
  };
}

// status 0 = sem resposta (sem internet ou servidor acordando)
export async function api(method, path, body, { auth = true, timeoutMs = 90000, keepalive = false } = {}) {
  if (readOnly && method !== "GET" && `${path}/`.startsWith(`${readOnly.prefix}/`)) throw new ApiError(403, readOnly.message);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(auth && session ? { Authorization: `Bearer ${session.token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
      keepalive,
    });
  } catch (e) {
    throw new ApiError(0, "Sem conexão com o servidor.");
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    /* resposta sem corpo */
  }
  if (!res.ok) {
    if (res.status === 401 && auth) setSession(null); // sessão expirou: volta ao login
    throw new ApiError(res.status, data?.error || `Erro ${res.status}`, data);
  }
  return data;
}

// Troca o token do Neon Auth por uma sessão do Aniquimator (30 dias).
export async function loginWithNeonToken(token) {
  const data = await api("POST", "/api/auth/neon", { token }, { auth: false });
  setSession({ token: data.token, user: data.user });
  return data.user;
}

/** Pede o código que leva este login para o app de computador. */
export const desktopLoginCode = async (challenge) => (await api("POST", "/api/auth/desktop", { challenge })).code;

/** No app: troca o código trazido pelo navegador por uma sessão. */
export async function loginWithDesktopCode({ code, verifier }) {
  const data = await api("POST", "/api/auth/desktop/finish", { code, verifier }, { auth: false });
  setSession({ token: data.token, user: data.user });
  return data.user;
}

// Atualiza o nome/foto guardados na sessão (sem precisar entrar de novo).
export function patchSessionUser(patch) {
  if (!session) return;
  setSession({ ...session, user: { ...session.user, ...patch } });
}

export function logout() {
  setSession(null);
}
