import { useRef, useState } from "react";

/**
 * Toque curto chama `onClick`; segurar por `ms` chama `onLong` (e o clique que viria depois é ignorado).
 * Shift + clique também chama `onLong`, para quem usa mouse ou teclado.
 * Devolve `{ handlers, holding }`: espalhe `handlers` no botão; `holding` serve para mostrar o progresso.
 */
export default function useLongPress(onLong, onClick, ms = 600) {
  const timer = useRef(0);
  const fired = useRef(false);
  const [holding, setHolding] = useState(false);
  const stop = () => {
    window.clearTimeout(timer.current);
    setHolding(false);
  };
  const handlers = {
    onPointerDown: (e) => {
      if (e.button !== 0) return;
      fired.current = false;
      setHolding(true);
      timer.current = window.setTimeout(() => {
        fired.current = true;
        setHolding(false);
        navigator.vibrate?.(30);
        onLong();
      }, ms);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e) => e.preventDefault(),
    onClick: (e) => {
      if (fired.current) {
        fired.current = false;
        return;
      }
      if (e.shiftKey) onLong();
      else onClick?.(e);
    },
  };
  return { handlers, holding };
}
