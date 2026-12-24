import { createTheme, type Theme, type PaletteOptions } from "@mui/material/styles";
import { getPalette } from "./palettes";

/* ---------- OKLab: misturas e ajustes que não acinzentam a cor ----------
 * Misturar em RGB passa por tons cinzentos no meio do caminho (e o claro/escuro do
 * RGB não é o que o olho vê). Em OKLab a mistura mantém a cor viva e os passos de
 * claridade parecem iguais em todas as paletas. Fora do sRGB, reduz a croma (não a
 * claridade nem o matiz), para a cor continuar reconhecível. */
type Lab = [number, number, number];
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLin = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
export function hexToOklab(hex: string): Lab {
  const h = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => toLin(parseInt(h.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function oklabToRgb([L, A, B]: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
const inGamut = (rgb: number[]) => rgb.every((c) => c >= -0.0005 && c <= 1.0005);
export function oklabToHex(lab: Lab): string {
  let [L, A, B] = lab;
  L = Math.max(0, Math.min(1, L));
  let rgb = oklabToRgb([L, A, B]);
  if (!inGamut(rgb)) {
    // Croma menor até caber, mantendo claridade e matiz.
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 18; i++) {
      const k = (lo + hi) / 2;
      if (inGamut(oklabToRgb([L, A * k, B * k]))) lo = k;
      else hi = k;
    }
    rgb = oklabToRgb([L, A * lo, B * lo]);
  }
  return "#" + rgb.map((c) => Math.round(Math.max(0, Math.min(1, fromLin(Math.max(0, c)))) * 255).toString(16).padStart(2, "0")).join("");
}

/** Mistura duas cores hex em OKLab (t = 0 → a, t = 1 → b). */
export function mix(a: string, b: string, t: number): string {
  const x = hexToOklab(a);
  const y = hexToOklab(b);
  return oklabToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

/** Mistura em sRGB, como o navegador faz num linear-gradient comum (para conferir o que ele desenha). */
export function mixRgb(a: string, b: string, t: number): string {
  const pa = a.replace("#", "");
  const pb = b.replace("#", "");
  let out = "#";
  for (let i = 0; i < 6; i += 2) {
    const x = parseInt(pa.slice(i, i + 2), 16);
    const y = parseInt(pb.slice(i, i + 2), 16);
    out += Math.round(x * (1 - t) + y * t)
      .toString(16)
      .padStart(2, "0");
  }
  return out;
}

/** A mesma cor com outra claridade (OKLab L, 0 a 1): matiz e croma mantidos, até onde o sRGB deixa. */
export function withLightness(hex: string, L: number): string {
  const [, A, B] = hexToOklab(hex);
  return oklabToHex([L, A, B]);
}

const WHITE = "#ffffff";
const INK = "#0b0b0c";

/** Luminância relativa (0 = preto, 1 = branco). */
export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const ch = [0, 2, 4].map((i) => {
    const c = parseInt(h.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Texto legível sobre a cor: branco ou quase preto, o que der mais contraste. */
export const readableOn = (hex: string) => {
  const l = luminance(hex);
  return (l + 0.05) / (luminance(INK) + 0.05) >= 1.05 / (l + 0.05) ? INK : WHITE;
};

export interface Tokens {
  /** Cor-base da paleta (cabeçalhos da ficha, botões principais no claro). */
  base: string;
  background: string;
  foreground: string;
  card: string;
  muted: string;
  mutedForeground: string;
  border: string;
  primary: string;
  primaryForeground: string;
  accent: string;
  accentForeground: string;
  /** Tom suave (antigo "ternary") e médio (antigo "quaternary"). */
  soft: string;
  mid: string;
  destructive: string;
}

/**
 * Cor de fundo escolhida em "Aparência avançada", uma para o modo claro e
 * outra para o escuro/preto (null = a cor da paleta). Guardada aqui, como a
 * cor da paleta personalizada, para valer tanto nas variáveis CSS quanto no
 * tema do Material UI.
 */
export type CustomBackground = { light: string | null; dark: string | null };
let customBackground: CustomBackground = { light: null, dark: null };
const isHex = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
export const setCustomBackground = (bg: CustomBackground) => {
  customBackground = { light: isHex(bg?.light) ? bg.light.toLowerCase() : null, dark: isHex(bg?.dark) ? bg.dark.toLowerCase() : null };
};

const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Reforça `color` na direção do texto até ler bem (4,5:1) sobre `on`. */
function legible(color: string, on: string, toward: string, min = 4.5): string {
  let c = color;
  for (let t = 0.05; contrast(c, on) < min && t <= 1.0001; t += 0.05) c = mix(color, toward, t);
  return c;
}

/**
 * A cor da paleta, escurecida (fundo claro) ou clareada (fundo escuro) só o
 * necessário para ler bem sobre o fundo: links, contornos de foco, textos e
 * botões principais. Mexe só na claridade (OKLab), então continua sendo a mesma
 * cor. Uma cor personalizada bem clara, como um amarelo, vira um dourado no modo claro.
 */
function readableAccent(color: string, bg: string, min = 4.5): string {
  if (contrast(color, bg) >= min) return color;
  const [L] = hexToOklab(color);
  const darker = luminance(bg) > 0.4;
  let lo = darker ? 0 : L;
  let hi = darker ? L : 1;
  // Procura a claridade mais próxima da original que já passa do mínimo.
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    const ok = contrast(withLightness(color, mid), bg) >= min;
    if (darker) ok ? (lo = mid) : (hi = mid);
    else ok ? (hi = mid) : (lo = mid);
  }
  const out = withLightness(color, darker ? lo : hi);
  return contrast(out, bg) >= min ? out : darker ? INK : WHITE;
}

/** Garante a cor principal legível sobre o fundo e o texto do destaque legível sobre ele. */
function settle(t: Tokens): Tokens {
  const primary = readableAccent(t.primary, t.background);
  return {
    ...t,
    primary,
    primaryForeground: readableOn(primary),
    accentForeground: legible(t.accentForeground, t.accent, luminance(t.accent) > 0.4 ? INK : WHITE),
    // Também legível sobre a faixa tingida dos cabeçalhos dos cards (bg-primary/15 ≈ 20% no pior caso).
    mutedForeground: legible(
      legible(legible(t.mutedForeground, t.muted, luminance(t.muted) > 0.4 ? INK : WHITE), t.background, luminance(t.background) > 0.4 ? INK : WHITE),
      mix(t.card || t.background, primary, 0.2),
      luminance(t.background) > 0.4 ? INK : WHITE
    ),
  };
}

/** Refaz cartões, bordas e tons suaves em volta de um fundo escolhido. */
function onBackground(t: Tokens, bg: string, dark: boolean): Tokens {
  const lum = luminance(bg);
  if (dark) {
    // Fundo escuro: cartões um pouco mais claros que o fundo.
    const lift = lum < 0.02 ? 0.07 : 0.05;
    return {
      ...t,
      mutedForeground: legible(t.mutedForeground, mix(bg, WHITE, lift + 0.04), WHITE),
      background: bg,
      card: mix(bg, WHITE, lift),
      muted: mix(bg, WHITE, lift + 0.04),
      border: mix(bg, WHITE, lift + 0.1),
      accent: mix(t.base, mix(bg, WHITE, 0.08), 0.75),
      soft: mix(t.base, bg, 0.8),
    };
  }
  // Fundo claro: cartões brancos (ou quase) e bordas um pouco mais escuras.
  return {
    ...t,
    mutedForeground: legible(t.mutedForeground, mix(bg, INK, 0.045), INK),
    background: bg,
    card: lum > 0.85 ? WHITE : mix(bg, WHITE, 0.7),
    muted: mix(bg, INK, 0.045),
    border: mix(bg, INK, 0.11),
    accent: mix(t.base, mix(bg, WHITE, 0.6), 0.86),
    soft: mix(t.base, mix(bg, WHITE, 0.6), 0.88),
  };
}

export function tokens(paletteId: string, dark: boolean, black = false): Tokens {
  const t = paletteTokens(paletteId, dark, black);
  const bg = dark ? customBackground.dark : customBackground.light;
  return settle(bg ? onBackground(t, bg, dark) : t);
}

function paletteTokens(paletteId: string, dark: boolean, black = false): Tokens {
  const base = getPalette(paletteId).base;
  if (dark && black) {
    // "Preto": fundo preto puro (bom para telas OLED e ambientes escuros).
    return {
      base,
      background: "#000000",
      foreground: "#ededeb",
      card: mix(base, "#0a0a0b", 0.95),
      muted: mix(base, "#121214", 0.92),
      mutedForeground: "#9a9792",
      border: mix(base, "#1f1f22", 0.9),
      primary: mix(base, WHITE, 0.45),
      primaryForeground: "#111111",
      accent: mix(base, "#121214", 0.78),
      accentForeground: "#ededeb",
      soft: mix(base, "#0a0a0b", 0.82),
      mid: mix(base, WHITE, 0.12),
      destructive: "#ef4444",
    };
  }
  if (!dark) {
    return {
      base,
      background: mix(base, "#f8f8f6", 0.96),
      foreground: "#1c1b1a",
      card: WHITE,
      muted: mix(base, "#f3f3f1", 0.93),
      mutedForeground: "#6b6864",
      border: mix(base, "#e7e5e1", 0.9),
      primary: base,
      primaryForeground: readableOn(base),
      accent: mix(base, WHITE, 0.88),
      accentForeground: mix(base, INK, 0.35),
      soft: mix(base, WHITE, 0.9),
      mid: mix(base, WHITE, 0.18),
      destructive: "#dc2626",
    };
  }
  return {
    base,
    background: mix(base, INK, 0.93),
    foreground: "#ededeb",
    card: mix(base, "#151517", 0.93),
    muted: mix(base, "#1c1c1f", 0.9),
    mutedForeground: "#a19e99",
    border: mix(base, "#2a2a2e", 0.88),
    primary: mix(base, WHITE, 0.45),
    primaryForeground: "#111111",
    accent: mix(base, "#1c1c1f", 0.75),
    accentForeground: "#ededeb",
    soft: mix(base, "#151517", 0.8),
    mid: mix(base, WHITE, 0.12),
    destructive: "#ef4444",
  };
}

/** Variáveis CSS usadas pelos componentes shadcn/ui (src/styles/tailwind.css). */
export function cssVars(t: Tokens): Record<string, string> {
  return {
    "--background": t.background,
    "--foreground": t.foreground,
    "--card": t.card,
    "--card-foreground": t.foreground,
    "--popover": t.card,
    "--popover-foreground": t.foreground,
    "--primary": t.primary,
    "--primary-foreground": t.primaryForeground,
    "--secondary": t.muted,
    "--secondary-foreground": t.foreground,
    "--muted": t.muted,
    "--muted-foreground": t.mutedForeground,
    "--accent": t.accent,
    "--accent-foreground": t.accentForeground,
    "--destructive": t.destructive,
    "--border": t.border,
    "--input": t.border,
    "--ring": t.primary,
    // Ícones e detalhes na cor da paleta: pelo menos 3:1 sobre o card (uma cor bem clara escurece um pouco).
    "--brand": readableAccent(t.base, t.card, 3),
    "--brand-soft": t.soft,
  };
}

// As fontes escolhidas em Aparência (lib/layoutPrefs.ts) valem também nas telas antigas (MUI).
const UI_FONT = ['var(--aq-font-body, "Inter")', "system-ui", "sans-serif"].join(",");
const HEADING_FONT = ['var(--aq-font-title, "Antonio")', "Inter", "sans-serif"].join(",");

/** Tema do Material UI (telas de edição antigas), derivado da mesma paleta. */
export function muiTheme(paletteId: string, dark: boolean, black = false): Theme {
  const t = tokens(paletteId, dark, black);
  const radius = 10;
  const heading = (fontSize: string) => ({
    fontFamily: HEADING_FONT,
    fontSize,
    lineHeight: 1.5,
  });

  return createTheme({
    shape: { borderRadius: radius },
    palette: {
      mode: dark ? "dark" : "light",
      // Os cabeçalhos da ficha usam primary como fundo com texto branco,
      // por isso no escuro a base é só levemente clareada.
      primary: {
        main: dark ? mix(t.base, WHITE, 0.12) : t.base,
        contrastText: readableOn(dark ? mix(t.base, WHITE, 0.12) : t.base),
      },
      secondary: { main: dark ? mix(t.base, WHITE, 0.45) : mix(t.base, WHITE, 0.45) },
      ternary: { main: t.soft },
      quaternary: { main: t.mid },
      background: { default: t.background, paper: t.card },
      text: {
        primary: t.foreground,
        secondary: t.mutedForeground,
      },
      divider: t.border,
      red: { main: dark ? "#c2333a" : "#d1232a" },
      cyan: { main: dark ? "#0b8fc0" : "#00aeef" },
      black: { main: "#0e0f0f" },
      white: { main: WHITE },
      purple: { main: "#794a75" },
      error: { main: t.destructive },
    } as PaletteOptions,
    typography: {
      fontFamily: UI_FONT,
      body1: { lineHeight: 1.5 },
      body2: { lineHeight: 1.45 },
      button: { textTransform: "none", fontWeight: 500 },
      h1: heading("2em"),
      h2: heading("1.5em"),
      h3: heading("1.17em"),
      h4: heading("1em"),
      h5: heading("0.83em"),
      h6: heading("0.75em"),
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: t.background,
            color: t.foreground,
            WebkitFontSmoothing: "antialiased",
          },
        },
      },
      MuiPaper: {
        defaultProps: { elevation: 0 },
        styleOverrides: {
          root: { backgroundImage: "none" },
          outlined: { borderColor: t.border },
          elevation0: { border: `1px solid ${t.border}` },
          elevation1: { border: `1px solid ${t.border}`, boxShadow: "none" },
          elevation2: { border: `1px solid ${t.border}`, boxShadow: "none" },
          elevation3: { border: `1px solid ${t.border}`, boxShadow: "0 1px 2px rgb(0 0 0 / 0.04)" },
        },
      },
      MuiCard: {
        defaultProps: { variant: "outlined" },
        styleOverrides: { root: { backgroundColor: t.card, borderColor: t.border } },
      },
      MuiAppBar: { defaultProps: { elevation: 0 } },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: { borderRadius: radius - 2 },
          outlined: { borderColor: t.border },
        },
      },
      MuiIconButton: { styleOverrides: { root: { borderRadius: radius - 2 } } },
      MuiTextField: { defaultProps: { size: "small" } },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            backgroundColor: dark ? mix(t.base, black ? "#0d0d0f" : "#1a1a1d", 0.92) : WHITE,
            "& .MuiOutlinedInput-notchedOutline": { borderColor: t.border },
            "&:hover .MuiOutlinedInput-notchedOutline": { borderColor: t.mutedForeground },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: t.primary, borderWidth: 1 },
          },
        },
      },
      MuiInputLabel: {
        styleOverrides: { root: { "&.Mui-focused": { color: t.primary } } },
      },
      MuiMenu: {
        styleOverrides: { paper: { border: `1px solid ${t.border}`, boxShadow: "0 8px 24px rgb(0 0 0 / 0.08)" } },
      },
      // O título não passa por baixo do botão de fechar.
      MuiDialogTitle: { styleOverrides: { root: { paddingRight: 56 } } },
      MuiDialog: {
        styleOverrides: { paper: { borderRadius: radius + 4 } },
      },
      MuiAccordion: {
        defaultProps: { disableGutters: true, elevation: 0 },
        styleOverrides: { root: { "&:before": { display: "none" }, border: `1px solid ${t.border}` } },
      },
      MuiTooltip: {
        styleOverrides: { tooltip: { borderRadius: 6, fontSize: 12 } },
      },
      MuiChip: { styleOverrides: { root: { borderRadius: 8 } } },
      MuiDivider: { styleOverrides: { root: { borderColor: t.border } } },
    },
  });
}
