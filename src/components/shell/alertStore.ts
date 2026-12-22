import * as React from "react";
import { a11y } from "@/lib/a11y";
import { osNotify } from "@/lib/desktopNotify";

/** Aviso em pop-up: some sozinho; tocar abre o assunto. A mesma `key` troca o aviso anterior. */
export interface Alert {
  key: string;
  icon: React.ElementType;
  tone?: "primary" | "combat" | "gift";
  picture?: string;
  title: string;
  text?: string;
  open?: () => void;
  ms?: number;
  /** No app para Windows: também pisca o ícone (pedido para você). */
  flash?: boolean;
}
interface Live extends Alert {
  /** Muda a cada aparição: recomeça a contagem. */
  n: number;
  left: number;
  since: number;
}

const MAX = 3;
const MS = 7000;
let items: Live[] = [];
let count = 0;
const timers = new Map<string, number>();
const listeners = new Set<() => void>();
const set = (next: Live[]) => {
  items = next;
  listeners.forEach((fn) => fn());
};
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
export const useAlerts = () => React.useSyncExternalStore(subscribe, () => items);

export function closeAlert(key: string) {
  window.clearTimeout(timers.get(key));
  timers.delete(key);
  if (items.some((a) => a.key === key)) set(items.filter((a) => a.key !== key));
}
export function popAlert(alert: Alert) {
  if (!on) return;
  systemNotify(alert);
  const ms = alert.ms || MS;
  const rest = items.filter((a) => a.key !== alert.key);
  rest.slice(0, Math.max(0, rest.length - MAX + 1)).forEach((a) => closeAlert(a.key));
  set([...rest.slice(-(MAX - 1)), { ...alert, ms, n: ++count, left: ms, since: Date.now() }]);
  window.clearTimeout(timers.get(alert.key));
  // "Avisos ficam na tela" (acessibilidade): sem contagem, só saem quando a pessoa fecha.
  if (a11y("stickyAlerts")) return;
  timers.set(alert.key, window.setTimeout(() => closeAlert(alert.key), ms));
}
/** Com o ponteiro em cima, a contagem para; ao sair, continua de onde estava. */
export function holdAlert(key: string) {
  const a = items.find((x) => x.key === key);
  if (!a || !timers.has(key)) return;
  window.clearTimeout(timers.get(key));
  timers.delete(key);
  a.left = Math.max(1200, a.left - (Date.now() - a.since));
}
export function releaseAlert(key: string) {
  const a = items.find((x) => x.key === key);
  if (!a || timers.has(key) || a11y("stickyAlerts")) return;
  a.since = Date.now();
  timers.set(key, window.setTimeout(() => closeAlert(key), a.left));
}

/* ---------- Ligado ou desligado, neste aparelho ---------- */

const KEY = "aniq.alerts";
let on = (() => {
  try {
    return localStorage.getItem(KEY) !== "0";
  } catch {
    return true;
  }
})();
export const useAlertsOn = () => React.useSyncExternalStore(subscribe, () => on);
export function setAlertsOn(next: boolean) {
  on = next;
  try {
    localStorage.setItem(KEY, next ? "1" : "0");
  } catch {
    /* vale só até fechar a página */
  }
  if (!next) items.forEach((a) => window.clearTimeout(timers.get(a.key)));
  if (!next) timers.clear();
  set(next ? [...items] : []);
}

/* ---------- Notificação do sistema, com a página em segundo plano ---------- */

const SYS_KEY = "aniq:systemNotify";
let sys = (() => {
  try {
    return localStorage.getItem(SYS_KEY) === "1";
  } catch {
    return false;
  }
})();
const canNotify = () => typeof window !== "undefined" && "Notification" in window;
export const useSystemNotifyOn = () => React.useSyncExternalStore(subscribe, () => sys && canNotify() && Notification.permission === "granted");
/** Liga pedindo a permissão do navegador. Devolve se ficou ligado. */
export async function setSystemNotifyOn(next: boolean) {
  if (next && canNotify() && Notification.permission !== "granted") {
    const got = await Notification.requestPermission().catch(() => "denied");
    if (got !== "granted") next = false;
  }
  sys = next && canNotify();
  try {
    localStorage.setItem(SYS_KEY, sys ? "1" : "0");
  } catch {
    /* vale só até fechar a página */
  }
  set([...items]);
  return sys;
}
export const systemNotifyBlocked = () => canNotify() && Notification.permission === "denied";
function systemNotify(alert: Alert) {
  // No app, o aviso é do Windows e só aparece com a janela fora da frente.
  if (osNotify({ key: alert.key, title: alert.title, body: alert.text, picture: alert.picture, flash: alert.flash, open: alert.open })) return;
  if (!sys || !canNotify() || Notification.permission !== "granted" || !document.hidden) return;
  try {
    const n = new Notification(alert.title, { body: alert.text || "", icon: alert.picture || "/logo192.png", tag: alert.key });
    n.onclick = () => {
      window.focus();
      alert.open?.();
      n.close();
    };
  } catch {
    /* alguns celulares só notificam pelo service worker: fica o aviso na página */
  }
}

/* ---------- O que este aparelho já avisou ---------- */

const SEEN = "aniq.alerts.seen";
/** true só na primeira vez que esta marca aparece neste aparelho. */
export function firstTime(mark: string) {
  try {
    const list: string[] = JSON.parse(localStorage.getItem(SEEN) || "[]");
    if (list.includes(mark)) return false;
    localStorage.setItem(SEEN, JSON.stringify([...list, mark].slice(-200)));
  } catch {
    /* sem armazenamento: avisa de novo na próxima visita */
  }
  return true;
}
