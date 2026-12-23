// Barra de título integrada do app para Windows (a partir da 1.0.7): a barra do
// sistema some, os botões da janela ficam por cima do topo do site, e o topo
// passa a arrastar a janela. Aqui o site marca <html data-titlebar> (o CSS cuida
// da área de arrastar e do espaço dos botões) e manda ao app a cor do fundo e do
// texto, para os botões combinarem com o tema. Só na janela principal.
import { desktop, type DesktopState } from "./desktop";
import { IS_AUX, IS_PANEL } from "./desktopNotify";

/** Qualquer cor CSS (oklch, color-mix...) em #rrggbb, pintada sobre `under`. */
function toHex(color: string, under = "#ffffff") {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 1;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return null;
    g.fillStyle = under;
    g.fillRect(0, 0, 1, 1);
    g.fillStyle = color;
    g.fillRect(0, 0, 1, 1);
    const [r, gr, b] = g.getImageData(0, 0, 1, 1).data;
    return `#${[r, gr, b].map((x) => x.toString(16).padStart(2, "0")).join("")}`;
  } catch {
    return null;
  }
}

let last = "";
function sync() {
  if (!desktop?.setTitleBar) return;
  const css = getComputedStyle(document.documentElement);
  const bg = toHex(css.getPropertyValue("--background").trim() || "#eff1ee");
  const fg = toHex(css.getPropertyValue("--foreground").trim() || "#1b1f1d", bg || "#ffffff");
  if (!bg || !fg || `${bg}${fg}` === last) return;
  last = `${bg}${fg}`;
  desktop.setTitleBar({ color: bg, symbol: fg }).catch(() => {});
}

function turnOn(height: number) {
  const root = document.documentElement;
  root.dataset.titlebar = "";
  root.style.setProperty("--aq-titlebar-h", `${height}px`);
  sync();
  // O tema muda variáveis e classes no <html> (e às vezes no <body>): confere de novo.
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(sync);
  };
  const watch = new MutationObserver(later);
  watch.observe(root, { attributes: true, attributeFilter: ["class", "style", "data-theme", "data-palette"] });
  if (document.head) watch.observe(document.head, { childList: true, subtree: true, characterData: true });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", later);
}

/** Chamado uma vez ao abrir o site. */
export function setupTitleBar() {
  if (!desktop?.setTitleBar || IS_AUX || IS_PANEL) return;
  desktop
    .getState()
    .then((s: (DesktopState & { titleBar?: { now: string; height: number } }) | null) => {
      if (s?.titleBar?.now === "integrated") turnOn(s.titleBar.height || 40);
    })
    .catch(() => {});
}
