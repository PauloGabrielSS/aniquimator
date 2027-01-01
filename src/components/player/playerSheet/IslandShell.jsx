import React, { useCallback, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, animate, motion, useIsPresent } from "motion/react";
import { SPRING, SPRING_CSS } from "@/lib/motion";
import { motionLevel, useReducedMotion } from "@/lib/motionPref";
import { setFloor } from "@/lib/floor";
import { lastPress } from "@/lib/moves";
import { cn } from "@/lib/utils";

const BORDER = 4; // borda de 2 px dos dois lados
const WIDE = 576;

/** Conteúdo de um estado da ilha: mede a si mesmo e, ao sair, some por baixo do novo. */
function Face({ width, max, onSize, children }) {
  const ref = useRef(null);
  const present = useIsPresent();
  useLayoutEffect(() => {
    // Sem a largura livre, o conteúdo ainda está esticado numa linha só: medir agora estufaria a ilha.
    if (!present || !max) return undefined;
    const el = ref.current;
    const measure = () => onSize(el.offsetWidth + BORDER, el.offsetHeight + BORDER);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [present, onSize, max]);
  return (
    <motion.div
      ref={ref}
      inert={!present}
      className={cn("bottom-0 shrink-0", present ? "relative" : "pointer-events-none absolute")}
      style={{ width: width || undefined, maxWidth: max || undefined }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: { duration: 0.18, delay: 0.06 } }}
      exit={{ opacity: 0, transition: { duration: 0.12 } }}
    >
      {children}
    </motion.div>
  );
}

/** Ao ser desmontada aberta, a ilha deixa uma cópia que desce e some (a original já saiu da página). */
function leave(el) {
  const level = motionLevel();
  if (!el?.animate || level === "off") return;
  if (Number(getComputedStyle(el).opacity) < 0.2) return; // já saiu com a animação normal
  const r = el.getBoundingClientRect();
  const ghost = document.createElement("div");
  ghost.className = "tw";
  ghost.inert = true;
  ghost.setAttribute("aria-hidden", "true");
  Object.assign(ghost.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, zIndex: 1150, pointerEvents: "none" });
  const copy = el.cloneNode(true);
  copy.removeAttribute("role");
  copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  Object.assign(copy.style, { transform: "none", opacity: 1, width: "100%", height: "100%" });
  ghost.append(copy);
  queueMicrotask(() => {
    if (el.isConnected) return; // não saiu de verdade (remontagem do React em desenvolvimento)
    document.body.append(ghost);
    const to = level === "soft" ? { opacity: 0 } : { opacity: 0, transform: "translateY(20px) scale(0.95)" };
    const done = () => ghost.remove();
    ghost.animate([level === "soft" ? { opacity: 1 } : { opacity: 1, transform: "none" }, to], { duration: 260, easing: SPRING_CSS, fill: "forwards" }).finished.then(done, done);
  });
}

/**
 * Corpo das ilhas do pé da tela: um bloco só, que muda de tamanho com mola quando
 * o conteúdo muda. `face` é o estado (preparo, resultado, pílula): trocar de estado
 * funde um conteúdo no outro. `floor`: o andar na pilha de avisos (`lib/floor.js`). `wide` ocupa a largura toda, até 576 px.
 * `fromPress`: nasce do botão que acabou de ser clicado (só nas ilhas presas à tela).
 * `crown(largura)`: desenho que sai da borda de cima (só no PC); `inside(largura)`, atrás do conteúdo.
 */
export default function IslandShell({ floor, face, wide, crown, inside, fromPress = false, className, children, ...rest }) {
  const box = useRef(null);
  const shell = useRef(null);
  const calm = useReducedMotion();
  const [start] = useState(() => {
    const p = fromPress && lastPress();
    return p ? { opacity: 0, x: p.x - window.innerWidth / 2, y: p.y - window.innerHeight + 64, scale: 0.3, width: Math.min(WIDE + BORDER, window.innerWidth - 24), height: 64 } : { opacity: 0, x: 0, y: 24, scale: 0.92 };
  });
  const [avail, setAvail] = useState(0);
  const [size, setSize] = useState(null);
  const onSize = useCallback((width, height) => setSize((s) => (s?.width === width && s.height === height ? s : { width, height })), []);
  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setAvail(Math.max(0, el.clientWidth - BORDER));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useLayoutEffect(() => () => leave(shell.current), []);
  // Os outros avisos sobem acima da ilha (pelo tamanho final, sem seguir a animação quadro a quadro).
  const present = useIsPresent();
  useLayoutEffect(() => {
    const h = present && size ? size.height + 8 : 0;
    setFloor(floor, box, h && floor === "prep" ? Math.round(window.innerHeight - box.current.getBoundingClientRect().bottom + h) : h);
  });
  useLayoutEffect(() => () => setFloor(floor, box, 0), [floor]);
  const grow = calm ? { duration: 0 } : SPRING;
  return (
    <div ref={box} className="relative flex w-full min-w-0 items-end justify-center">
      {crown && size && (
        <motion.div key={face} initial={{ opacity: 0, bottom: size.height - 2 }} animate={{ opacity: 1, bottom: size.height - 2 }} transition={{ opacity: { duration: 0.18, delay: 0.2 }, bottom: grow }} className="pointer-events-none absolute left-1/2 hidden -translate-x-1/2 lg:block">
          {crown(size.width - 48)}
        </motion.div>
      )}
      <motion.section
        ref={shell}
        layoutRoot
        initial={start}
        animate={{ opacity: 1, x: 0, y: 0, scale: 1, ...size }}
        exit={{ opacity: 0, y: 16, scale: 0.95 }}
        transition={{ ...SPRING, width: grow, height: grow }}
        className={cn("pointer-events-auto relative box-border flex items-end justify-center overflow-hidden rounded-3xl border-2 shadow-xl backdrop-blur-md", className)}
        {...rest}
      >
        {inside && size && inside(size.width)}
        <AnimatePresence initial={false}>
          <Face key={face} width={wide && avail ? Math.min(WIDE, avail) : 0} max={avail} onSize={onSize}>{children}</Face>
        </AnimatePresence>
      </motion.section>
    </div>
  );
}

/** Número que anda até o valor novo (custo, PM que sobra). Mudou de novo no caminho, segue de onde está. */
export function Num({ value }) {
  const ref = useRef(null);
  const at = useRef(value);
  const calm = useReducedMotion();
  useLayoutEffect(() => {
    if (at.current === value) return undefined;
    if (calm) {
      at.current = value;
      return undefined;
    }
    ref.current.textContent = Math.round(at.current);
    const run = animate(at.current, value, {
      ...SPRING,
      onUpdate: (v) => {
        at.current = v;
        if (ref.current) ref.current.textContent = Math.round(v);
      },
      onComplete: () => {
        at.current = value;
        if (ref.current) ref.current.textContent = value;
      },
    });
    return () => run.stop();
  }, [value, calm]);
  return <span ref={ref} className="tabular-nums">{value}</span>;
}
