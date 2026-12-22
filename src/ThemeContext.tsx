import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_PALETTE,
  LEGACY_THEMES,
  isCharPalette,
  isHexColor,
  isPaletteId,
  isPersonalPaletteId,
  setCustomBase,
  type CharPaletteId,
  type PaletteId,
  type PersonalPaletteId,
} from "./theme/palettes";
import { safeBackground } from "./theme/safeBackground";
import { isStyle, styleOf, type ThemeStyle } from "./theme/styles";
import { fadeTheme } from "./lib/fadeTheme";
import { cssVars, mix, tokens, setCustomBackground, type CustomBackground } from "./theme/build";
import { playSfx } from "./lib/sfx";

export type ThemeMode = "light" | "dark" | "black" | "system";
interface ThemeContextProps {
  /** Paleta escolhida pela pessoa. */
  palette: PersonalPaletteId;
  setPalette: (id: PersonalPaletteId) => void;
  /** Cor da paleta personalizada (hex). */
  customColor: string;
  /** Cor de fundo própria (por modo); null usa a da paleta. */
  customBg: CustomBackground;
  setCustomBg: (mode: "light" | "dark", hex: string | null) => void;
  setCustomColor: (hex: string) => void;
  /** Paleta em uso agora (a do grupo aberto, se houver e estiver permitido). */
  activePalette: PersonalPaletteId | CharPaletteId;
  /** Modo "Preto" (fundo preto puro). */
  isBlack: boolean;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  themeStyle: ThemeStyle;
  setThemeStyle: (s: ThemeStyle) => void;
  /** Tema em uso agora: o da ficha aberta, se ela tiver um, ou o da pessoa. */
  activeStyle: ThemeStyle;
  /** Tema próprio da ficha aberta. */
  charStyle: ThemeStyle | null;
  setCharStyle: (s: ThemeStyle | null) => void;
  isDarkMode: boolean;
  /** Paleta do grupo que está aberto (null fora de um grupo). */
  groupPalette: PaletteId | null;
  setGroupPalette: (id: PaletteId | null) => void;
  followGroupThemes: boolean;
  setFollowGroupThemes: (v: boolean) => void;
  /** Usa a cor e o tema próprios das fichas que têm. */
  followCharThemes: boolean;
  setFollowCharThemes: (v: boolean) => void;
  /** Paleta da ficha que está aberta (null se a ficha não tiver uma própria). */
  charPalette: CharPaletteId | null;
  setCharPalette: (id: CharPaletteId | null) => void;
  /** Pinta a tela sem gravar nem redesenhar (enquanto a pessoa arrasta uma cor). `bg` só muda o fundo. */
  previewColor: (hex: string, bg?: boolean) => void;

  // Compatibilidade com as telas antigas
  selectedTheme: PersonalPaletteId;
  setTheme: (id: string) => void;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextProps | undefined>(undefined);

const read = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* navegação privada sem armazenamento: só não lembra a escolha */
  }
};

function initialCustomColor(): string {
  const saved = read("aniq.customColor");
  const color = isHexColor(saved) ? saved : "#2f6b5b";
  setCustomBase(color);
  return color;
}

function initialCustomBg(): CustomBackground {
  let bg: CustomBackground = { light: null, dark: null };
  try {
    const v = JSON.parse(read("aniq.customBg") || "null");
    if (v && typeof v === "object") {
      // Fundos salvos antes do limite de legibilidade são trazidos para a faixa.
      bg = { light: isHexColor(v.light) ? safeBackground(v.light, false) : null, dark: isHexColor(v.dark) ? safeBackground(v.dark, true) : null };
    }
  } catch {
    /* valor inválido: ignora */
  }
  setCustomBackground(bg);
  return bg;
}

function initialPalette(): PersonalPaletteId {
  const saved = read("aniq.palette");
  if (isPersonalPaletteId(saved)) return saved;
  const legacy = read("selectedTheme");
  if (legacy && LEGACY_THEMES[legacy]) return LEGACY_THEMES[legacy];
  return DEFAULT_PALETTE;
}

function initialMode(): ThemeMode {
  const saved = read("aniq.mode");
  if (saved === "light" || saved === "dark" || saved === "black" || saved === "system") return saved;
  const legacy = read("isDarkMode");
  if (legacy === "true") return "dark";
  if (legacy === "false") return "light";
  return "system";
}

/** Escreve as variáveis CSS da paleta no <html>. */
function paint(paletteId: string, dark: boolean, black: boolean, style: ThemeStyle) {
  const root = document.documentElement;
  const t = tokens(paletteId, dark, black);
  for (const [k, v] of Object.entries(cssVars(t))) root.style.setProperty(k, v);
  // Cor sólida dos cards, para os cards translúcidos/vidro (data-cards) misturarem com transparência.
  root.style.setProperty("--card-solid", t.card);
  // Sobre uma cena animada, o texto secundário precisa de mais contraste.
  if (styleOf(style).kind === "animated") root.style.setProperty("--muted-foreground", mix(t.mutedForeground, t.foreground, 0.4));
  return t;
}

const systemDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [customColor, setCustomColorState] = useState<string>(initialCustomColor);
  const [customBg, setCustomBgState] = useState<CustomBackground>(initialCustomBg);
  const setCustomBg = useCallback((which: "light" | "dark", hex: string | null) => {
    setCustomBgState((cur) => {
      const next = { ...cur, [which]: hex && isHexColor(hex) ? safeBackground(hex, which === "dark") : null };
      write("aniq.customBg", JSON.stringify(next));
      setCustomBackground(next); // antes do próximo render, para o tema do MUI já sair certo
      return next;
    });
  }, []);
  const [palette, setPaletteState] = useState<PersonalPaletteId>(initialPalette);
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [themeStyle, setThemeStyleState] = useState<ThemeStyle>(() => {
    const saved = read("aniq.style");
    return isStyle(saved) ? saved : "default";
  });
  const [prefersDark, setPrefersDark] = useState<boolean>(systemDark);
  const [groupPalette, setGroupPalette] = useState<PaletteId | null>(null);
  const [followGroupThemes, setFollowState] = useState<boolean>(
    () => read("aniq.followGroupThemes") !== "false"
  );
  const [followCharThemes, setFollowCharState] = useState<boolean>(() => read("aniq.followCharThemes") !== "false");
  const [charPalette, setCharPalette] = useState<CharPaletteId | null>(null);
  const [charStyle, setCharStyle] = useState<ThemeStyle | null>(null);
  const activeStyle = (followCharThemes ? charStyle : null) ?? themeStyle;

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isDarkMode = mode === "dark" || mode === "black" || (mode === "system" && prefersDark);
  const isBlack = mode === "black";
  const activePalette: PersonalPaletteId | CharPaletteId =
    (followCharThemes ? charPalette : null) ?? (followGroupThemes && groupPalette ? groupPalette : palette);

  const setPalette = useCallback((id: PersonalPaletteId) => {
    setPaletteState(id);
    write("aniq.palette", id);
  }, []);

  const setCustomColor = useCallback((hex: string) => {
    if (!isHexColor(hex)) return;
    setCustomBase(hex);
    setCustomColorState(hex.toLowerCase());
    write("aniq.customColor", hex.toLowerCase());
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    write("aniq.mode", m);
  }, []);

  const setThemeStyle = useCallback((st: ThemeStyle) => {
    setThemeStyleState(st);
    write("aniq.style", st);
  }, []);

  useLayoutEffect(() => {
    document.documentElement.dataset.style = activeStyle;
    document.documentElement.dataset.styleKind = styleOf(activeStyle).kind;
  }, [activeStyle]);

  const setFollowCharThemes = useCallback((v: boolean) => {
    setFollowCharState(v);
    write("aniq.followCharThemes", String(v));
  }, []);

  const setFollowGroupThemes = useCallback((v: boolean) => {
    setFollowState(v);
    write("aniq.followGroupThemes", String(v));
  }, []);

  const setTheme = useCallback(
    (id: string) => {
      if (isPaletteId(id)) setPalette(id);
      else if (LEGACY_THEMES[id]) setPalette(LEGACY_THEMES[id]);
    },
    [setPalette]
  );

  const toggleDarkMode = useCallback(
    () => setMode(isDarkMode ? "light" : "dark"),
    [isDarkMode, setMode]
  );

  // Aplica as variáveis CSS (componentes novos) e a classe .dark no <html>.
  useLayoutEffect(() => {
    const root = document.documentElement;
    setCustomBase(customColor);
    setCustomBackground(customBg);
    const t = paint(activePalette, isDarkMode, isBlack, activeStyle);
    root.classList.toggle("dark", isDarkMode);
    root.classList.toggle("black", isBlack);
    root.style.colorScheme = isDarkMode ? "dark" : "light";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", t.background);
  }, [activePalette, isDarkMode, isBlack, customColor, customBg, activeStyle]);

  const previewColor = useCallback(
    (hex: string, bg?: boolean) => {
      if (bg) setCustomBackground({ ...customBg, [isDarkMode ? "dark" : "light"]: safeBackground(hex, isDarkMode) });
      paint(bg ? activePalette : hex, isDarkMode, isBlack, activeStyle);
    },
    [customBg, activePalette, isDarkMode, isBlack, activeStyle]
  );

  const value = useMemo<ThemeContextProps>(
    () => ({
      palette,
      setPalette,
      customColor,
      setCustomColor,
      customBg,
      setCustomBg,
      activePalette,
      isBlack,
      mode,
      setMode,
      themeStyle,
      setThemeStyle,
      activeStyle,
      charStyle,
      setCharStyle,
      isDarkMode,
      groupPalette,
      setGroupPalette,
      followGroupThemes,
      setFollowGroupThemes,
      followCharThemes,
      setFollowCharThemes,
      charPalette,
      setCharPalette,
      previewColor,
      selectedTheme: palette,
      setTheme,
      toggleDarkMode,
    }),
    [
      palette,
      setPalette,
      customColor,
      setCustomColor,
      customBg,
      setCustomBg,
      activePalette,
      isBlack,
      mode,
      setMode,
      themeStyle,
      setThemeStyle,
      activeStyle,
      charStyle,
      setCharStyle,
      isDarkMode,
      groupPalette,
      followGroupThemes,
      setFollowGroupThemes,
      followCharThemes,
      setFollowCharThemes,
      charPalette,
      previewColor,
      setTheme,
      toggleDarkMode,
    ]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useThemeContext = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useThemeContext precisa estar dentro de <ThemeProvider>.");
  }
  return context;
};

/**
 * Enquanto o componente estiver na tela, usa a paleta do grupo (se a pessoa
 * permitir temas de grupo). Ao sair, volta para a paleta pessoal.
 */
export function useGroupTheme(paletteId: string | null | undefined) {
  const { setGroupPalette } = useThemeContext();
  useEffect(() => {
    setGroupPalette(isPaletteId(paletteId) ? paletteId : null);
    return () => setGroupPalette(null);
  }, [paletteId, setGroupPalette]);
}

/**
 * Enquanto o componente estiver na tela, usa o tema e a paleta próprios da ficha (se
 * ela tiver uma definida), por cima da paleta do grupo e da pessoal. Ao
 * sair, volta ao que estava em uso antes.
 * Em crise, vale `crisisPalette` (se houver), e a troca é gradual.
 */
export function useCharacterTheme(character: { palette?: string | null; themeStyle?: string | null; crisisPalette?: string | null; stats?: any } | null | undefined) {
  const { setCharPalette, setCharStyle } = useThemeContext();
  const ownStyle = character?.themeStyle;
  useEffect(() => setCharStyle(isStyle(ownStyle) ? ownStyle : null), [ownStyle, setCharStyle]);
  useEffect(() => () => setCharStyle(null), [setCharStyle]);
  const ready = !!character;
  const crisis = inCrisis(character);
  const own = character?.palette;
  const hurt = character?.crisisPalette;
  const target = crisis && isCharPalette(hurt) ? hurt : isCharPalette(own) ? own : null;
  const before = useRef<boolean | null>(null); // null: a ficha ainda não carregou
  useEffect(() => {
    const flipped = before.current !== null && before.current !== crisis;
    before.current = ready ? crisis : null;
    if (flipped && ready && crisis) playSfx("crisis");
    if (flipped && isCharPalette(hurt)) fadeTheme(() => setCharPalette(target));
    else setCharPalette(target);
    // `hurt` só importa na hora da virada.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target, crisis, ready, setCharPalette]);
  useEffect(() => () => setCharPalette(null), [setCharPalette]);
}

/** PV na metade ou menos. */
export const inCrisis = (character: any) => {
  const hp = character?.stats?.hp;
  return hp?.max > 0 && hp.current <= hp.max / 2;
};
