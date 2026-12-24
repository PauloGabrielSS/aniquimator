// Sessão de login (modo nuvem) e chamadas autenticadas à API.

import { API_URL } from "./config";
import { noteFail, noteOk } from "./connection";
import { dropCopies, getCopy, putCopy } from "./offline-store";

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

/* ---------- Contas salvas neste aparelho (para trocar sem entrar de novo) ---------- */

const ACCOUNTS_KEY = "aniquimator.accounts";
export const MAX_ACCOUNTS = 5;
const accountListeners = new Set();

function readAccounts() {
  try {
    const list = JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]");
    return Array.isArray(list) ? list.filter((a) => a?.token && a?.user?.uid) : [];
  } catch (e) {
    return [];
  }
}

function writeAccounts(list) {
  try {
    if (list.length) localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list.slice(0, MAX_ACCOUNTS)));
    else localStorage.removeItem(ACCOUNTS_KEY);
  } catch (e) {
    /* opcional */
  }
  accountListeners.forEach((fn) => fn());
}

/** A conta atual vai para o começo da lista (a mais recente). */
function remember(s) {
  writeAccounts([{ token: s.token, user: s.user }, ...readAccounts().filter((a) => a.user.uid !== s.user.uid)]);
}

function forget(uid) {
  writeAccounts(readAccounts().filter((a) => a.user.uid !== uid));
}

if (session) remember(session); // quem já estava logado antes desta versão

/** As outras contas salvas neste aparelho (só nome, e-mail e foto; o token fica aqui). */
export function savedAccounts() {
  return readAccounts()
    .filter((a) => a.user.uid !== session?.user?.uid)
    .map((a) => a.user);
}

export function onAccountsChange(fn) {
  accountListeners.add(fn);
  return () => accountListeners.delete(fn);
}

/** Tira uma conta salva deste aparelho (não sai dela em outros lugares). */
export const forgetAccount = (uid) => forget(uid);

/**
 * Passa a usar outra conta salva. Recarrega a página para nada da conta
 * anterior ficar na memória. Antes, espere as alterações chegarem ao servidor.
 */
export function switchAccount(uid) {
  const acc = readAccounts().find((a) => a.user.uid === uid);
  if (!acc) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(acc));
  } catch (e) {
    return false;
  }
  window.location.reload();
  return true;
}

export function getSession() {
  return session;
}

export function onSessionChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function setSession(next, { keep = false } = {}) {
  const was = session;
  session = next;
  if (next) remember(next);
  else if (was && !keep) forget(was.user.uid); // saiu ou a sessão venceu: some da lista
  if (!next) {
    // Saiu da conta: nada dela fica neste aparelho.
    lastKept.clear();
    dropCopies("get|");
  }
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

// Leituras que também ficam guardadas no aparelho e valem quando não há resposta.
// Nada que mude a cada instante (mesa, combate, chat): uma cópia velha enganaria.
const KEPT = /^\/api\/groups(\/[^/?]+\/(classes|journal))?$/;
const keptKey = (path) => `get|${session?.user?.uid}|${path}`;
const lastKept = new Map(); // chave -> última resposta guardada
let missed = false;

/** Alguma leitura guardada falhou desde a última vez? (zera ao perguntar) */
export function takeMissed() {
  const was = missed;
  missed = false;
  return was;
}

/** O servidor não respondeu: sem internet, ou a API do plano gratuito acordando. */
export const noReply = (e) => [0, 502, 503, 504].includes(e?.status);

export async function api(method, path, body, opts) {
  const kept = method === "GET" && session && opts?.auth !== false && KEPT.test(path) ? keptKey(path) : null;
  try {
    const data = await send(method, path, body, opts);
    if (kept) {
      const json = JSON.stringify(data);
      if (lastKept.get(kept) !== json) {
        lastKept.set(kept, json);
        putCopy(kept, json);
      }
    }
    return data;
  } catch (e) {
    if (!kept || !noReply(e)) throw e;
    missed = true;
    const copy = await getCopy(kept);
    if (!copy) throw e;
    return JSON.parse(copy);
  }
}

// status 0 = sem resposta (sem internet ou servidor acordando)
async function send(method, path, body, { auth = true, timeoutMs = 90000, keepalive = false } = {}) {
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
    if (document.visibilityState !== "hidden") noteFail();
    throw new ApiError(0, "Sem conexão com o servidor.");
  } finally {
    clearTimeout(timer);
  }
  if (noReply(res)) noteFail();
  else noteOk();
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

/** `keep`: a conta continua salva para voltar depois (ao adicionar outra). */
export function logout({ keep = false } = {}) {
  setSession(null, { keep });
}
