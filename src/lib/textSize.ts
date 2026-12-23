// Tamanho do texto do site (Configurações → Idioma e acessibilidade). Muda o
// tamanho da fonte da página: o Tailwind e o MUI medem em rem, então tudo acompanha.
import { useSyncExternalStore } from "react";

export const TEXT_SIZES = [
  { id: 90, label: "Menor" },
  { id: 100, label: "Normal" },
  { id: 112, label: "Maior" },
  { id: 125, label: "Bem maior" },
] as const;
const KEY = "aniq:textSize";
const listeners = new Set<() => void>();
let size = 100;
try {
  const saved = Number(localStorage.getItem(KEY));
  if (TEXT_SIZES.some((t) => t.id === saved)) size = saved;
} catch {
  /* sem armazenamento: normal */
}
const apply = () => {
  const root = document.documentElement;
  root.style.fontSize = size === 100 ? "" : `${size}%`;
  // Texto maior: nomes quebram em até duas linhas em vez de cortar (.aq-unclip no CSS).
  if (size > 100) root.dataset.textBig = "";
  else delete root.dataset.textBig;
};
apply();

export function setTextSize(next: number) {
  size = next;
  try {
    localStorage.setItem(KEY, String(next));
  } catch {
    /* vale só até fechar a página */
  }
  apply();
  listeners.forEach((fn) => fn());
}
export const useTextSize = () =>
  useSyncExternalStore(
    (fn) => (listeners.add(fn), () => void listeners.delete(fn)),
    () => size
  );
