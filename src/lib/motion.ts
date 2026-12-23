// Movimento do site num lugar só, seguindo a ideia das molas da Apple:
// - SPRING: padrão da interface, sem quique (criticamente amortecida), ~0,35 s.
// - SPRING_FLICK: um pouco de quique, só quando o gesto trouxe impulso (soltar o que foi arrastado).
// - SORT_TRANSITION / DROP_ANIMATION: o mesmo para as listas que se reorganizam (dnd-kit usa CSS).
// Com "Animações suaves" ou "desligadas", o MotionConfig e o CSS do site já cortam o movimento.

export const SPRING = { type: "spring", bounce: 0, duration: 0.35 } as const;
export const SPRING_FLICK = { type: "spring", bounce: 0.15, duration: 0.4 } as const;

/** A mola sem quique em CSS (a mesma curva de --aq-spring no tailwind.css). */
export const SPRING_CSS = "linear(0, 0.09, 0.263, 0.441, 0.593, 0.711, 0.8, 0.863, 0.908, 0.938, 0.959, 0.973, 0.982, 0.989, 0.993, 0.995, 0.997, 0.998, 1)";
export const SORT_TRANSITION = { duration: 380, easing: SPRING_CSS };
export const DROP_ANIMATION = { duration: 380, easing: SPRING_CSS };

/**
 * Onde um gesto solto pararia, pelo impulso (a mesma conta da Apple para rolagem).
 * `velocity` em px/s; desaceleração 0,99 dá um lançamento curto e firme.
 */
export const project = (velocity: number, deceleration = 0.99) => ((velocity / 1000) * deceleration) / (1 - deceleration);

/** Resistência elástica: quanto mais passa do limite, menos o elemento acompanha. */
export const rubberband = (overshoot: number, dimension: number, constant = 0.55) => (overshoot * dimension * constant) / (dimension + constant * Math.abs(overshoot));

type Box = { left: number; right: number; top: number; bottom: number; width?: number; height?: number };
/**
 * Modificador do dnd-kit: dentro da caixa o item acompanha 1:1; passando da borda,
 * resiste como elástico (rubberband) em vez de parar seco. `axes` "x", "y" ou "xy";
 * o eixo de fora fica travado.
 */
export function rubberbandInside(transform: { x: number; y: number; scaleX: number; scaleY: number }, r: Box | null | undefined, box: Box | null | undefined, axes: "x" | "y" | "xy" = "xy") {
  if (!r || !box) return transform;
  const soft = (v: number, min: number, max: number, size: number) => (v < min ? min + rubberband(v - min, size) : v > max ? max + rubberband(v - max, size) : v);
  const w = r.width || r.right - r.left;
  const h = r.height || r.bottom - r.top;
  return {
    ...transform,
    x: axes.includes("x") ? soft(transform.x, box.left - r.left, box.right - r.right, w) : 0,
    y: axes.includes("y") ? soft(transform.y, box.top - r.top, box.bottom - r.bottom, h) : 0,
  };
}
/** Lista vertical: resiste ao passar do começo ou do fim da lista. */
export const rubberbandListY = ({ transform, draggingNodeRect, containerNodeRect }: any) => rubberbandInside(transform, draggingNodeRect, containerNodeRect, "y");
