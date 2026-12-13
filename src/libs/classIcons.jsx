import React, { useState } from "react";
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

/**
 * Classes que já têm ícone desenhado em public/class-icons/<slug>.webp.
 * Ao adicionar um ícone novo, coloque o slug aqui.
 */
export const CLASS_ICON_FILES = new Set([]);

/** Livro de origem da classe (ou null para classes criadas pelo usuário). */
export function classBook(name) {
  return classList.find((c) => c.name === name)?.book || null;
}

/** Ícone da classe: imagem desenhada, se existir; senão o ícone provisório. */
export function ClassIcon({ name, className, iconClassName }) {
  const slug = classSlug(name);
  const [broken, setBroken] = useState(false);
  if (CLASS_ICON_FILES.has(slug) && !broken) {
    return (
      <img
        src={`/class-icons/${slug}.webp`}
        alt=""
        draggable={false}
        onError={() => setBroken(true)}
        className={cn("object-contain [image-rendering:pixelated]", className)}
      />
    );
  }
  const Icon = FALLBACK[name] || GraduationCap;
  return <Icon className={cn(iconClassName || className)} aria-hidden="true" />;
}
