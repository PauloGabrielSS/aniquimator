import * as React from "react";
import { createPortal } from "react-dom";
import { useThemeContext } from "@/ThemeContext";
import { useReducedMotion } from "@/lib/motionPref";
import { styleOf } from "@/theme/styles";

/** Um tema animado num canvas. Com as animações suaves ou desligadas, fica parado. */
/** `still`: um quadro só, parado (cards da mesa). `primary`: cor própria no lugar da do tema. */
export function Scene({ id, className, zoom, fps, interactive, still: frozen, primary }: { id: string; className?: string; zoom?: number; fps?: number; interactive?: boolean; still?: boolean; primary?: string }) {
  const ref = React.useRef<HTMLCanvasElement>(null);
  const still = useReducedMotion() || !!frozen;
  // Prévia fora da área visível da lista não gasta nada.
  const [seen, setSeen] = React.useState(!!interactive);
  React.useEffect(() => {
    if (interactive || !ref.current) return undefined;
    const eye = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "40px" });
    eye.observe(ref.current);
    return () => eye.disconnect();
  }, [interactive]);
  const { activePalette, isDarkMode, isBlack, customColor, customBg } = useThemeContext();
  React.useEffect(() => {
    if (!seen) return undefined;
    let stop: (() => void) | undefined;
    let gone = false;
    // As cenas só são baixadas por quem usa um tema animado ou abre a lista deles.
    import("@/theme/scenes")
      .then(({ runScene }) => {
        if (gone || !ref.current) return;
        const css = getComputedStyle(document.documentElement);
        const v = (k: string) => css.getPropertyValue(k);
        stop = runScene(ref.current, id, { primary: primary || v("--primary"), foreground: v("--foreground"), background: v("--background"), dark: isDarkMode }, { still, zoom, fps, interactive });
      })
      .catch(() => {}); // sem rede: fica só a cor de fundo
    return () => {
      gone = true;
      stop?.();
    };
  }, [id, seen, still, zoom, fps, interactive, primary, activePalette, isDarkMode, isBlack, customColor, customBg]);
  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

/** Fundo da página inteira. Fica fora do #root, atrás de tudo. */
export default function ThemeScene() {
  const { activeStyle } = useThemeContext();
  if (styleOf(activeStyle).kind !== "animated") return null;
  return createPortal(<Scene key={activeStyle} id={activeStyle} interactive className="aq-theme-backdrop" />, document.body);
}
