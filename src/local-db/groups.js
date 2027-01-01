// Grupos (mesas de RPG): chamadas à API e um hook com a lista dos seus grupos.
// Só funcionam no modo nuvem (com login).

import { setTableEffects } from "../libs/tableEffects";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { noteRoll } from "@/lib/rollFeed";
import { appUrl } from "@/lib/appUrl";
import { CLOUD } from "./config";
import { api, getSession } from "./session";
import { subscribeGroups, groupsChanged } from "./engine";
import { usePlayerView } from "./playerView";
import { noteChecks } from "./checks";
import { noteTables, postTableRoll } from "./table";
import { blockInSimulation, simulating } from "./simulation";

export const GROUPS_AVAILABLE = CLOUD;

const enc = encodeURIComponent;

/* ---------- Cache compartilhada entre telas ---------- */

let state = { groups: null, loading: false, error: null };
const listeners = new Set();
let inflight = null;

function setState(next) {
  state = { ...state, ...next };
  if (next.groups) setTableEffects(next.groups); // aumentos de atributo e Defesa que vieram da mesa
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
  const view = usePlayerView();
  if (view?.groupId === id) return { group: view.group, loaded: true, loading, error: null, reload };
  return { group: groups.find((g) => g.id === id) || null, loaded, loading, error, reload };
}

/* ---------- O que o mestre deixou ligado ---------- */

/** O mestre nunca é limitado. Sem resposta da API (versão antiga), vale ligado. */
export const groupAllows = (group, key) => !!group && (group.isOwner || group.features?.[key] !== false);

/** Conversa permitida: mesa (peer = null) ou particular. Com o mestre sempre pode. */
export const chatAllowed = (group, peer) =>
  peer ? peer === group?.ownerUid || groupAllows(group, "privateChat") : groupAllows(group, "tableChat");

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

/** Entra e devolve o grupo. Se o mestre precisa aprovar, só registra o pedido e devolve null. */
export async function joinGroup(code, password) {
  const res = await api("POST", `/api/groups/join/${enc(code)}`, { password });
  if (!res.group) return null;
  upsertLocal(res.group);
  groupsChanged();
  return res.group;
}

/** Desiste do pedido para entrar. */
export const cancelRequest = (code) => api("DELETE", `/api/groups/join/${enc(code)}`);
/** O mestre aprova ou recusa quem pediu para entrar. */
export async function answerRequest(id, uid, accept) {
  const res = await api("POST", `/api/groups/${enc(id)}/requests/${enc(uid)}`, { accept });
  upsertLocal(res.group);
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

/* ---------- Mestre, imagem, presença e efeitos ---------- */

/** Passa o posto de mestre para outro membro. */
export async function transferMaster(id, uid) {
  const res = await api("POST", `/api/groups/${enc(id)}/transfer`, { uid });
  upsertLocal(res.group);
  groupsChanged();
  return res.group;
}

/** Online = apareceu nos últimos 3 minutos. */
export const isOnline = (member) => !!member?.lastSeen && Date.now() - member.lastSeen < 3 * 60 * 1000;

/** Aplica um efeito (feitiço, dança, símbolo…) num personagem do grupo. */
export async function addGroupEffect(groupId, effect) {
  blockInSimulation();
  const res = await api("POST", `/api/groups/${enc(groupId)}/effects`, effect);
  upsertLocal(res.group);
  return res.effect;
}

export async function removeGroupEffect(groupId, effectId) {
  blockInSimulation();
  const res = await api("DELETE", `/api/groups/${enc(groupId)}/effects/${enc(effectId)}`);
  upsertLocal(res.group);
}

/* ---------- NPCs do grupo (só o mestre muda) ---------- */
const npcCall = async (groupId, method, sub, body) => {
  const res = await api(method, `/api/groups/${enc(groupId)}/npcs${sub}`, body);
  upsertLocal(res.group);
  return res.group;
};
/** { npcIds: [...] } (fichas suas) ou { name } (sem ficha). Entram ocultos. */
export const addGroupNpcs = (groupId, body) => npcCall(groupId, "POST", "", body);
/** Categorias dos NPCs: { from, cat, ids, hidden } cria, renomeia, oculta ou exclui (só `from`); { order: [nomes] } ordena. */
export const setNpcCategory = (groupId, body) => npcCall(groupId, "PATCH", "", body);
/** { status: "alive" | "dead" | "missing", shown, alias, note, name, cat } */
export const setGroupNpc = (groupId, id, fields) => npcCall(groupId, "PATCH", `/${enc(id)}`, fields);
export const removeGroupNpc = (groupId, id) => npcCall(groupId, "DELETE", `/${enc(id)}`);

/** Efeitos ativos em um personagem (de todos os seus grupos). */
export function effectsOn(groups, charId) {
  const out = [];
  (groups || []).forEach((g) => (g.effects || []).forEach((e) => e.targetId === charId && out.push({ ...e, groupId: g.id, groupName: g.name, isMaster: g.isOwner })));
  return out.sort((a, b) => b.createdAt - a.createdAt);
}

/** O mestre marca fim da cena ("scene"), descanso ("rest") ou fim da sessão ("session").
 *  `exp` ({ idDaFicha: quantidade }) só vale no fim da sessão. */
export async function markMoment(groupId, kind, exp) {
  const res = await api("POST", `/api/groups/${enc(groupId)}/moment`, { kind, exp });
  upsertLocal(res.group);
  return res.group;
}

/** Você é mestre de algum grupo em que este personagem está? */
export function isMasterOf(groups, character) {
  const ids = Array.isArray(character?.groups) ? character.groups : [];
  return (groups || []).some((g) => g.isOwner && ids.includes(g.id));
}

/**
 * Envia uma rolagem para o canal do Discord (DRolling) de cada grupo do personagem
 * que tenha um canal configurado. Silencioso quando não há grupo/canal.
 * roll: { title, text?, dice?: [{attr,size,value}], total?, totalLabel?, extra?, extraLabel?, critSuccess?, critFail? }
 */
/** Recompensas que o mestre entregou desde `since` (para o resumo da sessão). */
export const rewardsSince = (groupId, since) => api("GET", `/api/groups/${enc(groupId)}/rewards?since=${since}`).then((r) => r.rewards);

export async function shareRoll(character, roll) {
  if (character && !simulating()) noteRoll(character, roll); // fonte do OBS no app, mesmo sem Discord
  if (character && !simulating()) postTableRoll(character, roll); // registro de rolagens da mesa
  if (!GROUPS_AVAILABLE || !character || simulating()) return;
  if (character.discordRolls === false) return;
  const ids = Array.isArray(character.groups) ? character.groups : [];
  if (!ids.length) return;
  if (!state.groups) await Promise.resolve(refreshGroups()).catch(() => {});
  const groups = (state.groups || []).filter((g) => ids.includes(g.id) && g.discord && groupAllows(g, "discordRolls"));
  for (const g of groups) {
    try {
      await api("POST", `/api/groups/${enc(g.id)}/roll`, { ...roll, character: character.name || "Personagem" });
    } catch (e) {
      // Não atrapalha a rolagem na ficha; só avisa uma vez se o canal quebrou.
      if (e?.status && e.status !== 429) console.warn("[DRolling]", g.name, e.message);
    }
  }
}

/** O personagem está em algum grupo com canal do Discord? */
export function discordGroupsOf(groups, character) {
  const ids = Array.isArray(character?.groups) ? character.groups : [];
  return (groups || []).filter((g) => ids.includes(g.id) && g.discord && groupAllows(g, "discordRolls"));
}

/** Código para vincular um canal com o bot DRolling (/aniquimator vincular). */
export async function createDiscordCode(id) {
  return api("POST", `/api/groups/${enc(id)}/discord/code`);
}

/** Desvincula o canal do bot DRolling. */
export async function unlinkDiscordBot(id) {
  const res = await api("DELETE", `/api/groups/${enc(id)}/discord`);
  upsertLocal(res.group);
  return res.group;
}

/* ---------- Diário da campanha ---------- */

/** `asPlayer`: o mestre vê o que os jogadores veem. */
export const listJournal = async (groupId, asPlayer = false) => (await api("GET", `/api/groups/${enc(groupId)}/journal${asPlayer ? "?as=player" : ""}`)).entries || [];
/** Cria (sem id) ou salva. `base` é a versão aberta: se outra pessoa gravou antes, a API recusa. */
export async function saveEntry(groupId, entry) {
  const path = `/api/groups/${enc(groupId)}/journal`;
  const body = { kind: entry.kind, title: entry.title, body: entry.body, secret: entry.secret, data: entry.data, base: entry.updatedAt };
  const res = await (entry.id ? api("PUT", `${path}/${enc(entry.id)}`, body) : api("POST", path, body));
  return res.entry;
}
export const removeEntry = (groupId, id) => api("DELETE", `/api/groups/${enc(groupId)}/journal/${enc(id)}`);

/* ---------- Chat do grupo ---------- */

const readKey = (groupId, peer) => `aniq.chat.read.${groupId}.${peer || "mesa"}`;

export function chatLastRead(groupId, peer) {
  try {
    return Number(localStorage.getItem(readKey(groupId, peer))) || 0;
  } catch {
    return 0;
  }
}

export function markChatRead(groupId, peer, id) {
  try {
    if (id > chatLastRead(groupId, peer)) localStorage.setItem(readKey(groupId, peer), String(id));
  } catch {
    /* opcional */
  }
}

export async function listChat(groupId, peer, { after, before } = {}) {
  const qs = new URLSearchParams();
  if (peer) qs.set("with", peer);
  if (after) qs.set("after", String(after));
  if (before) qs.set("before", String(before));
  const res = await api("GET", `/api/groups/${enc(groupId)}/chat?${qs}`);
  return res.messages || [];
}

export async function sendChat(groupId, text, to) {
  const res = await api("POST", `/api/groups/${enc(groupId)}/chat`, { text, to: to || undefined });
  return res.message;
}

export async function deleteChat(groupId, id) {
  await api("DELETE", `/api/groups/${enc(groupId)}/chat/${id}`);
}

export async function chatSummary(groupId) {
  const res = await api("GET", `/api/groups/${enc(groupId)}/chat/summary`);
  return res.threads || [];
}


// Versão da lista de grupos que a API mandou junto da presença. A lista só é
// buscada de novo quando ela muda: buscar sempre manteria o banco acordado.
const listVersion = new Map(); // groupId -> v já refletida na lista
function checkListVersion(groupId, v) {
  if (!v || listVersion.get(groupId) === v || inflight) return;
  refreshGroups().then(() => listVersion.set(groupId, v), () => {});
}

/** Presença dos membros do grupo, atualizada a cada 12 s com a página visível. */
export function useGroupPresence(groupId, ms = 12000) {
  const asPlayer = !!usePlayerView();
  const [map, setMap] = useState(null);
  useEffect(() => {
    if (!GROUPS_AVAILABLE || !groupId) return undefined;
    let alive = true;
    const load = () =>
      document.visibilityState === "visible" &&
      api("GET", `/api/groups/${enc(groupId)}/presence${asPlayer ? "?as=player" : ""}`, undefined, { timeoutMs: 15000 })
        .then((r) => {
          if (!alive) return;
          setMap({ presence: r.presence || {}, last: r.last || {}, states: r.states || {}, statesHidden: !!r.statesHidden });
          checkListVersion(groupId, r.v);
        })
        .catch((e) => {
          // Saiu do grupo ou ele foi excluído: a lista se acerta (uma vez).
          if (alive && e.status === 404 && (state.groups || []).some((g) => g.id === groupId)) refreshGroups().catch(() => {});
        });
    load();
    const t = window.setInterval(load, ms);
    const onVis = () => document.visibilityState === "visible" && load();
    document.addEventListener("visibilitychange", onVis);
    return () => {
      alive = false;
      window.clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [groupId, ms, asPlayer]);
  return map;
}

/** Tira um personagem do grupo (dono do personagem ou mestre). */
export async function removeCharacterFromGroup(groupId, charId) {
  const res = await api("POST", `/api/groups/${enc(groupId)}/characters/${enc(charId)}/remove`);
  if (res.group) upsertLocal(res.group);
  return res;
}

/* ---------- Sino e pop-ups: conversas e presentes, uma consulta só ---------- */

let feed = { uid: null, threads: [], gifts: [], loaded: false };
const feedListeners = new Set();
let feedTimer = null;

export function refreshFeed() {
  const uid = getSession()?.user?.uid;
  if (!CLOUD || !uid || document.visibilityState !== "visible") return Promise.resolve();
  return api("GET", "/api/chat/summary", undefined, { timeoutMs: 20000 })
    .then((res) => {
      if (getSession()?.user?.uid !== uid) return;
      // Nem toda tela consulta as mudanças: aqui a lista de grupos se renova em qualquer uma.
      if (feed.uid === uid && feed.key !== res.groupsKey) refreshGroups().catch(() => {});
      noteChecks(res.checks);
      noteTables(res.tables);
      feed = { uid, key: res.groupsKey, threads: res.threads || [], gifts: res.gifts || [], loaded: true };
      feedListeners.forEach((fn) => fn());
    })
    .catch(() => {});
}

const subscribeFeed = (fn) => {
  feedListeners.add(fn);
  if (feedListeners.size === 1 && CLOUD) {
    refreshFeed();
    feedTimer = window.setInterval(refreshFeed, 12000);
    document.addEventListener("visibilitychange", refreshFeed);
  }
  return () => {
    feedListeners.delete(fn);
    if (feedListeners.size) return;
    window.clearInterval(feedTimer);
    document.removeEventListener("visibilitychange", refreshFeed);
  };
};

/** { uid, threads, gifts, loaded }: conversas dos meus grupos e presentes que esperam nas minhas fichas. */
export const useFeed = () => useSyncExternalStore(subscribeFeed, () => feed);
