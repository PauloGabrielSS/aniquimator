import { useCallback, useSyncExternalStore } from "react";

// "Gastar PM/PI/PV" vale para a ficha toda: desligar numa aba desliga em todas. Fica só na memória, por ficha:
// ao reabrir a página, tudo volta a gastar.
const off = new Set();
const listeners = new Set();
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));

/** [gasta?, mudar] do recurso (`mp`, `ip` ou `hp`) nesta ficha. */
export function useSpend(sheetId, kind) {
  const key = `${sheetId}:${kind}`;
  const on = useSyncExternalStore(subscribe, () => !off.has(key));
  const set = useCallback(
    (v) => {
      if (v) off.delete(key);
      else off.add(key);
      listeners.forEach((fn) => fn());
    },
    [key]
  );
  return [on, set];
}
