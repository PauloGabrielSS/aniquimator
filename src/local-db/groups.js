// Grupos (mesas de RPG): chamadas à API e um hook com a lista dos seus grupos.
// Só funcionam no modo nuvem (com login).

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { appUrl } from "@/lib/appUrl";
import { CLOUD } from "./config";
import { api } from "./session";
import { subscribeGroups, groupsChanged } from "./engine";

export const GROUPS_AVAILABLE = CLOUD;

const enc = encodeURIComponent;

/* ---------- Cache compartilhada entre telas ---------- */

let state = { groups: null, loading: false, error: null };
const listeners = new Set();
let inflight = null;

function setState(next) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function refreshGroups() {
  if (!CLOUD) return Promise.resolve([]);
  if (inflight) return inflight;
  setState({ loading: true });
  inflight = api("GET", "/api/groups")
    .then((res) => {
      setState({ groups: res.groups, loading: false, error: null });
      return res.groups;
    })
    .catch((e) => {
      setState({ loading: false, error: e.message });
      throw e;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

if (CLOUD) {
  subscribeGroups(() => refreshGroups().catch(() => {}));
}

// Atualiza um grupo na cache com a resposta da API.
function upsertLocal(group) {
  if (!group) return;
  const list = state.groups || [];
  const i = list.findIndex((g) => g.id === group.id);
  const next = i === -1 ? [...list, group] : list.map((g) => (g.id === group.id ? group : g));
  next.sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  setState({ groups: next });
}

function removeLocal(id) {
  setState({ groups: (state.groups || []).filter((g) => g.id !== id) });
}

/** Lista dos seus grupos. Carrega na primeira vez e quando algo muda. */
export function useGroups() {
  const snap = useSyncExternalStore(subscribe, () => state);
  useEffect(() => {
    if (CLOUD && snap.groups === null && !snap.loading && !snap.error) {
      refreshGroups().catch(() => {});
    }
  }, [snap.groups, snap.loading, snap.error]);
  const reload = useCallback(() => refreshGroups().catch(() => {}), []);
  return {
    groups: snap.groups || [],
    loaded: snap.groups !== null,
    loading: snap.loading,
    error: snap.error,
    reload,
  };
}

export function useGroup(id) {
  const { groups, loaded, loading, error, reload } = useGroups();
  return { group: groups.find((g) => g.id === id) || null, loaded, loading, error, reload };
}

/* ---------- Ações ---------- */

export async function createGroup({ name, description, theme }) {
  const res = await api("POST", "/api/groups", { name, description, theme });
  upsertLocal(res.group);
  groupsChanged();
  return res.group;
}

export async function updateGroup(id, fields) {
  const res = await api("PATCH", `/api/groups/${enc(id)}`, fields);
  upsertLocal(res.group);
  return res.group;
}

export async function deleteGroup(id) {
  await api("DELETE", `/api/groups/${enc(id)}`);
  removeLocal(id);
  groupsChanged();
}

export async function regenerateInviteCode(id) {
  const res = await api("POST", `/api/groups/${enc(id)}/code`);
  const g = (state.groups || []).find((x) => x.id === id);
  if (g) upsertLocal({ ...g, inviteCode: res.inviteCode });
  return res.inviteCode;
}

export async function previewInvite(code) {
  return api("GET", `/api/groups/join/${enc(code)}`);
}

export async function joinGroup(code) {
  const res = await api("POST", `/api/groups/join/${enc(code)}`);
  upsertLocal(res.group);
  groupsChanged();
  return res.group;
}

export async function inviteByEmail(id, email) {
  const res = await api("POST", `/api/groups/${enc(id)}/invites`, { email });
  upsertLocal(res.group);
  return res.status; // added | already-member | invited | already-invited
}

export async function cancelInvite(id, email) {
  const res = await api("DELETE", `/api/groups/${enc(id)}/invites/${enc(email)}`);
  upsertLocal(res.group);
}

export async function removeMember(id, uid, { self = false } = {}) {
  await api("DELETE", `/api/groups/${enc(id)}/members/${enc(uid)}`);
  if (self) removeLocal(id);
  else await refreshGroups();
  groupsChanged();
}

/** Link que o mestre compartilha com a mesa. */
export function inviteLink(code) {
  return appUrl(`/join/${code}`);
}

/** Código no formato ABCD-EF23 (mais fácil de ditar). */
export const formatCode = (code) => (code ? `${code.slice(0, 4)}-${code.slice(4)}` : "");
