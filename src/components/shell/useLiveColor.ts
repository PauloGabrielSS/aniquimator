import * as React from "react";

const PAINT_MS = 50; // no máximo 20 prévias por segundo; menos em aparelhos lentos
const IDLE_MS = 300;

/**
 * Cor que muda sem parar enquanto a pessoa arrasta. A tela recebe só uma prévia
 * leve (`preview`); gravar e redesenhar tudo (`commit`) espera ela soltar.
 */
export function useLiveColor(value: string, commit: (hex: string) => void, preview?: (hex: string) => void) {
  const [color, setColor] = React.useState(value);
  const s = React.useRef({ pending: null as string | null, down: false, paint: 0, idle: 0, cost: 0 }).current;
  const fns = React.useRef({ commit, preview });
  fns.current = { commit, preview };

  React.useEffect(() => {
    if (s.pending === null) setColor(value);
  }, [value, s]);

  const flush = React.useCallback(() => {
    clearTimeout(s.paint);
    clearTimeout(s.idle);
    s.paint = 0;
    document.documentElement.classList.remove("aq-picking");
    const hex = s.pending;
    s.pending = null;
    if (hex !== null) fns.current.commit(hex);
  }, [s]);

  React.useEffect(() => {
    const down = () => void (s.down = true);
    const up = () => {
      s.down = false;
      if (s.pending !== null) flush();
    };
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      flush(); // fechou no meio: vale a última cor
    };
  }, [s, flush]);

  const change = (hex: string) => {
    setColor(hex);
    s.pending = hex;
    if (fns.current.preview && !s.paint) {
      document.documentElement.classList.add("aq-picking");
      s.paint = window.setTimeout(() => {
        s.paint = 0;
        if (!s.pending) return;
        const t = performance.now();
        fns.current.preview?.(s.pending);
        // Quanto a página levou para se repintar: a prévia fica com 1/4 do tempo, o resto é do ponteiro.
        requestAnimationFrame(() => setTimeout(() => (s.cost = performance.now() - t)));
      }, Math.min(500, Math.max(PAINT_MS, s.cost * 3)));
    }
    clearTimeout(s.idle);
    // Pelo teclado não há "soltar": grava depois de uma pausa.
    if (!s.down) s.idle = window.setTimeout(flush, IDLE_MS);
  };
  return [color, change] as const;
}
