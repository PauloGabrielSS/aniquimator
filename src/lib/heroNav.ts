import { flushSync } from "react-dom";
import { motionLevel } from "./motionPref";

// O retrato e o nome do cartão deslizam até a ficha (e de volta), com a
// transição nativa do navegador. Quem participa marca os elementos com
// data-hero={id} (retrato) e data-hero-name={id} (nome).

type VTDocument = Document & {
  startViewTransition?: (cb: () => Promise<void> | void) => { ready: Promise<void>; finished: Promise<void> };
};

const WAIT_MS = 700; // tempo máximo esperando a tela nova ficar pronta
let list: { path: string; y: number } | null = null;

const path = () => window.location.hash.replace(/^#/, "").split("?")[0] || "/";
const onScreen = (el: Element) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
};
const find = (attr: string, id: string) =>
  ([...document.querySelectorAll(`[${attr}="${CSS.escape(id)}"]`)] as HTMLElement[]).find(onScreen) || null;

function tag(id: string) {
  const els = [
    ["data-hero", "hero-photo"],
    ["data-hero-name", "hero-name"],
  ].map(([attr, name]) => {
    const el = find(attr, id);
    if (el) el.style.setProperty("view-transition-name", name);
    return el;
  });
  return () => els.forEach((el) => el?.style.removeProperty("view-transition-name"));
}

/** Troca de página levando junto o retrato de `id`. `go` faz a navegação. */
export function heroNavigate(id: string, go: () => void) {
  const from = { path: path(), y: window.scrollY };
  // Na volta para a lista, retoma a altura em que ela estava; senão, começa do topo.
  let target = 0;
  const place = () => {
    target = list && list.path === path() ? list.y : 0;
    list = from;
    window.scrollTo({ top: target, behavior: "instant" as ScrollBehavior });
  };
  const doc = document as VTDocument;
  const level = motionLevel();
  if (!doc.startViewTransition || level === "off" || document.visibilityState !== "visible") {
    go();
    setTimeout(() => path() !== from.path && place(), 0);
    return;
  }
  const morph = level === "full";
  let untag = morph ? tag(id) : () => {};
  document.documentElement.classList.add("aq-hero");
  const vt = doc.startViewTransition(async () => {
    untag();
    untag = () => {};
    flushSync(go);
    if (path() === from.path) return;
    const limit = Date.now() + WAIT_MS;
    place();
    // Espera o retrato aparecer na tela (na lista, a rolagem só alcança depois que os cartões existem).
    const ready = () => find("data-hero", id);
    while (!ready() && Date.now() < limit) {
      await new Promise((r) => setTimeout(r, 16));
      window.scrollTo({ top: target, behavior: "instant" as ScrollBehavior });
    }
    if (morph) untag = tag(id);
    const img = ready();
    const pic = img instanceof HTMLImageElement ? img : img?.querySelector("img");
    if (pic) await Promise.race([pic.decode().catch(() => {}), new Promise((r) => setTimeout(r, 120))]);
  });
  vt.ready.catch(() => {});
  vt.finished
    .catch(() => {})
    .finally(() => {
      untag();
      document.documentElement.classList.remove("aq-hero");
    });
}
