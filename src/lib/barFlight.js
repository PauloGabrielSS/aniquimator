import { motionLevel } from "@/lib/motionPref";
import { SPRING_CSS } from "@/lib/motion";

/**
 * PV, PM e PI "voam" do topo da ficha para o card Controles (modo Combate) e voltam.
 * Na troca de modo, cópias das três barras saem de onde estavam e pousam nas barras
 * do outro lugar, que ficam invisíveis até o pouso (html[data-bar-flight]).
 * Barras marcadas com data-fly-slot ("hero" | "controls") e data-fly (hp | mp | ip).
 * Sem animação completa, ou se as barras de origem não estão na tela, não faz nada.
 */
const KINDS = ["hp", "mp", "ip"];
const find = (slot, k) => document.querySelector(`[data-fly-slot="${slot}"][data-fly="${k}"]`);
const onScreen = (r) => r.bottom > 0 && r.top < window.innerHeight && r.width > 0;
let running = null;

export function startBarFlight(toSlot) {
  if (typeof document === "undefined" || motionLevel() !== "full") return;
  running?.();
  const fromSlot = toSlot === "controls" ? "hero" : "controls";
  const src = KINDS.map((k) => find(fromSlot, k));
  if (src.some((el) => !el)) return;
  const real = src.map((el) => el.getBoundingClientRect());
  // Origem fora da tela (Controles mais abaixo, na volta): a cópia nasce na beira de baixo,
  // apagada, e acende no caminho.
  const hidden = real.map((r) => !onScreen(r));
  const rects = real.map((r, i) => (hidden[i] ? new DOMRect(r.left, window.innerHeight + 8, r.width, r.height) : r));

  const html = document.documentElement;
  html.dataset.barFlight = toSlot;
  const clones = src.map((el, i) => {
    const track = el.querySelector("[data-track]") || el;
    const fill = track.querySelector("[data-fill]");
    const r = rects[i];
    const c = document.createElement("div");
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = `position:fixed;z-index:70;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;border-radius:999px;overflow:hidden;opacity:${hidden[i] ? 0 : 1};background:${getComputedStyle(track).backgroundColor}`;
    const f = document.createElement("div");
    const frac = fill && track.offsetWidth ? fill.offsetWidth / track.offsetWidth : 1;
    f.style.cssText = `position:absolute;inset:0 auto 0 0;width:${frac * 100}%;border-radius:999px;background:${fill ? getComputedStyle(fill).backgroundColor : "currentColor"}`;
    c.appendChild(f);
    document.body.appendChild(c);
    // Sobe um tico enquanto o outro lugar aparece.
    c.animate([{ transform: "translate(0px, 0px)" }, { transform: "translate(0px, -3px)" }], { duration: 160, fill: "forwards", easing: "ease-out" });
    return c;
  });

  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    clones.forEach((c) => c.remove());
    if (html.dataset.barFlight === toSlot) delete html.dataset.barFlight;
    running = null;
  };
  running = finish;
  const safety = window.setTimeout(finish, 2500);

  // Espera as barras de destino existirem e pararem de se mexer (entrada dos cards, rolagem).
  let last = null;
  let still = 0;
  const started = performance.now();
  const wait = () => {
    if (done) return;
    const dst = KINDS.map((k) => find(toSlot, k));
    const now = dst.every(Boolean) ? dst.map((el) => el.getBoundingClientRect()) : null;
    if (now && last && now.every((r, i) => Math.abs(r.top - last[i].top) < 0.5 && Math.abs(r.left - last[i].left) < 0.5)) still++;
    else still = 0;
    last = now;
    if (now && (still >= 2 || performance.now() - started > 1200)) return fly(now);
    if (performance.now() - started > 1600) return finish();
    requestAnimationFrame(wait);
  };
  const fly = (to) => {
    // Só transform e opacity (fica no compositor): a cópia não muda left/top/width/height,
    // ela se desloca e estica a partir do canto de cima à esquerda.
    const anims = clones.map((c, i) => {
      const a = rects[i];
      const b = to[i];
      const away = !onScreen(b);
      if (away && hidden[i]) return Promise.resolve();
      c.getAnimations().forEach((x) => x.cancel());
      c.style.transformOrigin = "0 0";
      const sx = b.width / a.width || 1;
      const sy = b.height / a.height || 1;
      return c.animate(
        [
          { transform: "translate(0px, -3px) scale(1, 1)", opacity: hidden[i] ? 0 : 1 },
          { transform: `translate(${b.left - a.left}px, ${b.top - a.top}px) scale(${sx}, ${sy})`, opacity: away ? 0 : 1 },
        ],
        { duration: 560, delay: i * 70, easing: SPRING_CSS, fill: "forwards" }
      ).finished;
    });
    Promise.all(anims).then(() => {
      window.clearTimeout(safety);
      // As barras de verdade aparecem e as cópias somem no mesmo quadro.
      finish();
    }, finish);
  };
  requestAnimationFrame(wait);
}
