import { useSyncExternalStore } from "react";

/** A tela atende à consulta? Ex.: useMedia("(max-width: 899px)"). */
export function useMedia(q) {
  return useSyncExternalStore(
    (fn) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", fn);
      return () => m.removeEventListener("change", fn);
    },
    () => window.matchMedia(q).matches,
    () => false
  );
}
