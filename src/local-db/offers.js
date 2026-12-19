// Ofertas entre personagens do grupo (itens com aceite e zênites).
import { blockInSimulation } from "./simulation";
import { useEffect, useSyncExternalStore } from "react";
import { CLOUD } from "./config";
import { api, getSession } from "./session";

const enc = encodeURIComponent;
const stores = new Map(); // charId -> { offers, listeners:Set, timer, refs }

function storeOf(charId) {
  let s = stores.get(charId);
  if (!s) {
    s = { offers: [], listeners: new Set(), timer: null, refs: 0, version: 0 };
    stores.set(charId, s);
  }
  return s;
}

export async function refreshOffers(charId) {
  if (!CLOUD || !getSession() || !charId) return [];
  const { offers } = await api("GET", `/api/offers?charId=${enc(charId)}`, undefined, { timeoutMs: 20000 });
  const s = storeOf(charId);
  s.offers = offers || [];
  s.version++;
  s.listeners.forEach((fn) => fn());
  return s.offers;
}

/** Ofertas desta ficha (recebidas pendentes e as minhas pendentes/recusadas), atualizadas a cada 30 s. */
export function useCharOffers(charId, enabled = true) {
  const s = storeOf(charId || "_");
  useEffect(() => {
    if (!enabled || !charId || !CLOUD) return undefined;
    s.refs++;
    if (!s.timer) {
      refreshOffers(charId).catch(() => {});
      s.timer = window.setInterval(() => document.visibilityState === "visible" && refreshOffers(charId).catch(() => {}), 30000);
    }
    return () => {
      s.refs--;
      if (s.refs <= 0 && s.timer) {
        window.clearInterval(s.timer);
        s.timer = null;
      }
    };
  }, [charId, enabled, s]);
  useSyncExternalStore(
    (fn) => {
      s.listeners.add(fn);
      return () => s.listeners.delete(fn);
    },
    () => s.version
  );
  return s.offers;
}

export async function createOffer(groupId, payload) {
  blockInSimulation();
  const { offer } = await api("POST", `/api/groups/${enc(groupId)}/offers`, payload);
  return offer;
}

/** action: accept | decline | cancel | returned */
export async function actOnOffer(id, action, charId) {
  blockInSimulation();
  const { offer } = await api("POST", `/api/offers/${id}/${action}`);
  if (charId) refreshOffers(charId).catch(() => {});
  return offer;
}

/** Recompensa do mestre: não sai da ficha de ninguém. */
export const giveReward = (groupId, toCharId, kind, rest) => createOffer(groupId, { toCharId, kind, ...rest });
