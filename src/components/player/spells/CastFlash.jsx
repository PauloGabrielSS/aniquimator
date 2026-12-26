import React, { useState } from "react";
import { cn } from "@/lib/utils";
import DamageAura from "../equipment/DamageAura";
import { DAMAGE_TYPES, damageType, spellDamageTypes } from "../../../libs/damageTypes";

/* Clarão curto de quando algo mágico acontece. O card que recebe precisa de
   `relative isolate`. Movimento em styles/tailwind.css (.aq-cast); em Suaves
   fica só a cor acendendo e apagando. */

const SPARKS = [[8, 0.1, 5], [19, 0.35, 4], [31, 0, 6], [44, 0.25, 4], [56, 0.1, 5], [68, 0.4, 6], [79, 0.05, 4], [91, 0.3, 5]];
const HEAL = /(recupera|cura|restaura)[^.]{0,60}(\bPV\b|pontos de vida)/i;

/** Efeito do feitiço: o tipo de dano, cura, ou magia sem elemento. */
export function castKind(spell, t = (x) => x) {
  if (spell.spellType === "gamble") return "arcane";
  const description = String(t(spell.description || "")).replace(/[*【】]/g, "");
  const type = spellDamageTypes({ ...spell, description }).find((k) => damageType(k));
  // Sem dano no texto, o nome ainda pode dizer o elemento (exemplo: Arma das Trevas).
  const named = DAMAGE_TYPES.find((d) => d.key !== "physical" && d.re.test(String(t(spell.name || "")).toLowerCase()))?.key;
  return type || named || (!spell.isOffensive && HEAL.test(description) ? "heal" : "arcane");
}

/** A cor do feitiço (do elemento; cura verde; sem elemento, a cor do tema). Usada no botão de lançar. */
export function spellColor(spell, t) {
  const kind = castKind(spell, t);
  return spell.spellType === "gamble" ? "#a855f7" : damageType(kind)?.color || (kind === "heal" ? "#34d399" : "var(--primary)");
}

/** `kind`: tipo de dano, "water", "dance", "bio", "heal", "arcane", "merge" ou "dismiss". Some sozinho; mude a `key` para repetir. */
export default function CastFlash({ kind, color, strong }) {
  const [on, setOn] = useState(true);
  if (!on) return null;
  const type = damageType(kind);
  const drawn = type || ["water", "dance", "bio"].includes(kind);
  return (
    <span
      aria-hidden="true"
      data-cast={kind}
      className={cn("aq-cast", strong && "aq-cast-strong")}
      style={{ "--aura": color || type?.color || (kind === "heal" ? "#34d399" : "var(--primary)") }}
      onAnimationEnd={(e) => e.target === e.currentTarget && setOn(false)}
    >
      <i className="aq-cast-ring" />
      {strong && <i className="aq-cast-ring aq-cast-ring2" />}
      {drawn ? <DamageAura type={kind} color={color} /> : SPARKS.map(([x, d, s]) => <i key={x} className="aq-cast-spark" style={{ left: `${x}%`, width: s, height: s, animationDelay: `${d}s` }} />)}
    </span>
  );
}
