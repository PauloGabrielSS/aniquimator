import { useLayoutEffect, useSyncExternalStore } from "react";

// O aviso de crise e a ilha de preparo dividem o pé da tela: com as duas ao
// mesmo tempo, a crise entra na ilha e o aviso solto some.
let state = { crisis: null, prep: 0 }; // crisis: { down, cur, max }
const subs = new Set();
const set = (next) => {
  state = { ...state, ...next };
  subs.forEach((f) => f());
};
const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
export const useIslands = () => useSyncExternalStore(subscribe, () => state);

/** O aviso de crise da ficha conta à ilha os PV (nulo fora de crise). */
export function useCrisisNotice(on, down, cur, max) {
  useLayoutEffect(() => {
    if (!on) return undefined;
    set({ crisis: { down, cur, max } });
    return () => set({ crisis: null });
  }, [on, down, cur, max]);
}
/** A ilha de preparo avisa que está aberta. */
export function usePrepOpen(open) {
  useLayoutEffect(() => {
    if (!open) return undefined;
    set({ prep: state.prep + 1 });
    return () => set({ prep: state.prep - 1 });
  }, [open]);
}
