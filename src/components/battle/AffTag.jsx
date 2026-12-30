import React from "react";
import { cn } from "@/lib/utils";

const AFF = {
  vu: ["VU", "Vulnerável", "bg-emerald-700 text-white"],
  rs: ["RES", "Resistente", "bg-amber-400 text-black"],
  im: ["IM", "Imune", "bg-red-700 text-white"],
  ab: ["ABS", "Absorve", "bg-red-700 text-white"],
};

/** O feitiço ou a arma diz que ignora Resistência? */
export const ignoresResistance = (text) => /ignora[^.]*Resist|ignores?[^.]*Resist/i.test(String(text || "").replace(/\*\*/g, ""));

/**
 * Aviso de como o alvo recebe este tipo de dano. `affs` é só o que o Estudo já
 * revelou aos jogadores: sem isso, não aparece nada.
 */
export default function AffTag({ affs, type, pierce, className }) {
  const v = type && affs?.[type];
  if (!AFF[v] || (v === "rs" && pierce)) return null;
  const [short, name, cls] = AFF[v];
  return (
    <span title={`${name} a este dano`} className={cn("shrink-0 rounded px-1 text-[0.5625rem] font-bold leading-4", cls, className)}>
      {short}
      <span className="sr-only">: {name} a este dano</span>
    </span>
  );
}
