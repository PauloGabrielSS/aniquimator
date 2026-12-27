// No app para Windows: avisos do sistema, ícone piscando e contador na barra
// de tarefas. No navegador (e em apps antigos, sem esses membros) nada acontece.
import { desktop } from "./desktop";

const W = typeof window !== "undefined" ? window : undefined;
/** A mini-janela do app (rota /mini): não avisa nem conta nada, quem faz isso é a janela principal. */
export const IS_MINI = !!W && /^#\/mini(\/|\?|$)/.test(W.location.hash);
/** Tela para os jogadores (rota /tv/:mesa): sem o resto do site. */
export const IS_TV = !!W && /^#\/(tv|mapa)\//.test(W.location.hash);
/** Outra janela do app (?janela=extra ou tv): mostra o site, mas avisos, Discord e presença ficam com a principal. */
export const IS_AUX = !!W && /(^|[?&])janela=(extra|tv)(&|$)/.test(W.location.search.slice(1));
/** Ficha completa embutida na tela de combate do jogador (iframe com ?embed=1): só a página, sem a barra do site. */
export const IS_EMBED = !!W && W.self !== W.top && /[?&]embed=1(&|$)/.test(W.location.hash);
/** Janela que só mostra um painel, sem menu nem barra do site. */
export const IS_PANEL = IS_MINI || IS_TV;
export const hasOsNotice = !!desktop?.notify && !IS_PANEL && !IS_AUX;

const opens = new Map<string, () => void>();
let wired = false;
function wire() {
  if (wired || !desktop?.onNotifyClick) return;
  wired = true;
  desktop.onNotifyClick((key) => opens.get(key)?.());
}

/** Só https: o app baixa a foto para pôr no aviso. Caminhos da API viram endereço completo. */
function absolute(pic?: string) {
  if (!pic) return undefined;
  try {
    const url = new URL(pic, window.location.href);
    return url.protocol === "https:" ? url.href : undefined;
  } catch {
    return undefined;
  }
}

export interface OsNotice {
  key: string;
  title: string;
  body?: string;
  picture?: string;
  /** Também pisca o ícone na barra de tarefas (sua vez, pedido para você). */
  flash?: boolean;
  open?: () => void;
}

/**
 * Aviso do Windows. O app só mostra quando a janela principal não está na
 * frente. Devolve true quando o app cuidou do aviso.
 */
export function osNotify(n: OsNotice) {
  if (!hasOsNotice) return false;
  wire();
  if (n.open) {
    opens.delete(n.key);
    opens.set(n.key, n.open);
    if (opens.size > 50) opens.delete(opens.keys().next().value as string);
  }
  desktop!.notify!({ key: n.key, title: n.title, body: n.body, picture: absolute(n.picture), flash: n.flash }).catch(() => {});
  return true;
}

/** Só pisca o ícone (quando o aviso do site já basta). */
export function osAttention() {
  if (hasOsNotice) desktop?.attention?.().catch(() => {});
}

/** Bolinha vermelha com o número, desenhada aqui porque o app não tem onde desenhar texto. */
function badgeImage(count: number) {
  try {
    const c = document.createElement("canvas");
    c.width = c.height = 32;
    const g = c.getContext("2d");
    if (!g) return null;
    g.fillStyle = "#e11d48";
    g.beginPath();
    g.arc(16, 16, 15, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = "#fff";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const text = count > 9 ? "9+" : String(count);
    g.font = `bold ${text.length > 1 ? 17 : 21}px system-ui, sans-serif`;
    g.fillText(text, 16, 17);
    return c.toDataURL("image/png");
  } catch {
    return null;
  }
}

let lastBadge = -1;
/** Contador no ícone da barra de tarefas (0 tira). */
export function osBadge(count: number) {
  if (!hasOsNotice || !desktop?.setBadge || count === lastBadge) return;
  lastBadge = count;
  desktop.setBadge(count, count ? badgeImage(count) : null).catch(() => {});
}
