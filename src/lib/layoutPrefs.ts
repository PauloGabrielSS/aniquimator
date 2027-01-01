import { useSyncExternalStore } from "react";

/**
 * Ajustes de leitura, em Configurações > Acessibilidade: a fonte do texto e as cores de PV, PM e PI.
 * Ficam no localStorage (e vão para a conta pelo prefsSync) e viram variáveis no <html>:
 * --aq-font-body, --aq-hp, --aq-mp e --aq-ip. Títulos, cantos, espaçamento e cards são iguais para todos.
 */
export type FontChoice = { id: string; name: string; hint: string; family: string; google?: string };

export const READING_FONTS: FontChoice[] = [
  { id: "", name: "Padrão", hint: "Inter", family: "" },
  { id: "atkinson", name: "Legível", hint: "Atkinson Hyperlegible", family: '"Atkinson Hyperlegible", "Inter", sans-serif', google: "Atkinson+Hyperlegible:wght@400;700" },
  { id: "lexend", name: "Leitura fácil", hint: "Lexend", family: '"Lexend", "Inter", sans-serif', google: "Lexend:wght@400;500;600;700" },
];

/** Cores de PV, PM e PI (vazio = as de sempre). Viram --aq-hp, --aq-mp e --aq-ip no <html>. */
export const RESOURCE_COLORS = [
  { key: "hpColor", label: "PV", def: "#e11d48", css: "--aq-hp" },
  { key: "mpColor", label: "PM", def: "#0284c7", css: "--aq-mp" },
  { key: "ipColor", label: "PI", def: "#059669", css: "--aq-ip" },
] as const;

export type LayoutKey = "bodyFont" | "hpColor" | "mpColor" | "ipColor";
const STORE: Record<LayoutKey, string> = {
  bodyFont: "aniq.fontBody",
  hpColor: "aniq.color.hp",
  mpColor: "aniq.color.mp",
  ipColor: "aniq.color.ip",
};
const read = (k: LayoutKey) => {
  try {
    return localStorage.getItem(STORE[k]) || "";
  } catch {
    return "";
  }
};
const clean = (k: LayoutKey) => (k === "bodyFont" && !READING_FONTS.some((f) => f.id === read(k)) ? "" : read(k)); // fonte que saiu da lista: a padrão
const state = Object.fromEntries((Object.keys(STORE) as LayoutKey[]).map((k) => [k, clean(k)])) as Record<LayoutKey, string>;
const listeners = new Set<() => void>();
let snapshot = { ...state };

/** Carrega do Google Fonts (como as outras fontes do site) só a família escolhida. */
function loadFont(f?: FontChoice) {
  if (!f?.google || typeof document === "undefined") return;
  const id = `aq-font-${f.id}`;
  if (document.getElementById(id)) return;
  const link = document.createElement("link");
  link.id = id;
  link.rel = "stylesheet";
  link.href = `https://fonts.googleapis.com/css2?family=${f.google}&display=swap`;
  document.head.appendChild(link);
}

function apply() {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  const body = READING_FONTS.find((f) => f.id === state.bodyFont);
  loadFont(body);
  if (body?.family) root.style.setProperty("--aq-font-body", body.family);
  else root.style.removeProperty("--aq-font-body");
  for (const r of RESOURCE_COLORS) {
    const v = state[r.key];
    if (/^#[0-9a-f]{6}$/i.test(v)) root.style.setProperty(r.css, v);
    else root.style.removeProperty(r.css);
  }
}

export const layoutPref = (k: LayoutKey) => state[k];
export function setLayoutPrefs(next: Partial<Record<LayoutKey, string>>) {
  for (const [k, v] of Object.entries(next) as [LayoutKey, string][]) {
    state[k] = v || "";
    try {
      if (v) localStorage.setItem(STORE[k], v);
      else localStorage.removeItem(STORE[k]);
    } catch {
      /* vale só até fechar a página */
    }
  }
  snapshot = { ...state };
  apply();
  listeners.forEach((fn) => fn());
}
export const setLayoutPref = (k: LayoutKey, v: string) => setLayoutPrefs({ [k]: v });
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useLayoutPrefs = () => useSyncExternalStore(subscribe, () => snapshot);

apply();
