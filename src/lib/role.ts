import { useEffect, useSyncExternalStore } from "react";
import { getCurrentUser } from "@local-db/auth";
import { GROUPS_AVAILABLE, useGroups } from "@local-db/groups";

/** Modo do site. Só arruma o menu, o início e a busca: nada fica bloqueado. */
export type Role = "player" | "master";

const listeners = new Set<() => void>();
const keyOf = (kind: "role" | "roleAuto") => `aniq:${kind}:${(getCurrentUser() as { uid?: string } | null)?.uid || "local"}`;
function read(kind: "role" | "roleAuto"): Role | null {
  try {
    const v = localStorage.getItem(keyOf(kind));
    return v === "player" || v === "master" ? v : null;
  } catch {
    return null;
  }
}
function write(kind: "role" | "roleAuto", role: Role) {
  try {
    localStorage.setItem(keyOf(kind), role);
  } catch {
    /* sem armazenamento: vale até recarregar */
  }
}

let picked: { key: string; role: Role } | null = null; // escolha desta visita
const chosen = () => (picked?.key === keyOf("role") ? picked.role : read("role"));
export function setRole(role: Role) {
  picked = { key: keyOf("role"), role };
  write("role", role);
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn));

/** Vale a última escolha da pessoa; antes dela, quem é mestre de algum grupo começa em "master". */
export function useRole(): Role {
  const mine = useSyncExternalStore(subscribe, chosen);
  const { groups, loaded } = useGroups();
  const auto: Role | null = GROUPS_AVAILABLE && loaded ? (groups.some((g: { isOwner?: boolean }) => g.isOwner) ? "master" : "player") : null;
  // Guardado para o menu não trocar de itens enquanto os grupos carregam.
  useEffect(() => {
    if (auto) write("roleAuto", auto);
  }, [auto]);
  return mine || auto || read("roleAuto") || "player";
}
