import { useEffect, useRef, useState } from "react";

export const HOLD_WAIT = 250; // clique comum: nada aparece antes disso
export const HOLD_FILL = 450; // tempo da barra até abrir

/**
 * Segurar para abrir, sem atrapalhar o clique. `filling` liga só depois de `HOLD_WAIT`, para mostrar a barra;
 * ao completar, chama `onHold` e engole o clique que viria ao soltar. Soltar antes vale como clique.
 * Use `props` no botão (o clique entra por `onClick`). Arrastar ou sair de cima cancela.
 */
export default function useHold(onHold, onClick) {
  const [filling, setFilling] = useState(false);
  const timers = useRef([]);
  const from = useRef(null);
  const held = useRef(false);
  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setFilling(false);
  };
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const start = (e) => {
    held.current = false;
    if (!onHold || e.button > 0) return;
    stop();
    from.current = [e.clientX, e.clientY];
    timers.current = [
      setTimeout(() => setFilling(true), HOLD_WAIT),
      setTimeout(() => {
        held.current = true;
        stop();
        onHold();
        // Se a janela aberta ficar com o soltar do mouse, o próximo clique (ou Enter) volta a valer.
        addEventListener("pointerup", () => setTimeout(() => (held.current = false)), { once: true, capture: true });
      }, HOLD_WAIT + HOLD_FILL),
    ];
  };
  return {
    filling,
    props: {
      onPointerDown: start,
      onPointerUp: stop,
      onPointerLeave: stop,
      onPointerCancel: stop,
      onPointerMove: (e) => timers.current.length && Math.hypot(e.clientX - from.current[0], e.clientY - from.current[1]) > 8 && stop(),
      onContextMenu: (e) => onHold && timers.current.length && e.preventDefault(), // toque longo no celular
      onClick: (e) => {
        if (held.current) {
          held.current = false;
          return;
        }
        onClick?.(e);
      },
    },
  };
}
