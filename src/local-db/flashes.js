// "Mostrar à mesa" de uma habilidade. A API guarda o cartão por 45 s e o manda de
// carona em /api/changes; aqui cada cartão vira um aviso uma vez por aparelho.

import { CLOUD } from "./config";
import { api } from "./session";

const KEY = "aniq.flashSeen";
const listeners = new Set();
let seen = new Set();
try {
  seen = new Set(JSON.parse(sessionStorage.getItem(KEY) || "[]"));
} catch {
  /* sem armazenamento: só nesta página */
}

/** Lista vinda das consultas periódicas: [{ id, groupId, at, card }]. */
export function noteFlashes(list) {
  if (!CLOUD || !Array.isArray(list)) return;
  const fresh = list.filter((f) => f?.id && !seen.has(f.id));
  if (!fresh.length) return;
  fresh.forEach((f) => seen.add(f.id));
  try {
    sessionStorage.setItem(KEY, JSON.stringify([...seen].slice(-50)));
  } catch {
    /* vale até fechar */
  }
  fresh.forEach((f) => listeners.forEach((fn) => fn(f)));
}

/** A própria reação aparece na hora neste aparelho (a API não devolve o cartão a quem mandou). */
export const echoFlash = (card) => listeners.forEach((fn) => fn({ id: `eu${Date.now().toString(36)}`, card }));

export const onFlash = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

/** Manda o cartão para a mesa (todos menos você recebem o aviso). */
export const showToTable = (groupId, card) => api("POST", `/api/groups/${encodeURIComponent(groupId)}/flash`, card);
