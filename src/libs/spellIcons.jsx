import React, { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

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
