// Substituto de "react-firebase-hooks/auth".

import { useEffect, useState } from "react";
import { getCurrentUser, onAuthStateChanged } from "./auth";

export function useAuthState(auth) {
  const [user, setUser] = useState(getCurrentUser());
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u ? { ...u } : null)), [auth]);
  return [user, false, undefined];
}

export const useIdToken = useAuthState;
