// Substituto local de "react-firebase-hooks/auth".

import { useEffect, useState } from "react";
import { getLocalUser, onAuthStateChanged } from "./auth";

export function useAuthState(auth) {
  const [user, setUser] = useState(getLocalUser());
  useEffect(() => onAuthStateChanged(auth, (u) => setUser({ ...u })), [auth]);
  return [user, false, undefined];
}

export const useIdToken = useAuthState;

export function useSignInWithGoogle() {
  return [async () => ({ user: getLocalUser() }), { user: getLocalUser() }, false, undefined];
}

export function useSignOut() {
  return [async () => true, false, undefined];
}
