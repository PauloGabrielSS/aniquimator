// Combate aberto para a mesa: o mestre publica, os jogadores acompanham.
import { blockInSimulation } from "./simulation";
import React, { useCallback, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api } from "./session";

/**
 * Uma mesa pode ter vários combates abertos. Cada um é endereçado por uma chave
 * "<mesa>~<encontro>" (`battleKey`); só a mesa vale pelo combate mexido por último.
 */
export const battleKey = (groupId, encounterId) => (encounterId ? `${groupId}~${encounterId}` : groupId);
/** Endereço da tela do combate para o jogador. */
export const battlePath = (ref) => {
  const { gid, eid } = split(ref);
  // O mesmo endereço do mestre: /combat-sim/<encontro>. Quem não é o dono vê a tela do jogador.
  return eid ? `/combat-sim/${encodeURIComponent(eid)}` : `/battle/${encodeURIComponent(gid)}`;
};
export const liveKey = (b) => battleKey(b.groupId, b.encounterId);
const split = (ref) => {
  const [gid, eid] = String(ref || "").split("~");
  return { gid, eid };
};
/** Caminho da API para o combate (`suffix`: "/actions", "/hits/<id>"…) e parâmetros extras. */
const path = (ref, suffix = "", extra = "") => {
  const { gid, eid } = split(ref);
  const q = [eid && `encounter=${encodeURIComponent(eid)}`, extra].filter(Boolean).join("&");
  return `/api/groups/${encodeURIComponent(gid)}/battle${suffix}${q ? `?${q}` : ""}`;
};

/* ---------- Combates abertos nos meus grupos (vêm com o sinal de presença) ---------- */

let live = []; // [{ groupId, encounterId, title, round, openedAt, own, chars }]
let fights = []; // os que são combate: uma cena sem luta fica de fora
const listeners = new Set();
let ready = false; // a primeira resposta da presença já chegou
export const liveBattlesReady = () => ready;
export function setLiveBattles(list) {
  const first = !ready;
  ready = true;
  const next = Array.isArray(list) ? list : [];
  if (first) listeners.forEach((fn) => fn());
  if (JSON.stringify(next) === JSON.stringify(live)) return;
  live = next;
  fights = next.filter((b) => !b.calm);
  listeners.forEach((fn) => fn());
}
const keyOf = (b) => battleKey(b.groupId, b.encounterId);
const patchLive = (ref, entry) => {
  const { gid, eid } = split(ref);
  const gone = (b) => b.groupId === gid && (!eid || b.encounterId === eid);
  setLiveBattles([...live.filter((b) => !gone(b)), ...(entry ? [{ groupId: gid, encounterId: eid, ...entry }] : [])]);
};

/** Tudo que está aberto nas minhas mesas: combates e cenas (`calm`). */
export function useOpenBattles() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => live
  );
}

/** Só os combates em andamento. */
export function useLiveBattles() {
  return useSyncExternalStore(
    (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    () => fights
  );
}

/** O personagem está num combate aberto para a mesa? Devolve o combate. */
export const useBattleOf = (charId) => {
  const b = useLiveBattles().find((x) => x.chars?.includes(charId));
  return b ? { ...b, key: keyOf(b) } : undefined;
};

/* ---------- Mestre ---------- */

export async function publishBattle(groupId, encounterId, battle, open = false) {
  const ref = battleKey(groupId, encounterId);
  const res = await api("PUT", path(ref), { encounterId, battle, open }, { timeoutMs: 20000 });
  patchLive(ref, { title: battle.title, round: battle.round, calm: battle.calm, openedAt: res.openedAt, own: true, chars: (battle.party || []).map((m) => m.id) });
  return res;
}

export async function closeBattle(groupId, encounterId) {
  const ref = battleKey(groupId, encounterId);
  await api("DELETE", path(ref));
  patchLive(ref, null);
}

/** Resposta do mestre: status "done" (com results por alvo) ou "declined". */
export async function answerAction(groupId, id, status, results, note) {
  await api("POST", path(groupId, `/actions/${id}`), { status, results, note });
  refreshBattle(groupId);
}

/** Manda dano, cura ou condição para personagens: eles aceitam no aparelho deles. */
export async function sendHit(groupId, hit) {
  await api("POST", path(groupId, "/hits"), hit);
  refreshBattle(groupId);
}

export async function cancelHit(groupId, id) {
  await api("POST", path(groupId, `/hits/${id}`), { status: "cancelled" });
  refreshBattle(groupId);
}

/* ---------- Jogador ---------- */

/** Pedido ao mestre. `ref` igual troca o pedido anterior que ainda espera. */
export async function sendAction(groupId, action) {
  blockInSimulation();
  const res = await api("POST", path(groupId, "/actions"), action);
  refreshBattle(groupId);
  return res.action;
}

/** Voto em quem age na vez dos jogadores (null tira o voto). */
export async function sendVote(groupId, target) {
  blockInSimulation();
  await api("POST", path(groupId, "/vote"), { target });
  refreshBattle(groupId);
}

export async function answerHit(groupId, id, status, taken) {
  await api("POST", path(groupId, `/hits/${id}`), { status, taken });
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
  api("GET", path(gid, "", `v=${w.version}`), undefined, { timeoutMs: 20000 })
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
  // O combate em que o personagem está (numa das mesas dele); sem a lista, o primeiro da mesa.
  const b = battles.find((x) => (groupIds || []).includes(x.groupId) && x.chars?.includes(charId)) || battles.find((x) => (groupIds || []).includes(x.groupId));
  const key = b ? keyOf(b) : null;
  const { battle } = useBattle(charId ? key : null);
  const me = battle?.party.find((m) => m.id === charId && m.mine);
  return me ? { battle, groupId: key, me } : null;
}

/* ---------- Aba Combates da mesa ---------- */

/** Os combates abertos de uma mesa, consultados a cada 8 s enquanto a aba está aberta. */
export function useGroupBattles(groupId) {
  const [state, setState] = React.useState({ battles: [], loaded: false });
  React.useEffect(() => {
    if (!CLOUD || !groupId) return;
    let alive = true;
    const pull = () =>
      document.visibilityState === "visible" &&
      api("GET", `/api/groups/${encodeURIComponent(groupId)}/battles`)
        .then((r) => alive && setState({ battles: r.battles || [], loaded: true }))
        .catch(() => alive && setState((s) => ({ ...s, loaded: true })));
    pull();
    const t = setInterval(pull, 8000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [groupId]);
  return state;
}
