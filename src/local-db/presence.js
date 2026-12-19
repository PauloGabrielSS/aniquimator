// Presença: avisa a API se você está com o Aniquimator aberto e em uso
// (online), com a aba em segundo plano ou parado (ausente), ou se saiu.

import { CLOUD } from "./config";
import { api, getSession } from "./session";
import { setLiveBattles } from "./battles";

const BEAT_MS = 25 * 1000;
const HIDDEN_BEAT_MS = 2 * 60 * 1000; // aba oculta: a API espera até 5 min por quem está ausente
const IDLE_MS = 5 * 60 * 1000; // sem mexer por 5 min = ausente

let started = false;
let lastInput = Date.now();
let lastSent = "";
let lastSentAt = 0;

const current = () =>
  document.visibilityState !== "visible" || Date.now() - lastInput > IDLE_MS ? "away" : "online";

function beat(force = false) {
  if (!getSession()) return;
  const state = current();
  if (!force && state === lastSent && Date.now() - lastSentAt < (document.visibilityState === "visible" ? BEAT_MS : HIDDEN_BEAT_MS) - 1000) return;
  lastSent = state;
  lastSentAt = Date.now();
  api("POST", "/api/presence", { state }, { timeoutMs: 15000 }).then((r) => setLiveBattles(r?.battles), () => {});
}

export function startPresence() {
  if (started || !CLOUD || typeof window === "undefined") return;
  started = true;

  const onInput = () => {
    const wasIdle = Date.now() - lastInput > IDLE_MS;
    lastInput = Date.now();
    if (wasIdle) beat(true); // voltou: aparece online na hora
  };
  ["pointerdown", "keydown", "scroll", "touchstart", "mousemove"].forEach((ev) =>
    window.addEventListener(ev, onInput, { passive: true, capture: true })
  );
  document.addEventListener("visibilitychange", () => beat(true));
  window.addEventListener("pagehide", () => {
    const s = getSession();
    if (!s) return;
    // Fechou a aba: some como offline sem esperar o tempo limite.
    api("POST", "/api/presence", { state: "offline" }, { timeoutMs: 3000, keepalive: true }).catch(() => {});
  });

  beat(true);
  // Confere também se ficou parado (vira ausente sem precisar de evento).
  window.setInterval(() => beat(), BEAT_MS);
}

/** online | away | offline de um membro do grupo (usa a presença mais recente). */
export function memberStatus(member, live) {
  if (!member) return "offline";
  if (live && live[member.uid]) return live[member.uid];
  if (member.presence) return member.presence;
  return member.lastSeen && Date.now() - member.lastSeen < 3 * 60 * 1000 ? "online" : "offline";
}

export const STATUS_LABEL = { online: "online", away: "ausente", offline: "offline" };
export const STATUS_DOT = {
  online: "bg-emerald-500",
  away: "bg-amber-400",
  offline: "bg-muted-foreground/40",
};
export const STATUS_TEXT = {
  online: "text-emerald-600 dark:text-emerald-400",
  away: "text-amber-600 dark:text-amber-400",
  offline: "",
};

/** "há 5 min", "há 3 h", "ontem às 21:10", "12 de dez." */
export function lastSeenText(ms) {
  if (!ms) return "";
  const diff = Date.now() - ms;
  if (diff < 60 * 1000) return "agora há pouco";
  if (diff < 60 * 60 * 1000) return `há ${Math.round(diff / 60000)} min`;
  if (diff < 24 * 60 * 60 * 1000) return `há ${Math.round(diff / 3600000)} h`;
  const d = new Date(ms);
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const hm = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === y.toDateString()) return `ontem às ${hm}`;
  if (diff < 7 * 24 * 60 * 60 * 1000) return `${d.toLocaleDateString("pt-BR", { weekday: "long" })} às ${hm}`;
  return `em ${d.toLocaleDateString("pt-BR", { day: "numeric", month: "short" })}`;
}

/** Última vez visto: o mais recente entre a presença ao vivo e o registro do banco. */
export function memberLastSeen(member, live) {
  const a = live?.last?.[member?.uid] || 0;
  const b = member?.lastSeen || 0;
  return Math.max(a, b) || null;
}
