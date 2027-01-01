import { useEffect, useRef, useSyncExternalStore } from "react";

// Pedido da busca da ficha para uma aba: abrir ou preparar algo nela. A aba pode ainda nem estar na tela: o pedido
// espera ela montar, por pouco tempo.
let pending = null;
const listeners = new Set();
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
const WAIT = 4000;

/** `jump`: { kind, act?, ... }. Quem atende é o `useSheetJump` do mesmo `kind`. */
export function jumpTo(jump) {
  pending = { ...jump, at: Date.now() };
  listeners.forEach((fn) => fn());
}

export function useSheetJump(kind, run) {
  const now = useSyncExternalStore(subscribe, () => pending);
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    if (!now || now !== pending || now.kind !== kind) return;
    pending = null;
    if (Date.now() - now.at < WAIT) latest.current(now);
  }, [now, kind]);
}
