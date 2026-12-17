import { useEffect, useState } from "react";
import { desktop, type DesktopState } from "./desktop";

/** Preferências, Discord e atualização do app, ao vivo. */
export function useDesktopState() {
  const [state, setState] = useState<DesktopState | null>(null);
  useEffect(() => {
    if (!desktop) return undefined;
    desktop.getState().then((s) => s && setState(s));
    return desktop.onState(setState);
  }, []);
  return [state, setState] as const;
}
