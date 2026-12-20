// Paletas prontas do Aniquimator. Cada uma parte de UMA cor-base; o resto
// (tons claros, modo escuro, tema do Material UI) é calculado em build.ts.
// Todas as bases têm contraste >= 5.5:1 com texto branco (WCAG AA).

export type PaletteId =
  | "esmeralda"
  | "safira"
  | "neon"
  | "musgo"
  | "carmesim"
  | "obscura"
  | "ambar"
  | "grafite";

/** Paleta pessoal: uma preset ou a cor personalizada. */
export type PersonalPaletteId = PaletteId | "custom";

export interface PalettePreset {
  id: PaletteId;
  name: string;
  hint: string;
  base: string;
}

export const PALETTES: PalettePreset[] = [
  { id: "esmeralda", name: "Esmeralda", hint: "Fabula Ultima", base: "#2f6b5b" },
  { id: "safira", name: "Safira", hint: "Alta Fantasia", base: "#2d4f8c" },
  { id: "neon", name: "Neon", hint: "Techno Fantasia", base: "#6d3fc0" },
  { id: "musgo", name: "Musgo", hint: "Fantasia Natural", base: "#4f6b2a" },
  { id: "carmesim", name: "Carmesim", hint: "Sangue e aço", base: "#a3283b" },
  { id: "obscura", name: "Obscura", hint: "Trevas", base: "#4a3570" },
  { id: "ambar", name: "Âmbar", hint: "Deserto e ouro", base: "#a1520b" },
  { id: "grafite", name: "Grafite", hint: "Neutro", base: "#2b2b30" },
];

/** Sugestões para a cor da ficha enquanto o personagem está em crise. */
export const CRISIS_COLORS = [
  { name: "Sangue", base: "#a3122a" },
  { name: "Brasa", base: "#b8400c" },
  { name: "Fúria", base: "#c2185b" },
  { name: "Veneno", base: "#4d7c0f" },
  { name: "Gelo", base: "#0e7490" },
  { name: "Maldição", base: "#6b21a8" },
  { name: "Trevas", base: "#1e1b3a" },
  { name: "Cinzas", base: "#3f3f46" },
];

export const DEFAULT_PALETTE: PaletteId = "esmeralda";

// Cor personalizada (definida pelo ThemeContext a partir do que a pessoa escolheu).
let customBase = "#2f6b5b";
export const setCustomBase = (hex: string) => {
  if (/^#[0-9a-f]{6}$/i.test(hex)) customBase = hex.toLowerCase();
};
export const getCustomBase = () => customBase;
export const isHexColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);

/** Paleta pelo id. Uma cor (#rrggbb) também vale: é a das fichas com cor livre. */
export const getPalette = (id?: string | null): PalettePreset =>
  typeof id === "string" && id.startsWith("#") && isHexColor(id) ? ({ id: id as PaletteId, name: "Personalizada", hint: "Cor própria", base: id.toLowerCase() }) :
  id === "custom"
    ? ({ id: "custom" as PaletteId, name: "Personalizada", hint: "Sua cor", base: customBase } as PalettePreset)
    : PALETTES.find((p) => p.id === id) ?? PALETTES[0];

export const isPaletteId = (id: unknown): id is PaletteId =>
  typeof id === "string" && PALETTES.some((p) => p.id === id);

/** Paleta de ficha: uma das prontas ou uma cor (#rrggbb). */
export type CharPaletteId = PaletteId | `#${string}`;
export const isCharPalette = (id: unknown): id is CharPaletteId => isPaletteId(id) || isHexColor(id);

export const isPersonalPaletteId = (id: unknown): id is PersonalPaletteId => id === "custom" || isPaletteId(id);

// Nomes dos temas antigos (salvos no navegador) → paleta nova.
export const LEGACY_THEMES: Record<string, PaletteId> = {
  Fabula: "esmeralda",
  High: "safira",
  Techno: "neon",
  Natural: "musgo",
  Bravely: "carmesim",
  Obscura: "obscura",
};
