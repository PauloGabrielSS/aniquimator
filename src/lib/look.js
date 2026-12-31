import { useLayoutEffect, useSyncExternalStore } from "react";

// Visual beta da ficha ("Edição de luxo"): `sheetPrefs.luxo`. Enquanto a ficha está
// aberta, o <html> leva `data-look="luxo"`, e o CSS fica em src/styles/luxo.css.
const subs = new Set();
const current = () => document.documentElement.dataset.look || "";

/** Liga o visual enquanto a tela estiver montada. */
export function useLook(look) {
  useLayoutEffect(() => {
    if (!look) return undefined;
    document.documentElement.dataset.look = look;
    subs.forEach((f) => f());
    return () => {
      delete document.documentElement.dataset.look;
      subs.forEach((f) => f());
    };
  }, [look]);
}

const subscribe = (f) => {
  subs.add(f);
  return () => subs.delete(f);
};
/** As partes com fundo de capa são sempre escuras: com o visual ligado, levam a classe `dark`. */
export const useLuxo = () => useSyncExternalStore(subscribe, current) === "luxo";
