// Combate aberto para a mesa: o mestre publica, os jogadores acompanham.
import { useEffect, useState, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/battle`;

/* ---------- Combates abertos nos meus grupos (vêm com o sinal de presença) ---------- */

let live = []; // [{ groupId, title, openedAt, encounterId? }]
const listeners = new Set();
export function setLiveBattles(list) {
  const next = Array.isArray(list) ? list : [];
  if (JSON.stringify(next) === JSON.stringify(live)) return;
  live = next;
  listeners.forEach((fn) => fn());
}
const patchLive = (gid, entry) => setLiveBattles([...live.filter((b) => b.groupId !== gid), ...(entry ? [{ groupId: gid, ...entry }] : [])]);

export function useLiveBattles() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => live
  );
}

/* ---------- Mestre ---------- */

export async function publishBattle(groupId, encounterId, battle, open = false) {
  const res = await api("PUT", path(groupId), { encounterId, battle, open }, { timeoutMs: 20000 });
  patchLive(groupId, { title: battle.title, openedAt: res.openedAt, encounterId });
  return res;
}

export async function closeBattle(groupId, encounterId) {
  await api("DELETE", `${path(groupId)}?encounter=${encodeURIComponent(encounterId)}`);
  patchLive(groupId, null);
}

/* ---------- Jogador ---------- */

/** { battle, loaded, offline }: battle é null quando não há combate aberto. */
export function useBattle(groupId, ms = 3000) {
  const [state, setState] = useState({ battle: null, loaded: false, offline: false });
  useEffect(() => {
    if (!CLOUD || !groupId) return undefined;
    let alive = true;
    let busy = false;
    let version = "";
    const load = () => {
      if (busy || document.visibilityState !== "visible") return;
      busy = true;
      api("GET", `${path(groupId)}?v=${version}`, undefined, { timeoutMs: 20000 })
        .then((r) => {
          if (!alive) return;
          if (r.same) return setState((s) => (s.offline ? { ...s, offline: false } : s));
          version = r.v || "";
          setState({ battle: r.battle, loaded: true, offline: false });
          if (!r.battle) patchLive(groupId, null);
        })
        .catch((e) => alive && setState((s) => ({ ...s, loaded: s.loaded || e.status > 0, offline: true })))
        .finally(() => (busy = false));
    };
    load();
    const timer = setInterval(load, ms);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [groupId, ms]);
  return state;
}
