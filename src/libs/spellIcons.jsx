import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { spellDamageTypes } from "./damageTypes";

// Os desenhos (≈100 KB) só são baixados quando algum feitiço aparece na tela.
let cache = null;
let loading = null;
const listeners = new Set();
function load() {
  if (cache || loading) return loading;
  loading = import("./spellIconData").then((m) => {
    cache = m.SPELL_ICONS;
    listeners.forEach((fn) => fn(cache));
    return cache;
  });
  return loading;
}

export function useSpellIcons() {
  const [icons, setIcons] = useState(cache);
  useEffect(() => {
    if (cache) return;
    listeners.add(setIcons);
    load();
    return () => listeners.delete(setIcons);
  }, []);
  return icons;
}

const norm = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

/** Escolhe um ícone pelo nome e pelo efeito do feitiço (palavras-chave em português). */
export function suggestSpellIcon(icons, { name, description, isOffensive } = {}) {
  if (!icons) return null;
  const n = norm(name);
  const d = norm(description);
  let best = null;
  let bestScore = 0;
  for (const ic of icons) {
    let score = 0;
    for (const kw of ic.kw) {
      const k = norm(kw);
      if (k.length < 3) continue;
      if (n.includes(k)) score += 3;
      else if (d.includes(k)) score += 1;
    }
    if (score > bestScore) {
      best = ic;
      bestScore = score;
    }
  }
  return best || icons.find((i) => i.id === (isOffensive ? "explosao" : "magia")) || icons[0];
}

export function resolveSpellIcon(icons, spell) {
  if (!icons) return null;
  if (spell?.icon) {
    const chosen = icons.find((i) => i.id === spell.icon);
    if (chosen) return chosen;
  }
  return suggestSpellIcon(icons, spell);
}

/** Desenha um ícone do catálogo na cor do texto. */
export function SpellGlyph({ icon, className }) {
  if (!icon) return <span className={cn("block animate-pulse rounded bg-current opacity-20", className)} />;
  return (
    <svg viewBox={icon.vb} className={className} fill="currentColor" aria-hidden="true">
      <path d={icon.d} />
    </svg>
  );
}

/** Ícone do feitiço já resolvido (escolhido ou automático). */
export function SpellIcon({ spell, className }) {
  const icons = useSpellIcons();
  return <SpellGlyph icon={resolveSpellIcon(icons, spell)} className={className} />;
}

// Fundo do quadradinho por tipo de dano: a cor do tipo, mais fechada para o desenho branco aparecer.
export const SPELL_TILE = {
  physical: "#6f6d6a",
  wind: "#67860c",
  bolt: "#a38600",
  dark: "#7d1035",
  earth: "#8a5a18",
  fire: "#cf5a08",
  ice: "#2480b0",
  light: "#b07a2a",
  poison: "#b43c7c",
};

/** Cor do feitiço: o tipo de dano; sem tipo, vermelho se ofensivo e nulo (cor do tema) se não. */
export const spellTileColor = (spell) => spellDamageTypes(spell).map((k) => SPELL_TILE[k]).find(Boolean) || (spell?.isOffensive ? "#b52a2a" : null);

/** Ícone do feitiço num quadradinho liso; com mais de um alvo, um ponto para cada embaixo (acima de 5, "×N"). */
export function SpellTile({ spell, targets, className = "size-10 rounded-xl", glyph = "size-6" }) {
  const color = spellTileColor(spell);
  const n = Math.floor(Number(targets) || 0);
  return (
    <span className="flex shrink-0 flex-col items-center gap-1">
      <span className={cn("grid place-items-center", color ? "text-white" : "bg-primary text-primary-foreground", className)} style={color ? { background: color } : undefined}>
        <SpellIcon spell={spell} className={glyph} />
      </span>
      {n > 1 && (
        <span role="img" aria-label={`Até ${n} alvos`} title={`Até ${n} alvos`} className={cn("flex items-center justify-center gap-[3px] text-[0.6875rem] font-bold leading-none tabular-nums", !color && "text-primary")} style={color ? { color: `color-mix(in oklab, ${color} 75%, var(--foreground))` } : undefined}>
          {n > 5 ? `×${n}` : Array.from({ length: n }, (_, i) => <span key={i} className="size-[5px] rounded-full bg-current" />)}
        </span>
      )}
    </span>
  );
}
