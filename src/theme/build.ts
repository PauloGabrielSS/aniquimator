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

export function tokens(paletteId: string, dark: boolean): Tokens {
  const base = getPalette(paletteId).base;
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
      primaryForeground: WHITE,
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

const UI_FONT = ["Inter", "system-ui", "sans-serif"].join(",");
const HEADING_FONT = ["Antonio", "Inter", "sans-serif"].join(",");

/** Tema do Material UI (telas de edição antigas), derivado da mesma paleta. */
export function muiTheme(paletteId: string, dark: boolean): Theme {
  const t = tokens(paletteId, dark);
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
      primary: { main: dark ? mix(t.base, WHITE, 0.12) : t.base, contrastText: WHITE },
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
            backgroundColor: dark ? mix(t.base, "#1a1a1d", 0.92) : WHITE,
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
