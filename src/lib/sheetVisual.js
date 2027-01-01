import { useEffect, useState } from "react";

// Visual da ficha: "classic" (na tela, "Clássico": Personagem/Combate e abas de edição) ou "tabs" ("Moderno":
// Principal, Habilidades e Feitiços, Equipamentos, Informações e Notas, com cadeado).
// Vale para a pessoa, em todas as fichas que ela abrir; sincroniza com a conta (prefsSync).
const KEY = "aniq.sheetVisual";
const EVT = "aniq.sheetVisual";

export function getSheetVisual() {
  try {
    return localStorage.getItem(KEY) === "tabs" ? "tabs" : "classic";
  } catch {
    return "classic";
  }
}

export function setSheetVisual(v) {
  try {
    localStorage.setItem(KEY, v === "tabs" ? "tabs" : "classic");
  } catch {
    /* vale só até fechar a página */
  }
  window.dispatchEvent(new Event(EVT));
}

export function useSheetVisual() {
  const [v, setV] = useState(getSheetVisual);
  useEffect(() => {
    const on = () => setV(getSheetVisual());
    window.addEventListener(EVT, on);
    window.addEventListener("storage", on);
    return () => {
      window.removeEventListener(EVT, on);
      window.removeEventListener("storage", on);
    };
  }, []);
  return [v, setSheetVisual];
}
