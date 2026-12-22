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
