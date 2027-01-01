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

/** Branco ou quase preto, o que tiver mais contraste com a cor (#rrggbb). */
export function inkOn(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (l + 0.05) >= (l + 0.05) / 0.055 * 0.6 ? "#ffffff" : "#15110a"; // na dúvida, branco, que lê melhor em cor viva
}

// Dez traços do anel (viewBox 0 0 64 64), a partir do alto, no sentido horário.
const RING = Array.from({ length: 10 }, (_, i) => {
  const at = (a) => `${(32 + 29 * Math.sin(a)).toFixed(2)} ${(32 - 29 * Math.cos(a)).toFixed(2)}`;
  const step = Math.PI / 5;
  return `M${at(i * step + 0.07)}A29 29 0 0 1 ${at((i + 1) * step - 0.07)}`;
});

/**
 * Emblema da classe: o símbolo sobre um disco na cor dela, dentro de um anel de dez traços, um aceso por nível (`level`).
 * Sem `level` (catálogo, classe da mesa), o anel é inteiro; no "xs", só o disco. Dominada: disco dourado.
 */
export function ClassBadge({ name: key, look, size = "md", mastered = false, level, className }) {
  // Classes da mesa usam o ícone de outra classe e cor própria.
  const name = look?.icon || key;
  const color = look?.color || classColor(name);
  const dims = { xs: "size-4", sm: "size-7", md: "size-10", lg: "size-14" }[size];
  const lvl = Number(level);
  const steps = size !== "xs" && !mastered && Number.isFinite(lvl);
  return (
    <span
      className={cn("relative grid shrink-0 place-items-center rounded-full", mastered ? "text-[#2a1c05]" : color ? "text-[var(--cc)] dark:text-[color-mix(in_oklab,var(--cc)_58%,white)]" : "text-primary", dims, className)}
      style={color && !mastered ? { "--cc": color } : undefined}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true" className="absolute inset-0 size-full" fill="none" strokeWidth={size === "xs" ? 6 : 5}>
        {mastered && <circle cx="32" cy="32" r="31.5" fill="#f1c45b" />}
        {mastered && size !== "xs" && <circle cx="32" cy="32" r="26.5" stroke="currentColor" strokeWidth="1.5" opacity="0.55" />}
        {!mastered && <circle cx="32" cy="32" r={size === "xs" ? 31 : 24} fill={color || "var(--primary)"} />}
        {!mastered && !steps && size !== "xs" && <circle cx="32" cy="32" r="29" stroke="currentColor" />}
        {steps && RING.map((d, i) => <path key={i} d={d} stroke="currentColor" opacity={i < lvl ? 1 : 0.2} style={{ transition: "opacity 300ms ease" }} />)}
      </svg>
      <span className="relative grid size-full place-items-center" style={mastered ? undefined : { color: color ? inkOn(color) : "var(--primary-foreground)" }}>
        <ClassIcon name={name} iconClassName={mastered || size === "xs" ? "size-[60%]" : "size-[50%]"} />
      </span>
    </span>
  );
}
