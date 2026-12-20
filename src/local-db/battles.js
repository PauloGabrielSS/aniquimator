// Combate aberto para a mesa: o mestre publica, os jogadores acompanham.
import { blockInSimulation } from "./simulation";
import { useCallback, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/battle`;

/* ---------- Combates abertos nos meus grupos (vêm com o sinal de presença) ---------- */

let live = []; // [{ groupId, title, openedAt, chars, encounterId? }]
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

/** O personagem está num combate aberto para a mesa? Devolve o combate. */
export const useBattleOf = (charId) => useLiveBattles().find((b) => b.chars?.includes(charId));

/* ---------- Mestre ---------- */

export async function publishBattle(groupId, encounterId, battle, open = false) {
  const res = await api("PUT", path(groupId), { encounterId, battle, open }, { timeoutMs: 20000 });
  patchLive(groupId, { title: battle.title, openedAt: res.openedAt, chars: (battle.party || []).map((m) => m.id), encounterId });
  return res;
}

export async function closeBattle(groupId, encounterId) {
  await api("DELETE", `${path(groupId)}?encounter=${encodeURIComponent(encounterId)}`);
  patchLive(groupId, null);
}

/** Resposta do mestre: status "done" (com results por alvo) ou "declined". */
export async function answerAction(groupId, id, status, results, note) {
  await api("POST", `${path(groupId)}/actions/${id}`, { status, results, note });
  refreshBattle(groupId);
}

/** Manda dano, cura ou condição para personagens: eles aceitam no aparelho deles. */
export async function sendHit(groupId, hit) {
  await api("POST", `${path(groupId)}/hits`, hit);
  refreshBattle(groupId);
}

export async function cancelHit(groupId, id) {
  await api("POST", `${path(groupId)}/hits/${id}`, { status: "cancelled" });
  refreshBattle(groupId);
}

/* ---------- Jogador ---------- */

/** Pedido ao mestre. `ref` igual troca o pedido anterior que ainda espera. */
export async function sendAction(groupId, action) {
  blockInSimulation();
  const res = await api("POST", `${path(groupId)}/actions`, action);
  refreshBattle(groupId);
  return res.action;
}

export async function answerHit(groupId, id, status, taken) {
  await api("POST", `${path(groupId)}/hits/${id}`, { status, taken });
  refreshBattle(groupId);
}

/* ---------- Acompanhar: uma consulta só por grupo, dividida entre as telas ---------- */

const EMPTY = { battle: null, loaded: false, offline: false };
const watched = new Map(); // groupId -> { state, version, fns, timer, busy }

function load(gid) {
  const w = watched.get(gid);
  if (!w || document.visibilityState !== "visible") return;
  if (w.busy) {
    w.again = true;
    return;
  }
  w.busy = true;
  const set = (next) => {
    w.state = { ...w.state, ...next };
    w.fns.forEach((fn) => fn());
  };
  api("GET", `${path(gid)}?v=${w.version}`, undefined, { timeoutMs: 20000 })
    .then((r) => {
      if (r.same) return w.state.offline && set({ offline: false });
      w.version = r.v || "";
      set({ battle: r.battle, loaded: true, offline: false });
      if (!r.battle) patchLive(gid, null);
    })
    .catch((e) => set({ loaded: w.state.loaded || e.status > 0, offline: true }))
    .finally(() => {
      w.busy = false;
      if (w.again) {
        w.again = false;
        load(gid);
      }
    });
}

export const refreshBattle = (gid) => load(gid);
if (CLOUD && typeof document !== "undefined") document.addEventListener("visibilitychange", () => watched.forEach((_w, gid) => load(gid)));

/** { battle, loaded, offline }: battle é null quando não há combate aberto. */
export function useBattle(groupId) {
  const subscribe = useCallback(
    (fn) => {
      if (!CLOUD || !groupId) return () => {};
      let w = watched.get(groupId);
      if (!w) {
        w = { state: EMPTY, version: "", fns: new Set(), busy: false };
        watched.set(groupId, w);
        w.timer = setInterval(() => load(groupId), 3000);
      }
      w.fns.add(fn);
      if (w.fns.size === 1) load(groupId);
      return () => {
        w.fns.delete(fn);
        // Espera um pouco: trocar de tela não deve recomeçar do zero.
        setTimeout(() => {
          if (w.fns.size || watched.get(groupId) !== w) return;
          clearInterval(w.timer);
          watched.delete(groupId);
        }, 1000);
      };
    },
    [groupId]
  );
  return useSyncExternalStore(subscribe, () => watched.get(groupId)?.state || EMPTY);
}

/** O combate aberto em que este personagem (seu) está, ou null. */
export function useMyBattle(charId, groupIds) {
  const battles = useLiveBattles();
  const gid = battles.find((b) => (groupIds || []).includes(b.groupId))?.groupId;
  const { battle } = useBattle(charId ? gid : null);
  const me = battle?.party.find((m) => m.id === charId && m.mine);
  return me ? { battle, groupId: gid, me } : null;
}
