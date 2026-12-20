// Substituto de "react-firebase-hooks/auth".

import { useEffect, useState } from "react";
import { VIEWER, usePlayerView } from "./playerView";
import { getCurrentUser, onAuthStateChanged } from "./auth";

const viewer = { uid: VIEWER };

export function useAuthState(auth) {
  const view = usePlayerView();
  const [user, setUser] = useState(getCurrentUser());
  useEffect(() => onAuthStateChanged(auth, (u) => setUser(u ? { ...u } : null)), [auth]);
  return [view ? viewer : user, false, undefined];
}

export const useIdToken = useAuthState;
