import React from "react";
import { cn } from "@/lib/utils";
import { ARCANA_ICONS } from "../../../libs/arcanaIconData";
import { suggestSpellIcon, useSpellIcons } from "../../../libs/spellIcons";

// Janela em arco de catedral, com raios saindo de trás do desenho (viewBox 0 0 64 64).
const ARCH = "M5 62V28C5 14 18 9 32 1c14 8 27 13 27 27v34Z";
const PANE = "M11 57V30c0-10 10-14 21-21 11 7 21 11 21 21v27Z";
const RAYS = Array.from({ length: 7 }, (_, i) => {
  const at = (deg) => `${(32 + 24 * Math.cos((deg * Math.PI) / 180)).toFixed(1)} ${(36 + 24 * Math.sin((deg * Math.PI) / 180)).toFixed(1)}`;
  return `M32 36L${at(i * 27 - 177)}L${at(i * 27 - 165)}Z`;
}).join("");

/** Arcano num altar em arco. Desenho e cor do livro; nos criados pela mesa, desenho sugerido pelos domínios e cor do tema. */
export function ArcanaBadge({ arcana, size = "lg" }) {
  const icons = useSpellIcons();
  const known = ARCANA_ICONS[arcana.name];
  const icon = known || suggestSpellIcon(icons, { name: arcana.name, description: `${arcana.domain || ""} ${arcana.description || ""}` });
  const color = known?.color || "var(--primary)";
  const deep = `color-mix(in oklab, ${color} 45%, black)`;
  const edge = `color-mix(in oklab, ${color} 55%, white)`;
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("shrink-0", size === "lg" ? "size-16" : "size-10")}>
      <path d={ARCH} style={{ fill: deep }} />
      <path d={PANE} style={{ fill: color }} />
      <path d={RAYS} style={{ fill: deep }} opacity="0.45" />
      {icon && (
        <svg x="17" y="20" width="30" height="30" viewBox={icon.vb} style={{ fill: known ? "#fff" : "var(--primary-foreground)" }}>
          <path d={icon.d} />
        </svg>
      )}
      <path d={ARCH} fill="none" strokeWidth="2" strokeLinejoin="round" style={{ stroke: edge }} />
      <path d="M7 57h50" strokeWidth="2" style={{ stroke: edge }} />
    </svg>
  );
}
