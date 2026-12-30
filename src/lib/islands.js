import { useLayoutEffect, useSyncExternalStore } from "react";

// A ilha de situação da ficha (crise e combate) e a ilha de preparo dividem o pé
// da tela: com as duas ao mesmo tempo, a situação vira a faixa de cima do preparo.
// crisis: { down, cur, max }; fight: { id, round, text, mine }
let state = { crisis: null, fight: null, prep: 0 };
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

/** A ficha conta a crise ou o combate às outras ilhas (nulo = fora disso). */
export function useIslandNotice(key, value) {
  const print = JSON.stringify(value);
  useLayoutEffect(() => {
    if (!value) return undefined;
    set({ [key]: value });
    return () => set({ [key]: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, print]);
}
/** A ilha de preparo avisa que está aberta. */
export function usePrepOpen(open) {
  useLayoutEffect(() => {
    if (!open) return undefined;
    set({ prep: state.prep + 1 });
    return () => set({ prep: state.prep - 1 });
  }, [open]);
}
