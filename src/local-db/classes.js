// Classes que o mestre cria para o grupo. A lista é buscada quando alguma tela
// precisa dela e de novo quando `classesRev` do grupo muda.

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { refreshGroups, useGroups } from "./groups";
import { api } from "./session";
import { usePlayerView } from "./playerView";

let state = {}; // groupId -> { rev, list }
const listeners = new Set();
const loading = new Set();
const put = (gid, next) => {
  state = { ...state, [gid]: next };
  listeners.forEach((fn) => fn());
};
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn));
const path = (gid) => `/api/groups/${encodeURIComponent(gid)}/classes`;

function load(gid, rev) {
  const key = `${gid}:${rev}`;
  if (loading.has(key)) return;
  loading.add(key);
  api("GET", path(gid))
    .then((r) => put(gid, { rev, list: r.classes }), () => {})
    .finally(() => loading.delete(key));
}

const NONE = [];
/** Classes dos grupos dados, cada uma com groupId e groupName. `null` enquanto carrega a primeira vez. */
export function useGroupClasses(groupIds) {
  const { groups } = useGroups();
  const all = useSyncExternalStore(subscribe, () => state);
  const key = (groupIds || NONE).join(",");
  const tables = useMemo(() => (CLOUD ? (groups || []).filter((g) => g.classesRev > 0 && key.split(",").includes(g.id)) : NONE), [groups, key]);
  useEffect(() => {
    tables.forEach((g) => all[g.id]?.rev !== g.classesRev && load(g.id, g.classesRev));
  }, [tables, all]);
  const view = usePlayerView();
  const list = useMemo(() => (tables.some((g) => !all[g.id]) ? null : tables.flatMap((g) => all[g.id].list.map((c) => ({ ...c, groupId: g.id, groupName: g.name })))), [tables, all]);
  return view ? view.classes : list;
}

const done = async (p) => {
  const r = await p;
  await refreshGroups().catch(() => {});
  return r.class;
};
/** Cria (sem id) ou salva. Com `published`, os jogadores já podem escolher. */
export const saveGroupClass = (gid, c) => done(c.id ? api("PUT", `${path(gid)}/${c.id}`, c) : api("POST", path(gid), c));
export const removeGroupClass = (gid, id) => done(api("DELETE", `${path(gid)}/${id}`));
