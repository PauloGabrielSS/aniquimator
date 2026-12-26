// Efeitos depois do clique: ondulação, faíscas, confete, voar até um destino, tremer e pulinho.
// Tudo fora do React (elementos soltos no body com a Web Animations API), então não trava a tela
// nem depende do estado do componente. Com animação suave ou desligada, nada se move.
import { motionLevel } from "@/lib/motionPref";

const full = () => typeof document !== "undefined" && typeof Element.prototype.animate === "function" && motionLevel() === "full";
const center = (el: Element) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, r };
};
const piece = (css: Partial<CSSStyleDeclaration>) => {
  const s = document.createElement("span");
  s.setAttribute("aria-hidden", "true");
  Object.assign(s.style, { position: "fixed", pointerEvents: "none", zIndex: "9999", ...css });
  document.body.appendChild(s);
  return s;
};
const themeColors = () => {
  const cs = getComputedStyle(document.documentElement);
  const v = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
  return [v("--primary", "#0f6e56"), "#ef9f27", "#d4537e", "#7f77dd", "#1d9e75", "#378add"];
};

/** Onda que sai do ponto do toque. O elemento precisa de `data-ripple` (ganha overflow hidden). */
export function ripple(el: HTMLElement, e: { clientX: number; clientY: number }) {
  if (!full()) return;
  const r = el.getBoundingClientRect();
  const d = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
  const w = document.createElement("span");
  w.className = "aq-ripple-wave";
  w.setAttribute("aria-hidden", "true");
  Object.assign(w.style, { width: `${d}px`, height: `${d}px`, left: `${e.clientX - r.left - d / 2}px`, top: `${e.clientY - r.top - d / 2}px` });
  el.appendChild(w);
  setTimeout(() => w.remove(), 600);
}

let installed = false;
/** Liga a ondulação em todo elemento com `data-ripple` (uma vez, no app). */
export function installRipple() {
  if (installed || typeof document === "undefined") return;
  installed = true;
  document.addEventListener(
    "pointerdown",
    (e) => {
      const el = (e.target as Element | null)?.closest?.("[data-ripple]") as HTMLElement | null;
      if (el && !(el as HTMLButtonElement).disabled && el.getAttribute("aria-disabled") !== "true") ripple(el, e);
    },
    { passive: true }
  );
}

/** Faíscas saindo do elemento (cura, efeito aceito). */
export function sparks(el: Element | null, colors?: string[]) {
  if (!el || !full()) return;
  const { x, y } = center(el);
  const cols = colors || ["#5dcaa5", "#9fe1cb", "#afa9ec", "#ed93b1"];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
    const d = 26 + Math.random() * 26;
    const s = piece({ left: `${x - 3}px`, top: `${y - 3}px`, width: "6px", height: "6px", borderRadius: "9999px", background: cols[i % cols.length] });
    s.animate([{ transform: "translate(0,0) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px,${Math.sin(a) * d}px) scale(0.3)`, opacity: 0 }], {
      duration: 520 + Math.random() * 160,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
      fill: "forwards",
    }).onfinish = () => s.remove();
  }
}

/** Confete: só para marcos raros (vitória, subir de nível). */
export function confetti(el?: Element | null) {
  if (!full()) return;
  const c = el ? center(el) : { x: innerWidth / 2, y: innerHeight * 0.6 };
  const cols = themeColors();
  for (let i = 0; i < 48; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 0.9;
    const v = 120 + Math.random() * 160;
    const s = piece({ left: `${c.x - 3}px`, top: `${c.y - 5}px`, width: "6px", height: "10px", borderRadius: "2px", background: cols[i % cols.length] });
    const dx = Math.cos(a) * v;
    const dy = Math.sin(a) * v;
    s.animate(
      [
        { transform: "translate(0,0) rotate(0)", opacity: 1 },
        { transform: `translate(${dx * 0.8}px,${dy}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px,${dy + 140}px) rotate(${Math.random() * 720 - 360}deg)`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 400, easing: "cubic-bezier(0.2, 0.6, 0.4, 1)", fill: "forwards" }
    ).onfinish = () => s.remove();
  }
}

/** Reinicia uma animação de classe (tremer, pulinho, entrar). */
function replay(el: Element | null, cls: string) {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
  setTimeout(() => el.classList.remove(cls), 500);
}
/** Tremida de "não dá": sem pontos, sem PM, não é a vez. */
export const shake = (el: Element | null) => replay(el, "aq-nope");
/** Pulinho no destino (mochila, contador). */
export const bump = (el: Element | null) => replay(el, "aq-bump");

/**
 * Um marcador voa de `from` até `to` (o item que vai para a mochila). `to` pode ser um seletor;
 * sem destino na tela, nada acontece. Ao chegar, o destino dá um pulinho.
 */
export function flyTo(from: Element | null, to: Element | string | null, img?: string, opts: { color?: string; size?: number; round?: boolean } = {}) {
  const target = typeof to === "string" ? nearestVisible(to, from) : to;
  if (!from || !target) return;
  if (!full()) return bump(target);
  const a = center(from);
  const b = center(target);
  const z = opts.size || 28;
  const s = piece({
    left: `${a.x - z / 2}px`,
    top: `${a.y - z / 2}px`,
    width: `${z}px`,
    height: `${z}px`,
    borderRadius: opts.round ? "9999px" : "8px",
    background: img ? `center / cover no-repeat url("${img.replace(/"/g, "%22")}")` : opts.color || "var(--primary)",
    boxShadow: "0 6px 16px -6px rgb(0 0 0 / 0.4)",
  });
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  s.animate(
    [
      { transform: "translate(0,0) scale(1)", opacity: 1 },
      { transform: `translate(${dx * 0.5}px,${dy * 0.5 - 40}px) scale(0.9)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px,${dy}px) scale(0.4)`, opacity: 0.3 },
    ],
    { duration: 560, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" }
  ).onfinish = () => {
    s.remove();
    bump(target);
  };
}

/** O elemento visível (na tela) mais perto de `from` entre os que casam com o seletor. */
export function nearestVisible(selector: string, from?: Element | null) {
  const o = from ? center(from) : { x: innerWidth / 2, y: innerHeight / 2 };
  let best: Element | null = null;
  let dist = Infinity;
  document.querySelectorAll(selector).forEach((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return;
    const d = Math.hypot(r.left + r.width / 2 - o.x, r.top + r.height / 2 - o.y);
    if (d < dist) (dist = d), (best = el);
  });
  return best;
}

/** Círculo de runas: dois anéis (um tracejado) saem do botão girando, na cor do feitiço. */
export function castRings(el: Element | null, color = "var(--primary)", strong = false) {
  if (!el || !full()) return;
  const { x, y, r } = center(el);
  const d = Math.max(r.width, r.height) * (strong ? 1.9 : 1.5);
  [0, 1, ...(strong ? [2] : [])].forEach((k) => {
    const s = piece({ left: `${x - d / 2}px`, top: `${y - d / 2}px`, width: `${d}px`, height: `${d}px`, borderRadius: "9999px", border: `1.5px ${k === 1 ? "dashed" : "solid"} ${color}` });
    s.animate(
      [
        { transform: "scale(0.35) rotate(0deg)", opacity: 0.95 },
        { transform: `scale(${1.5 + k * 0.25}) rotate(${k === 1 ? -130 : 100}deg)`, opacity: 0 },
      ],
      { duration: 700 + k * 180, delay: k * 70, easing: "cubic-bezier(0.23, 1, 0.32, 1)", fill: "both" }
    ).onfinish = () => s.remove();
  });
}

/** Mana saindo: uma bolinha vai do botão até a barra de PM visível mais perto. */
export const manaOrb = (el: Element | null) => flyTo(el, '[data-stat="mp"]', undefined, { color: "var(--aq-mp, #0284c7)", size: 12, round: true });

/** Carregar e soltar: o botão enche por `ms` e só então a ação acontece (sem animação, na hora). */
export function charge(el: HTMLElement | null, run: () => void, ms = 450) {
  if (!el || !full()) return run();
  el.style.setProperty("--aq-charge-ms", `${ms}ms`);
  el.setAttribute("data-charging", "");
  setTimeout(() => {
    el.removeAttribute("data-charging");
    run();
    sparks(el, ["#fff", "color-mix(in oklab, var(--aq-spell, var(--primary)) 70%, white)"]);
  }, ms);
}
