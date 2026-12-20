import type * as React from "react";
import { BookOpen, Compass, Dices, Skull, Sparkles, Swords, UserRound, UsersRound } from "lucide-react";
import { CLOUD_AVAILABLE } from "@local-db/config";
import type { Role } from "@/lib/role";

export interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  match: RegExp;
  /** Modos em que aparece direto; no outro, fica em "Mais". */
  roles: Role[];
}

const BOTH: Role[] = ["player", "master"];
export const NAV: NavItem[] = [
  { to: "/pc-gallery", label: "Personagens", icon: UserRound, match: /^\/(pc-gallery|character-sheet)/, roles: ["player"] },
  ...(CLOUD_AVAILABLE ? [{ to: "/groups", label: "Grupos", icon: UsersRound, match: /^\/(groups|join)/, roles: BOTH }] : []),
  { to: "/npc-gallery", label: "NPC's", icon: Skull, match: /^\/npc-gallery/, roles: ["master"] },
  { to: "/npc-compedium", label: "Compêndio", icon: BookOpen, match: /^\/npc-compedium/, roles: ["master"] },
  { to: "/combat-sim", label: "Combate", icon: Swords, match: /^\/combat-sim/, roles: ["master"] },
  { to: "/gm", label: "Preparação", icon: Compass, match: /^\/gm/, roles: ["master"] },
  { to: "/generate", label: "Gerador", icon: Sparkles, match: /^\/generate/, roles: BOTH },
  { to: "/roller", label: "Dados", icon: Dices, match: /^\/roller/, roles: BOTH },
];

/** O que aparece direto no modo e o que fica em "Mais". */
export const navFor = (role: Role) => ({ main: NAV.filter((n) => n.roles.includes(role)), more: NAV.filter((n) => !n.roles.includes(role)) });
export const navAt = (pathname: string) => NAV.find((n) => n.match.test(pathname))?.to;
