import { useSyncExternalStore } from "react";

/**
 * Estilo do site além das cores: fontes, cantos, espaçamento e transparência dos cards.
 * Fica no localStorage (e vai para a conta pelo prefsSync) e vira variáveis e atributos no <html>:
 * --aq-font-title / --aq-font-body, data-radius, data-density, data-cards (regras em styles/tailwind.css).
 */
export type FontChoice = { id: string; name: string; hint: string; family: string; google?: string };

export const TITLE_FONTS: FontChoice[] = [
  { id: "", name: "Padrão", hint: "A do site", family: "" },
  { id: "cinzel", name: "Épica", hint: "Cinzel", family: '"Cinzel", Georgia, serif' },
  { id: "uncial", name: "Medieval", hint: "Uncial Antiqua", family: '"Uncial Antiqua", "Cinzel", serif' },
  { id: "cormorant", name: "Elegante", hint: "Cormorant Garamond", family: '"Cormorant Garamond", Georgia, serif', google: "Cormorant+Garamond:wght@500;600;700" },
  { id: "antonio", name: "Condensada", hint: "Antonio", family: '"Antonio", "Inter", sans-serif' },
  { id: "orbitron", name: "Tecno", hint: "Orbitron", family: '"Orbitron", "Inter", sans-serif', google: "Orbitron:wght@500;600;700" },
  { id: "pixel", name: "Pixel", hint: "Press Start 2P", family: '"Press Start 2P", monospace' },
];

export const BODY_FONTS: FontChoice[] = [
  { id: "", name: "Padrão", hint: "Inter", family: "" },
  { id: "atkinson", name: "Legível", hint: "Atkinson Hyperlegible", family: '"Atkinson Hyperlegible", "Inter", sans-serif', google: "Atkinson+Hyperlegible:wght@400;700" },
  { id: "lexend", name: "Leitura fácil", hint: "Lexend", family: '"Lexend", "Inter", sans-serif', google: "Lexend:wght@400;500;600;700" },
  { id: "nunito", name: "Arredondada", hint: "Nunito", family: '"Nunito", "Inter", sans-serif', google: "Nunito:wght@400;500;600;700" },
  { id: "crimson", name: "Serifada", hint: "Crimson Pro", family: '"Crimson Pro", Georgia, serif', google: "Crimson+Pro:wght@400;500;600;700" },
  { id: "lora", name: "Clássica", hint: "Lora", family: '"Lora", Georgia, serif', google: "Lora:wght@400;500;600;700" },
  { id: "rajdhani", name: "Tecno", hint: "Rajdhani", family: '"Rajdhani", "Inter", sans-serif', google: "Rajdhani:wght@400;500;600;700" },
];

export const RADII = [
  { id: "sharp", name: "Retos" },
  { id: "soft", name: "Leves" },
  { id: "", name: "Padrão" },
  { id: "round", name: "Redondos" },
] as const;

export const DENSITIES = [
  { id: "compact", name: "Compacto" },
  { id: "", name: "Normal" },
  { id: "spacious", name: "Espaçoso" },
] as const;

export const CARD_LOOKS = [
  { id: "", name: "Opacos", hint: "Fundo sólido" },
  { id: "soft", name: "Translúcidos", hint: "Deixam o fundo aparecer de leve" },
  { id: "glass", name: "Vidro", hint: "Transparentes, com desfoque" },
] as const;

/** Cores de PV, PM e PI (vazio = as de sempre). Viram --aq-hp, --aq-mp e --aq-ip no <html>. */
export const RESOURCE_COLORS = [
  { key: "hpColor", label: "PV", def: "#e11d48", css: "--aq-hp" },
  { key: "mpColor", label: "PM", def: "#0284c7", css: "--aq-mp" },
  { key: "ipColor", label: "PI", def: "#059669", css: "--aq-ip" },
] as const;

export type LayoutKey = "titleFont" | "bodyFont" | "radius" | "density" | "cards" | "hpColor" | "mpColor" | "ipColor";
const STORE: Record<LayoutKey, string> = {
  titleFont: "aniq.fontTitle",
  bodyFont: "aniq.fontBody",
  radius: "aniq.radius",
  density: "aniq.density",
  cards: "aniq.cards",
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
const state = Object.fromEntries((Object.keys(STORE) as LayoutKey[]).map((k) => [k, read(k)])) as Record<LayoutKey, string>;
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
  const title = TITLE_FONTS.find((f) => f.id === state.titleFont);
  const body = BODY_FONTS.find((f) => f.id === state.bodyFont);
  loadFont(title);
  loadFont(body);
  if (title?.family) root.style.setProperty("--aq-font-title", title.family);
  else root.style.removeProperty("--aq-font-title");
  if (body?.family) root.style.setProperty("--aq-font-body", body.family);
  else root.style.removeProperty("--aq-font-body");
  const attr = (name: string, v: string) => (v ? root.setAttribute(name, v) : root.removeAttribute(name));
  attr("data-radius", state.radius);
  attr("data-density", state.density);
  attr("data-cards", state.cards);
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
