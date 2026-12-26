// Perfil da conta: nome e foto que aparecem nos grupos e nas rolagens.
import React from "react";
import { CLOUD } from "./config";
import { api, getSession, patchSessionUser } from "./session";

const apply = (profile) => {
  if (!profile) return profile;
  const u = getSession()?.user || {};
  if (u.name !== profile.name || u.picture !== profile.picture) {
    patchSessionUser({ name: profile.name, picture: profile.picture });
  }
  return profile;
};

/** Busca o perfil no servidor (para pegar mudanças feitas em outro aparelho). */
export async function syncProfile() {
  if (!CLOUD || !getSession()) return null;
  const { profile } = await api("GET", "/api/profile");
  return apply(profile);
}

// Conta do Discord vinculada (para "Rolar no Discord" no combate): lida uma vez por aba.
let linked = null;
let asking = null;
const linkSubs = new Set();
export function useDiscordLinked() {
  const [v, setV] = React.useState(linked);
  React.useEffect(() => {
    linkSubs.add(setV);
    if (linked == null && !asking && CLOUD && getSession())
      asking = syncProfile()
        .then((p) => ((linked = !!p?.discord), linkSubs.forEach((f) => f(linked))))
        .catch(() => {})
        .finally(() => (asking = null));
    return () => linkSubs.delete(setV);
  }, []);
  return v;
}

/** fields: { name?: string|null, picture?: string|null } (null volta ao da conta Google) */
export async function updateProfile(fields) {
  const { profile } = await api("PATCH", "/api/profile", fields);
  return apply(profile);
}

/** Código para /aniquimator conta no Discord (vincula a conta ao DRolling). */
export async function createDiscordAccountCode() {
  return api("POST", "/api/profile/discord/code");
}

export async function unlinkDiscordAccount() {
  const { profile } = await api("DELETE", "/api/profile/discord");
  return apply(profile);
}

/** O que vai para o Discord nas rolagens e qual personagem do DRolling usar. */
export async function updateDiscordPrefs(discordPrefs) {
  const { profile } = await api("PATCH", "/api/profile", { discordPrefs });
  return apply(profile);
}
