// Substituto local de "firebase/auth". Sem login: existe um único usuário
// local, sempre conectado. Todas as fichas pertencem a ele, o que permite
// trocar bancos entre pessoas do grupo sem conflito de dono.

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
  isAnonymous: false,
  providerData: [],
  getIdToken: async () => "local",
};

const authInstance = { currentUser: localUser, local: true };
const listeners = new Set();

export function getLocalUser() {
  return localUser;
}

export function setLocalUserName(name) {
  const clean = (name || "").trim() || "Jogador";
  localUser.displayName = clean;
  try {
    localStorage.setItem(NAME_KEY, clean);
  } catch (e) {
    /* opcional */
  }
  listeners.forEach((fn) => fn(localUser));
}

export function getAuth() {
  return authInstance;
}

export function onAuthStateChanged(_auth, next) {
  listeners.add(next);
  queueMicrotask(() => next(localUser));
  return () => listeners.delete(next);
}

export function onIdTokenChanged(auth, next) {
  return onAuthStateChanged(auth, next);
}

export async function signInWithPopup() {
  return { user: localUser };
}
export const signInWithRedirect = signInWithPopup;
export const signInAnonymously = signInWithPopup;

export async function signOut() {
  // Não há conta para sair; o usuário local continua ativo.
  return undefined;
}

export class GoogleAuthProvider {
  setCustomParameters() {}
  addScope() {}
}

// Exportados só porque alguns arquivos TypeScript importam estes tipos.
export class User {}
export class UserCredential {}
