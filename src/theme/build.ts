import { createTheme, type Theme, type PaletteOptions } from "@mui/material/styles";
import { getPalette } from "./palettes";

/** Mistura duas cores hex (t = 0 → a, t = 1 → b). */
export function mix(a: string, b: string, t: number): string {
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

/** Texto legível sobre a cor: branco ou quase preto. */
export const readableOn = (hex: string) => (luminance(hex) > 0.36 ? INK : WHITE);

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
function legible(color: string, on: string, toward: string): string {
  let c = color;
  for (let t = 0.1; contrast(c, on) < 4.5 && t <= 1; t += 0.1) c = mix(color, toward, t);
  return c;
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
  return bg ? onBackground(t, bg, dark) : t;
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
    "--brand": t.base,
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
