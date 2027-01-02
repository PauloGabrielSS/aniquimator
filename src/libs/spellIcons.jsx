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

// Formato do fundo por classe (viewBox 0 0 64 64). Classe sem formato próprio usa o quadradinho.
// O cartão mostrado à mesa só leva o nome da classe em português, então ele também vale como chave.
const LOTUS = { d: "M32 1c8 5 11 9 11 14 7-3 12-1 20 4-2 9-5 12-9 13 4 1 7 4 9 13-8 5-13 7-20 4 0 5-3 9-11 14-8-5-11-9-11-14-7 3-12 1-20-4 2-9 5-12 9-13-4-1-7-4-9-13 8-5 13-7 20-4 0-5 3-9 11-14Z", inner: { fill: "currentColor", opacity: 0.16 } };
const GEAR = {
  // Disco com oito dentes; todos no sentido horário, para as sobreposições não furarem.
  d: `M32 7A25 25 0 0 1 32 57A25 25 0 0 1 32 7Z${Array.from({ length: 8 }, (_, i) => {
    const at = (x, y) => {
      const a = (i * Math.PI) / 4;
      return `${(32 + (x - 32) * Math.cos(a) - (y - 32) * Math.sin(a)).toFixed(2)} ${(32 + (x - 32) * Math.sin(a) + (y - 32) * Math.cos(a)).toFixed(2)}`;
    };
    return `M${at(26, 13)}L${at(26, 3)}Q${at(26, 1)} ${at(28, 1)}L${at(36, 1)}Q${at(38, 1)} ${at(38, 3)}L${at(38, 13)}Z`;
  }).join("")}`,
  inner: { fill: "none", stroke: "currentColor", strokeWidth: 1.2, strokeDasharray: "2 2.6", opacity: 0.7 },
};
const ECLIPSE = {
  // Coroa de doze raios e o disco escuro na frente.
  d: `M32 8A24 24 0 0 1 32 56A24 24 0 0 1 32 8Z${Array.from({ length: 12 }, (_, i) => {
    const at = (deg, r) => `${(32 + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(32 - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
    return `M${at(i * 30, i % 2 ? 28 : 32)}L${at(i * 30 + 9, 22)}L${at(i * 30 - 9, 22)}Z`;
  }).join("")}`,
  inner: { r: 20, fill: "#000", opacity: 0.62 },
};
const EGG = {
  d: "M32 1c14 0 25 20 25 37S46 63 32 63 7 55 7 38 18 1 32 1Z",
  // Casca trincada e pintas; o desenho fica na metade de baixo.
  details: (
    <>
      <path d="M9 28l8 5 6-7 9 6 8-6 7 7 8-5" fill="none" stroke="#000" strokeWidth="2.4" strokeLinejoin="round" opacity="0.38" />
      <circle cx="26" cy="15" r="3" fill="currentColor" opacity="0.35" />
      <circle cx="39" cy="18" r="2.2" fill="currentColor" opacity="0.35" />
    </>
  ),
  down: "42%",
};
const burst = (points, out, into) =>
  `M${Array.from({ length: points * 2 }, (_, i) => {
    const a = (i * Math.PI) / points;
    const r = i % 2 ? into : out;
    return `${(32 + r * Math.sin(a)).toFixed(2)} ${(32 - r * Math.cos(a)).toFixed(2)}`;
  }).join("L")}Z`;
/** No Elementalista, o próprio fundo tem a forma do elemento; sem elemento, uma esfera. */
export const ELEMENT_SHAPE = {
  fire: { d: "M35 1c2 9 15 15 22 26 9 17-3 36-25 36S-2 45 7 28c3-6 7-9 8-15 5 2 8 6 9 10 1-8 4-16 11-22Z", down: "20%" },
  ice: { d: burst(6, 32, 22.5) },
  bolt: { d: "M38 1 58 7 52 20 63 29 51 38 56 53 38 51 26 63 22 49 3 48 12 34 1 21 20 18 24 4 33 11Z" },
  wind: { d: "M17 56C2 56-4 39 9 32 4 17 20 6 31 14 39 1 60 8 56 26 69 31 66 54 49 55 40 62 25 62 17 56Z", down: "6%" },
  earth: { d: "M18 5 42 2 58 14 62 38 50 58 24 62 6 50 2 26Z" },
  light: { d: burst(8, 32, 24) },
  dark: { d: "M32 1C50 1 59 14 59 32V62L50 54 41 63 32 55 23 63 14 54 5 62V32C5 14 14 1 32 1Z", down: "-6%" },
  poison: { d: "M32 0C40 11 57 23 57 40A25 23.5 0 0 1 7 40C7 23 24 11 32 0Z", down: "20%" },
  physical: { d: "M14 4H50L60 14V50L50 60H14L4 50V14Z" },
  none: { d: "M32 4A28 28 0 0 1 32 60A28 28 0 0 1 32 4Z" },
};
const elementShape = (spell) => ELEMENT_SHAPE[spellDamageTypes(spell).find((k) => ELEMENT_SHAPE[k]) || "none"];
export const SPELL_SHAPE = { Elementalist: elementShape, Elementalista: elementShape, Chimerist: EGG, Quimerista: EGG, Entropist: ECLIPSE, Entropista: ECLIPSE, Spiritist: LOTUS, Espiritualista: LOTUS, Tinkerer: GEAR, Inventor: GEAR };

/** Desenho quase branco, tingido da cor do feitiço: a mesma receita das habilidades e das classes. */
const TINT = "text-[color-mix(in_oklab,var(--spell)_20%,white)]";

/**
 * Ícone do feitiço sobre um fundo liso: o formato diz a classe (`cls`), a cor diz o tipo de dano e,
 * com mais de um alvo, há um ponto para cada embaixo (acima de 5, "×N").
 */
export function SpellTile({ spell, cls, targets, className = "size-10 rounded-xl", glyph = "size-6" }) {
  const color = spellTileColor(spell);
  const own = SPELL_SHAPE[cls];
  const shape = typeof own === "function" ? own(spell) : own;
  const n = Math.floor(Number(targets) || 0);
  return (
    <span className="flex shrink-0 flex-col items-center gap-1">
      <span className={cn("relative grid place-items-center", TINT, !shape && "bg-[var(--tile)]", className, shape && "mb-0.5")} style={{ "--spell": color || "var(--primary)", "--tile": `color-mix(in oklab, var(--spell) ${color ? 86 : 64}%, black)` }}>
        {shape && (
          // Passa 4 px da caixa de cada lado, para o desenho não encolher demais. Sem `max-w-none`, o reset dos
          // SVGs (max-width: 100%) corta a largura e o fundo sai do centro.
          <svg viewBox="0 0 64 64" aria-hidden="true" className="absolute -left-1 -top-1 size-[calc(100%+0.5rem)] max-w-none">
            <path d={shape.d} style={{ fill: "var(--tile)" }} />
            {shape.inner && <circle cx="32" cy="32" r="19.5" {...shape.inner} />}
            {shape.details}
          </svg>
        )}
        <span className="relative" style={shape?.down ? { translate: `0 ${shape.down}` } : undefined}>
          <SpellIcon spell={spell} className={cn(glyph, shape && "scale-[0.85]")} />
        </span>
      </span>
      {n > 1 && (
        <span role="img" aria-label={`Até ${n} alvos`} title={`Até ${n} alvos`} className={cn("flex items-center justify-center gap-[3px] text-[0.6875rem] font-bold leading-none tabular-nums", !color && "text-primary")} style={color ? { color: `color-mix(in oklab, ${color} 75%, var(--foreground))` } : undefined}>
          {n > 5 ? `×${n}` : Array.from({ length: n }, (_, i) => <span key={i} className="size-[5px] rounded-full bg-current" />)}
        </span>
      )}
    </span>
  );
}
