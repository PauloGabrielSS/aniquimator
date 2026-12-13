import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_PALETTE,
  LEGACY_THEMES,
  isPaletteId,
  type PaletteId,
} from "./theme/palettes";
import { cssVars, tokens } from "./theme/build";

export type ThemeMode = "light" | "dark" | "system";

interface ThemeContextProps {
  /** Paleta escolhida pela pessoa. */
  palette: PaletteId;
  setPalette: (id: PaletteId) => void;
  /** Paleta em uso agora (a do grupo aberto, se houver e estiver permitido). */
  activePalette: PaletteId;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  isDarkMode: boolean;
  /** Paleta do grupo que está aberto (null fora de um grupo). */
  groupPalette: PaletteId | null;
  setGroupPalette: (id: PaletteId | null) => void;
  followGroupThemes: boolean;
  setFollowGroupThemes: (v: boolean) => void;

  // Compatibilidade com as telas antigas
  selectedTheme: PaletteId;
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

function initialPalette(): PaletteId {
  const saved = read("aniq.palette");
  if (isPaletteId(saved)) return saved;
  const legacy = read("selectedTheme");
  if (legacy && LEGACY_THEMES[legacy]) return LEGACY_THEMES[legacy];
  return DEFAULT_PALETTE;
}

function initialMode(): ThemeMode {
  const saved = read("aniq.mode");
  if (saved === "light" || saved === "dark" || saved === "system") return saved;
  const legacy = read("isDarkMode");
  if (legacy === "true") return "dark";
  if (legacy === "false") return "light";
  return "system";
}

const systemDark = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-color-scheme: dark)").matches;

export const ThemeProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [palette, setPaletteState] = useState<PaletteId>(initialPalette);
  const [mode, setModeState] = useState<ThemeMode>(initialMode);
  const [prefersDark, setPrefersDark] = useState<boolean>(systemDark);
  const [groupPalette, setGroupPalette] = useState<PaletteId | null>(null);
  const [followGroupThemes, setFollowState] = useState<boolean>(
    () => read("aniq.followGroupThemes") !== "false"
  );

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return;
    const onChange = (e: MediaQueryListEvent) => setPrefersDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const isDarkMode = mode === "dark" || (mode === "system" && prefersDark);
  const activePalette =
    followGroupThemes && groupPalette ? groupPalette : palette;

  const setPalette = useCallback((id: PaletteId) => {
    setPaletteState(id);
    write("aniq.palette", id);
  }, []);

  const setMode = useCallback((m: ThemeMode) => {
    setModeState(m);
    write("aniq.mode", m);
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
    const t = tokens(activePalette, isDarkMode);
    for (const [k, v] of Object.entries(cssVars(t))) root.style.setProperty(k, v);
    root.classList.toggle("dark", isDarkMode);
    root.style.colorScheme = isDarkMode ? "dark" : "light";
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "theme-color");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", t.background);
  }, [activePalette, isDarkMode]);

  const value = useMemo<ThemeContextProps>(
    () => ({
      palette,
      setPalette,
      activePalette,
      mode,
      setMode,
      isDarkMode,
      groupPalette,
      setGroupPalette,
      followGroupThemes,
      setFollowGroupThemes,
      selectedTheme: palette,
      setTheme,
      toggleDarkMode,
    }),
    [
      palette,
      setPalette,
      activePalette,
      mode,
      setMode,
      isDarkMode,
      groupPalette,
      followGroupThemes,
      setFollowGroupThemes,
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
