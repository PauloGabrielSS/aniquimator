import React from "react";
import {
  Axe,
  Biohazard,
  BookOpen,
  Brain,
  ChefHat,
  Coins,
  Compass,
  Crosshair,
  Dices,
  Dna,
  Droplet,
  Flag,
  Flame,
  Flower2,
  Footprints,
  GraduationCap,
  Hammer,
  HeartHandshake,
  Megaphone,
  Music,
  Orbit,
  PersonStanding,
  Rocket,
  Shapes,
  Shield,
  ShieldHalf,
  Skull,
  Spade,
  Sword,
  Swords,
  Target,
  Telescope,
  VenetianMask,
  Wind,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";
import classList from "./classes";
import { CLASS_ICON_PATHS } from "./classIconPaths";

/** Ícone provisório (lucide) de cada classe, até chegarem os ícones desenhados. */
const FALLBACK = {
  Arcanist: Orbit,
  "Arcanist-Rework": Orbit,
  Chimerist: Dna,
  Darkblade: Sword,
  Elementalist: Flame,
  Entropist: Dices,
  Fury: Axe,
  Guardian: Shield,
  Loremaster: BookOpen,
  Orator: Megaphone,
  Rogue: Footprints,
  Sharpshooter: Crosshair,
  Spiritist: HeartHandshake,
  Tinkerer: Wrench,
  Wayfarer: Compass,
  Weaponmaster: Swords,
  "Ace of Cards": Spade,
  Necromancer: Skull,
  Chanter: Music,
  Commander: Flag,
  Dancer: PersonStanding,
  Symbolist: Shapes,
  Esper: Brain,
  Mutant: Biohazard,
  Pilot: Rocket,
  Floralist: Flower2,
  Gourmet: ChefHat,
  Invoker: Wind,
  Merchant: Coins,
  Astrologer: Telescope,
  Outlaw: Target,
  "Magic Knight": ShieldHalf,
  Soulforger: Hammer,
  "Crimson Blade": Droplet,
  Trickster: VenetianMask,
};

export const classSlug = (name = "") =>
  String(name)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Livro de origem da classe (ou null para classes criadas pelo usuário). */
export function classBook(name) {
  return classList.find((c) => c.name === name)?.book || null;
}

/** Cor de identidade de cada classe (usada no símbolo e no anel). */
export const CLASS_COLORS = {
  Arcanist: "#6d4bd1",
  "Arcanist-Rework": "#6d4bd1",
  Chimerist: "#3f8f5a",
  Darkblade: "#4b3a6b",
  Elementalist: "#d4562a",
  Entropist: "#7a3fb8",
  Fury: "#b3262f",
  Guardian: "#3e6fb0",
  Loremaster: "#8a6a2f",
  Orator: "#c0397a",
  Rogue: "#3b4a5c",
  Sharpshooter: "#5b7a2c",
  Spiritist: "#d9a520",
  Tinkerer: "#9a6b2f",
  Wayfarer: "#2f8a7e",
  Weaponmaster: "#7d5a3a",
  "Ace of Cards": "#a8283c",
  Necromancer: "#5a3d74",
  Chanter: "#2f7fb8",
  Commander: "#2e5ea8",
  Dancer: "#d0457f",
  Symbolist: "#6b5a9e",
  Esper: "#8b3fc7",
  Mutant: "#4c9a2a",
  Pilot: "#4a6b86",
  Floralist: "#d0577d",
  Gourmet: "#cc7a1f",
  Invoker: "#2f97a8",
  Merchant: "#b58a12",
  Astrologer: "#304c9a",
  Outlaw: "#8b4b2a",
  "Magic Knight": "#3a5b9e",
  Soulforger: "#c25a2b",
  "Crimson Blade": "#9e1b32",
  Trickster: "#7c3fa8",
};
export const classColor = (name) => CLASS_COLORS[name] || null;

/** Ícone da classe (game-icons.net, desenhado na cor do texto); senão o provisório. */
export function ClassIcon({ name, className, iconClassName }) {
  const icon = CLASS_ICON_PATHS[name];
  if (icon) {
    return (
      <svg viewBox={icon.viewBox} className={cn(iconClassName || className)} aria-hidden="true" fill="currentColor">
        <path d={icon.d} />
      </svg>
    );
  }
  const Icon = FALLBACK[name] || GraduationCap;
  return <Icon className={cn(iconClassName || className)} aria-hidden="true" />;
}

/** Ícones que o mestre pode dar a uma classe da mesa. */
export const CLASS_ICONS = Object.keys(CLASS_COLORS).filter((k) => k !== "Arcanist-Rework");

// Dez traços do anel (viewBox 0 0 64 64), a partir do alto, no sentido horário.
const RING = Array.from({ length: 10 }, (_, i) => {
  const at = (a) => `${(32 + 26.5 * Math.sin(a)).toFixed(2)} ${(32 - 26.5 * Math.cos(a)).toFixed(2)}`;
  const step = Math.PI / 5;
  return `M${at(i * step + 0.07)}A26.5 26.5 0 0 1 ${at((i + 1) * step - 0.07)}`;
});

/**
 * Emblema da classe: um disco num tom fechado da cor dela (claro no tema claro, escuro no escuro), com o símbolo
 * e os dez traços de nível (`level`) na mesma cor viva por cima. Sem `level` (catálogo, classe da mesa), o anel é
 * inteiro; no "xs", não há anel. Dominada: disco dourado.
 */
export function ClassBadge({ name: key, look, size = "md", mastered = false, level, className }) {
  // Classes da mesa usam o ícone de outra classe e cor própria.
  const name = look?.icon || key;
  const color = look?.color || classColor(name) || "var(--primary)";
  const dims = { xs: "size-4", sm: "size-7", md: "size-10", lg: "size-14" }[size];
  const tiny = size === "xs";
  const lvl = Number(level);
  const steps = Number.isFinite(lvl);
  return (
    <span
      className={cn(
        "relative grid shrink-0 place-items-center rounded-full",
        mastered
          ? "bg-[#f1c45b] text-[#2a1c05]"
          : "bg-[color-mix(in_oklab,var(--cc)_20%,white)] text-[color-mix(in_oklab,var(--cc)_88%,black)] dark:bg-[color-mix(in_oklab,var(--cc)_66%,black)] dark:text-[color-mix(in_oklab,var(--cc)_26%,white)]",
        dims,
        className
      )}
      style={mastered ? undefined : { "--cc": color }}
    >
      {!tiny && (
        <svg viewBox="0 0 64 64" aria-hidden="true" className="absolute inset-0 size-full" fill="none" stroke="currentColor" strokeWidth="5">
          {mastered ? (
            <circle cx="32" cy="32" r="27" strokeWidth="1.5" opacity="0.55" />
          ) : steps ? (
            RING.map((d, i) => <path key={i} d={d} opacity={i < lvl ? 1 : 0.22} style={{ transition: "opacity 300ms ease" }} />)
          ) : (
            <circle cx="32" cy="32" r="26.5" />
          )}
        </svg>
      )}
      <ClassIcon name={name} iconClassName={cn("relative", mastered || tiny ? "size-[60%]" : "size-[52%]")} />
    </span>
  );
}

/** Classe como uma cartinha em pé (embaixo do retrato): a cor enche de baixo para cima conforme o nível, de 1 a 10. Dominada: dourada. */
export function ClassCard({ name: key, look, level = 0, className }) {
  const name = look?.icon || key;
  const mastered = level >= 10;
  return (
    <span
      className={cn(
        "relative grid h-8 w-[1.375rem] shrink-0 place-items-center overflow-hidden rounded-[5px] border",
        mastered
          ? "border-[#b98a22] bg-[#f1c45b] text-[#2a1c05]"
          : "border-[color-mix(in_oklab,var(--cc)_65%,var(--card))] bg-[color-mix(in_oklab,var(--cc)_12%,white)] text-[color-mix(in_oklab,var(--cc)_75%,black)] dark:bg-[color-mix(in_oklab,var(--cc)_26%,black)] dark:text-[color-mix(in_oklab,var(--cc)_20%,white)]",
        className
      )}
      style={mastered ? undefined : { "--cc": look?.color || classColor(name) || "var(--primary)" }}
    >
      {!mastered && <span data-fill={level} aria-hidden="true" className="absolute inset-0 origin-bottom bg-[color-mix(in_oklab,var(--cc)_38%,white)] transition-transform duration-300 dark:bg-[color-mix(in_oklab,var(--cc)_74%,black)]" style={{ transform: `scaleY(${Math.max(0, level) / 10})` }} />}
      <ClassIcon name={name} iconClassName="relative size-3.5" />
    </span>
  );
}
