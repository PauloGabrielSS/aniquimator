import { Bird, Crown, Flame, Ghost, Leaf, PawPrint, Shield, Skull, Snowflake, Sparkles, Swords, Users } from "lucide-react";

/**
 * Cor e ícone de cada grupo do combate (`enc.groupStyle: { pc: { color, icon }, npc: { … } }`).
 * As classes ficam escritas por inteiro para o Tailwind encontrar.
 */
export const GROUP_COLORS = [
  { id: "emerald", label: "Verde", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300", on: "border-emerald-500/60 bg-emerald-500/5", soft: "border-emerald-500/40 bg-emerald-500/5", ring: "ring-emerald-500/70" },
  { id: "rose", label: "Vermelho", dot: "bg-rose-500", text: "text-rose-700 dark:text-rose-300", on: "border-rose-500/50 bg-rose-500/5", soft: "border-rose-500/40 bg-rose-500/5", ring: "ring-rose-500/70" },
  { id: "sky", label: "Azul", dot: "bg-sky-500", text: "text-sky-700 dark:text-sky-300", on: "border-sky-500/60 bg-sky-500/5", soft: "border-sky-500/40 bg-sky-500/5", ring: "ring-sky-500/70" },
  { id: "violet", label: "Roxo", dot: "bg-violet-500", text: "text-violet-700 dark:text-violet-300", on: "border-violet-500/60 bg-violet-500/5", soft: "border-violet-500/40 bg-violet-500/5", ring: "ring-violet-500/70" },
  { id: "amber", label: "Amarelo", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-300", on: "border-amber-500/60 bg-amber-500/5", soft: "border-amber-500/40 bg-amber-500/5", ring: "ring-amber-500/70" },
  { id: "orange", label: "Laranja", dot: "bg-orange-500", text: "text-orange-700 dark:text-orange-300", on: "border-orange-500/60 bg-orange-500/5", soft: "border-orange-500/40 bg-orange-500/5", ring: "ring-orange-500/70" },
  { id: "teal", label: "Turquesa", dot: "bg-teal-500", text: "text-teal-700 dark:text-teal-300", on: "border-teal-500/60 bg-teal-500/5", soft: "border-teal-500/40 bg-teal-500/5", ring: "ring-teal-500/70" },
  { id: "pink", label: "Rosa", dot: "bg-pink-500", text: "text-pink-700 dark:text-pink-300", on: "border-pink-500/60 bg-pink-500/5", soft: "border-pink-500/40 bg-pink-500/5", ring: "ring-pink-500/70" },
  { id: "slate", label: "Cinza", dot: "bg-slate-500", text: "text-slate-700 dark:text-slate-300", on: "border-slate-500/60 bg-slate-500/5", soft: "border-slate-500/40 bg-slate-500/5", ring: "ring-slate-500/70" },
];

export const GROUP_ICONS = [
  ["users", "Pessoas", Users],
  ["skull", "Caveira", Skull],
  ["shield", "Escudo", Shield],
  ["swords", "Espadas", Swords],
  ["crown", "Coroa", Crown],
  ["flame", "Chama", Flame],
  ["ghost", "Fantasma", Ghost],
  ["paw", "Pata", PawPrint],
  ["bird", "Pássaro", Bird],
  ["leaf", "Folha", Leaf],
  ["snow", "Floco de neve", Snowflake],
  ["sparkles", "Brilho", Sparkles],
];

const DEFAULTS = { pc: { color: "emerald", icon: "users" }, npc: { color: "rose", icon: "skull" } };
// Grupos extras (experimental): cor e ícone de partida diferentes para cada um.
const EXTRA = [{ color: "sky", icon: "shield" }, { color: "violet", icon: "flame" }, { color: "amber", icon: "crown" }, { color: "teal", icon: "ghost" }];
const defaultOf = (g) => DEFAULTS[g] || EXTRA[(Number(String(g).slice(1)) - 3) % EXTRA.length] || EXTRA[0];

/** Cor (classes) e ícone já resolvidos de um grupo. */
export function groupStyle(enc, g) {
  const s = enc?.groupStyle?.[g] || {};
  const d = defaultOf(g);
  const color = GROUP_COLORS.find((c) => c.id === s.color) || GROUP_COLORS.find((c) => c.id === d.color);
  const icon = (GROUP_ICONS.find((i) => i[0] === s.icon) || GROUP_ICONS.find((i) => i[0] === d.icon))[2];
  return { ...color, color: color.id, iconId: s.icon || d.icon, Icon: icon };
}
