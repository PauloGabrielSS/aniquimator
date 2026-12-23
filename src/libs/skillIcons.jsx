import React, { useEffect, useState } from "react";
import { BookMarked } from "lucide-react";
import { cn } from "@/lib/utils";

// Desenhos das habilidades e dos poderes heroicos (≈430 KB): só baixados quando aparecem na tela.
let cache = null;
const keyOf = (name) => "~" + String(name || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
let loading = null;
const listeners = new Set();
function load() {
  if (cache || loading) return loading;
  loading = Promise.all([import("./skillIconData"), import("./heroicIconData")]).then(([m, h]) => {
    cache = { ...m.SKILL_ICONS, ...h.HEROIC_ICONS };
    // Nomes digitados à mão ("SELOS RITUAIS", "selos rituais") também acham o desenho.
    for (const [k, v] of Object.entries(cache)) cache[keyOf(k)] ??= v;
    listeners.forEach((fn) => fn(cache));
    return cache;
  });
  return loading;
}

// Habilidades do material de teste usam o desenho da que substituem ou da mais parecida.
const SAME_ICON = {
  "Brave Brawler": "Frenzy", "Meteor Slam": "Frenzy", "Agile Defender": "Bodyguard", "Second Slicer": "Stolen Time", "Spell Buffet": "Spell Mimic",
  "Quick Summoning": "Emergency Arcanum", "Phantom Strength": "Arcane Circle",
};

export function useSkillIcons() {
  const [icons, setIcons] = useState(cache);
  useEffect(() => {
    if (cache) return;
    listeners.add(setIcons);
    load();
    return () => listeners.delete(setIcons);
  }, []);
  return icons;
}

/**
 * Ícone de uma habilidade de classe (pelo nome em inglês, a chave do livro),
 * só o desenho, sem fundo. Habilidades próprias usam um ícone genérico.
 */
export function SkillIcon({ skillName, className, fallback: Fallback = BookMarked }) {
  const icons = useSkillIcons();
  const icon = icons?.[skillName] || icons?.[SAME_ICON[skillName]] || icons?.[keyOf(skillName)];
  if (!icon) {
    return <Fallback aria-hidden className={cn("size-5 shrink-0 opacity-60", className)} />;
  }
  return (
    <svg aria-hidden viewBox={icon.vb} className={cn("size-5 shrink-0 fill-current", className)}>
      <path d={icon.d} />
    </svg>
  );
}
