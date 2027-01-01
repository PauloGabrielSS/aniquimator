import React, { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useReducedMotion } from "@/lib/motionPref";
import { useA11y } from "@/lib/a11y";
import { DEBRIS_END, FUSION_END, debrisArt, fusionArt, springArt } from "../../../libs/springFx";

const FRAME = 1000 / 24;
const SETTLED = 26; // passado o golpe, os desenhos ficam mais tempo na tela

/** Os mananciais devem ficar parados? (menos movimento, sem animação, ou o raio de quem pediu sem flashes) */
export function useSpringCalm(kind) {
  const calm = useReducedMotion();
  const still = useA11y("still");
  const noflash = useA11y("noflash");
  return calm || still || (noflash && kind === "bolt");
}

/**
 * Um manancial vivo (`springArt`). `on` acende; `mode`: "burst" (rompe o círculo ao acender) ou "fill" (enche o círculo).
 * `born`: toca a entrada ao aparecer; sem ele, já aparece assentado. `beat`: mude o número para dar o salto de quem foi usado.
 * `slow`: laço mais calmo, para o que fica à vista durante o jogo. Fora da tela, para.
 */
export default function SpringIcon({ kind, on = true, mode = "burst", born = true, beat = 0, slow = false, className }) {
  const ref = useRef(null);
  const clip = useId();
  const still = useSpringCalm(kind);
  const [seen, setSeen] = useState(false);
  const first = useMemo(() => springArt(kind, { on, mode, clip }), [kind, on, mode, clip]);
  const clock = useRef({ n: 0, hit: -99 });
  const lit = useRef(false);
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return setSeen(true);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    io.observe(ref.current);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (!on) lit.current = false;
    else if (!lit.current) {
      clock.current = { n: born ? 0 : 60, hit: -99 };
      lit.current = true;
    }
  }, [on, born]);
  const beats = useRef(beat);
  useEffect(() => {
    if (beats.current !== beat) clock.current.hit = clock.current.n;
    beats.current = beat;
  }, [beat]);
  useEffect(() => {
    if (!on || still || !seen) return undefined;
    let timer;
    const draw = () => {
      const c = clock.current, since = c.n - c.hit;
      if (ref.current) ref.current.innerHTML = springArt(kind, { n: c.n, mode, beat: since < SETTLED ? since : -1, clip });
      const hold = c.n < SETTLED || since < SETTLED ? 1 : slow ? 3 : 2;
      c.n += slow && hold === 3 ? 2 : hold;
      timer = setTimeout(draw, hold * FRAME);
    };
    draw();
    return () => clearTimeout(timer);
  }, [on, still, seen, kind, mode, clip, slow, beat]);
  return <svg ref={ref} data-spring={kind} aria-hidden="true" viewBox="0 0 100 100" className={cn("pointer-events-none overflow-visible", className)} dangerouslySetInnerHTML={{ __html: first }} />;
}

/** Toca uma sequência de desenhos uma vez e avisa no fim. */
function Once({ art, end, hold = () => 1, onEnd, ...rest }) {
  const ref = useRef(null);
  const last = useRef({});
  useEffect(() => { last.current = { art, onEnd }; });
  useEffect(() => {
    let n = 0, timer;
    const draw = () => {
      if (n >= end) {
        if (ref.current) ref.current.innerHTML = "";
        return last.current.onEnd?.();
      }
      if (ref.current) ref.current.innerHTML = last.current.art(n);
      timer = setTimeout(draw, hold(n) * FRAME);
      n++;
    };
    draw();
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <svg ref={ref} aria-hidden="true" {...rest} />;
}

/** Os dois escolhidos correm para o centro e batem; `onEnd` abre os portais. `from`: posições numa caixa de 320 × 320. */
export function SpringFusion({ kinds, from, onEnd }) {
  const soft = useA11y("noflash");
  return <Once data-fusion art={(n) => fusionArt(kinds, from, n, soft)} end={FUSION_END} onEnd={onEnd} viewBox="0 0 320 320" className="pointer-events-none absolute inset-0 z-10 size-full overflow-visible" />;
}

/** Estilhaços da batida por cima dos portais recém-abertos. */
export const SpringDebris = ({ kinds }) => <Once art={(n) => debrisArt(kinds, n)} end={DEBRIS_END} viewBox="0 0 640 200" className="pointer-events-none absolute left-1/2 top-0 z-20 w-[40rem] max-w-full -translate-x-1/2 overflow-visible" />;
