import { motionLevel } from "./motionPref";

// Movimentos curtos da ficha moderna que ligam um toque ao que mudou: a ilha que cresce do botão, o item que
// voa até o lugar, o ponto gasto que sobe e a lista em cascata. Só enfeitam: nada espera por eles.
// Com animações suaves, a cascata só aparece aos poucos e o resto fica parado; desligadas, nada se move.

const OUT = "cubic-bezier(0.23, 1, 0.32, 1)";
const IN_OUT = "cubic-bezier(0.77, 0, 0.175, 1)";
const full = () => motionLevel() === "full" && typeof Element !== "undefined" && !!Element.prototype.animate;

/* ---------- De onde veio o clique ---------- */

const FRESH = 700; // ms: depois disso, o clique já não explica o que abriu
let press = null;
if (typeof document !== "undefined")
  document.addEventListener("click", (e) => {
    // `detail` 0 é o teclado: atalhos abrem direto, sem viagem.
    const el = e.detail ? e.target.closest?.('button, a, [role="button"]') : null;
    const r = el?.getBoundingClientRect();
    press = r ? { x: r.left + r.width / 2, y: r.top + r.height / 2, at: Date.now() } : null;
  }, true);

/** Centro do botão que acabou de ser clicado, ou null. */
export const lastPress = () => (press && Date.now() - press.at < FRESH ? press : null);

/* ---------- Cópias que voam por cima da página ---------- */

function floating(el, r, z = 1100) {
  const box = document.createElement("div");
  box.className = "tw";
  box.setAttribute("aria-hidden", "true");
  Object.assign(box.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, zIndex: z, pointerEvents: "none" });
  box.append(el);
  document.body.append(box);
  return box;
}
const play = (box, frames, options) => {
  const done = () => box.remove();
  box.animate(frames, { fill: "forwards", ...options }).finished.then(done, done);
};

const seen = (el) => {
  const r = el?.getBoundingClientRect();
  return r && r.width && r.height ? r : null;
};
const inView = (r) => r.bottom > 0 && r.top < window.innerHeight;
const gearAt = (key, place) => seen([...document.querySelectorAll(`[data-gear-at="${place}"]`)].find((el) => el.dataset.gear === key));

/**
 * O item equipado vai da mochila (ou do botão clicado) até o lugar no corpo; guardado, faz o caminho de volta.
 * Chame antes de mudar a ficha. As pontas são os elementos com `data-gear` (a chave do item) e `data-gear-at`
 * ("slot" ou "bag"). Sem um deles na tela, não acontece nada; fora da vista, o nome segue até a borda.
 */
export function flyGear(key, want, name) {
  if (!full() || !name) return;
  const start = gearAt(key, want ? "bag" : "slot");
  const p = lastPress();
  const from = start && inView(start) ? { x: start.left + start.width / 2, y: start.top + Math.min(start.height / 2, 28) } : p;
  if (!from) return;
  // Dois quadros: o React já pôs o item no lugar novo.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const to = gearAt(key, want ? "slot" : "bag");
    if (!to) return;
    const pill = document.createElement("span");
    pill.className = "block max-w-56 truncate rounded-full border border-primary bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground";
    pill.textContent = name;
    const box = floating(pill, { left: 0, top: 0 });
    const { width: w, height: h } = box.getBoundingClientRect();
    const at = (x, y) => `translate(${Math.round(x - w / 2)}px, ${Math.round(y - h / 2)}px)`;
    const end = at(to.left + to.width / 2, Math.max(24, Math.min(window.innerHeight - 24, to.top + to.height / 2)));
    play(box, [
      { opacity: 1, transform: at(from.x, from.y), easing: IN_OUT },
      { opacity: 1, transform: end, offset: 0.8 },
      { opacity: 0, transform: `${end} scale(0.94)` },
    ], { duration: 420 });
  }));
}

/** O ponto gasto: uma cópia do ícone sobe, tomba e some. */
export function spendTrail(icon) {
  const r = full() && seen(icon);
  if (!r || !inView(r)) return;
  const copy = icon.cloneNode(true);
  Object.assign(copy.style, { width: `${r.width}px`, height: `${r.height}px`, display: "block" });
  play(floating(copy, r, 1210), [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translate(10px, -30px) rotate(18deg) scale(1.25)" }], { duration: 520, easing: OUT });
}

/** Itens de uma lista que entram um depois do outro. Os de baixo não esperam: do nono em diante, todos juntos. */
export function cascade(items) {
  const level = motionLevel();
  if (level === "off") return;
  [...items].forEach((el, i) =>
    el.animate?.(level === "full" ? [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }] : [{ opacity: 0 }, { opacity: 1 }], {
      duration: 240,
      delay: level === "full" ? [0, 40, 70, 95, 115, 130, 145, 155][i] ?? 165 : 0,
      easing: OUT,
      fill: "backwards",
    })
  );
}
