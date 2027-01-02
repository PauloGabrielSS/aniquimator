import { useLayoutEffect, useSyncExternalStore } from "react";

// Visual beta da ficha ("Edição de luxo"): `sheetPrefs.luxo`. Enquanto a ficha está
// aberta, o <html> leva `data-look="luxo"`, e o CSS fica em src/styles/luxo.css.
const subs = new Set();
const current = () => document.documentElement.dataset.look || "";

/** A fonte dos títulos desse visual só é baixada por quem o usa. */
function loadCinzel() {
  if (document.getElementById("aq-font-cinzel")) return;
  const link = document.createElement("link");
  link.id = "aq-font-cinzel";
  link.rel = "stylesheet";
  link.href = "https://fonts.googleapis.com/css2?family=Cinzel:wght@500;600;700&display=swap";
  document.head.append(link);
}

/** Liga o visual enquanto a tela estiver montada. */
export function useLook(look) {
  useLayoutEffect(() => {
    if (!look) return undefined;
    if (look === "luxo") loadCinzel();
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
