import { useCallback, useEffect, useRef } from "react";

/**
 * Botão que repete enquanto está pressionado.
 * onStep(n) recebe quanto somar: 1 no início, acelerando para 10 e 100
 * quando o botão fica segurado por mais tempo.
 */
export function useHoldRepeat(onStep) {
  const timer = useRef(null);
  const started = useRef(0);
  const stepRef = useRef(onStep);
  stepRef.current = onStep;

  const stop = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = null;
  }, []);

  useEffect(() => stop, [stop]);

  const tick = useCallback(() => {
    const held = Date.now() - started.current;
    const amount = held > 3500 ? 100 : held > 1800 ? 10 : 1;
    stepRef.current(amount);
    timer.current = setTimeout(tick, held > 1000 ? 50 : 90);
  }, []);

  const start = useCallback(
    (e) => {
      if (e.button !== undefined && e.button !== 0) return;
      e.preventDefault();
      stop();
      started.current = Date.now();
      stepRef.current(1);
      timer.current = setTimeout(tick, 400);
    },
    [stop, tick]
  );

  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e) => e.preventDefault(),
    onKeyDown: (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        stepRef.current(1);
      }
    },
  };
}
