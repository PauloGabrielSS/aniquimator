import React, { useEffect, useState } from "react";
import { BookMarked } from "lucide-react";
import { cn } from "@/lib/utils";

// Desenhos das habilidades (≈250 KB): só baixados quando aparecem na tela.
let cache = null;
let loading = null;
const listeners = new Set();
function load() {
  if (cache || loading) return loading;
  loading = import("./skillIconData").then((m) => {
    cache = m.SKILL_ICONS;
    listeners.forEach((fn) => fn(cache));
    return cache;
  });
  return loading;
}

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
export function SkillIcon({ skillName, className }) {
  const icons = useSkillIcons();
  const icon = icons?.[skillName];
  if (!icon) {
    return <BookMarked aria-hidden className={cn("size-5 shrink-0 opacity-60", className)} />;
  }
  return (
    <svg aria-hidden viewBox={icon.vb} className={cn("size-5 shrink-0 fill-current", className)}>
      <path d={icon.d} />
    </svg>
  );
}
