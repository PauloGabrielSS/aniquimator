// Histórico de combates neste aparelho: os combates das mesas que a pessoa viu abertos
// e que depois foram encerrados. Fica só no localStorage (não vai para a conta).
import { useEffect, useSyncExternalStore } from "react";
import { liveBattlesReady, useLiveBattles } from "@local-db/battles";

const KEY = "aniq.combatHistory";
const MAX = 60;
const subs = new Set();

function read() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
let list = typeof window === "undefined" ? [] : read();

function write(next) {
  list = next.slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* sem armazenamento: o histórico vale só nesta aba */
  }
  subs.forEach((f) => f());
}

if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      list = read();
      subs.forEach((f) => f());
    }
  });

export const useCombatHistory = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => list
  );

export const removeFromHistory = (key) => write(list.filter((x) => x.key !== key));
export const clearHistory = () => write(list.filter((x) => !x.endedAt));

/**
 * Acompanha os combates abertos: guarda os que aparecem e marca como encerrados
 * os que somem da lista. Montado uma vez, no app.
 */
export function CombatHistoryRecorder() {
  const live = useLiveBattles();
  useEffect(() => {
    if (!liveBattlesReady()) return;
    const now = Date.now();
    // Só os combates em que a pessoa joga: os do mestre continuam na lista como encontros.
    const open = new Map(live.filter((b) => b.encounterId && !b.own).map((b) => [`${b.groupId}~${b.encounterId}`, b]));
    let changed = false;
    const next = list.map((x) => {
      const b = open.get(x.key);
      if (b) {
        open.delete(x.key);
        const upd = { ...x, title: b.title || x.title, round: b.round || x.round, img: b.img || x.img, icon: b.icon || x.icon, lastSeen: now, endedAt: undefined };
        if (JSON.stringify(upd) !== JSON.stringify({ ...x, lastSeen: now })) changed = true;
        return upd;
      }
      if (!x.endedAt) {
        changed = true;
        return { ...x, endedAt: now };
      }
      return x;
    });
    for (const [key, b] of open) {
      changed = true;
      next.unshift({ key, groupId: b.groupId, encounterId: b.encounterId, title: b.title || "Combate", round: b.round || 1, img: b.img, icon: b.icon, firstSeen: now, lastSeen: now });
    }
    if (changed) write(next);
  }, [live]);
  return null;
}
