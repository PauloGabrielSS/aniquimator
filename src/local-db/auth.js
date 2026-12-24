// Substituto de "firebase/auth".
//
// Modo nuvem: o usuário é quem entrou com a conta Google (veja session.js).
// Modo local: um único usuário local, sempre conectado.

import { CLOUD } from "./config";
import { getSession, onSessionChange, logout } from "./session";
import { getNeonAuth } from "./neon-auth";

export const LOCAL_UID = "local-user";
const NAME_KEY = "aniquimator.playerName";

function readName() {
  try {
    return localStorage.getItem(NAME_KEY) || "Jogador";
  } catch (e) {
    return "Jogador";
  }
}

const localUser = {
  uid: LOCAL_UID,
  displayName: readName(),
  email: "",
  photoURL: null,
};

function toUser(session) {
  if (!session) return null;
  const u = session.user;
  return {
    uid: u.uid,
    displayName: u.name || u.email,
    email: u.email,
    photoURL: u.picture || null,
  };
}

export function getCurrentUser() {
  return CLOUD ? toUser(getSession()) : localUser;
}

// Mantido pelo nome antigo.
export const getLocalUser = getCurrentUser;

const authInstance = {
  get currentUser() {
    return getCurrentUser();
  },
};

const listeners = new Set();
onSessionChange(() => listeners.forEach((fn) => fn(getCurrentUser())));

export function setLocalUserName(name) {
  const clean = (name || "").trim() || "Jogador";
  localUser.displayName = clean;
  try {
    localStorage.setItem(NAME_KEY, clean);
  } catch (e) {
    /* opcional */
  }
  listeners.forEach((fn) => fn(getCurrentUser()));
}

export function getAuth() {
  return authInstance;
}

export function onAuthStateChanged(_auth, next) {
  listeners.add(next);
  queueMicrotask(() => next(getCurrentUser()));
  return () => listeners.delete(next);
}

export function onIdTokenChanged(auth, next) {
  return onAuthStateChanged(auth, next);
}

// O login de verdade acontece na tela de entrada (LoginGate).
export async function signInWithPopup() {
  const user = getCurrentUser();
  if (!user) throw new Error("Entre pela tela de entrada do Aniquimator.");
  return { user };
}
export const signInWithRedirect = signInWithPopup;

export async function signOut({ keep = false } = {}) {
  if (!CLOUD) return;
  try {
    await getNeonAuth().signOut(); // senão a tela de entrada entraria de novo sozinha
  } catch (e) {
    /* sem conexão: sai só deste aparelho */
  }
  logout({ keep });
}

/** Volta à tela de entrada para entrar com outra conta; a atual fica salva para trocar depois. */
export const addAccount = () => signOut({ keep: true });

export class GoogleAuthProvider {
  setCustomParameters() {}
  addScope() {}
}

// Exportados só porque alguns arquivos TypeScript importam estes tipos.
export class User {}
export class UserCredential {}
