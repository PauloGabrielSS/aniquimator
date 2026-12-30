import React from "react";
import { Biohazard, HandHeart, Sparkles, Star, Sun, Sword, Swords, WandSparkles } from "lucide-react";
import ClassTile from "./ClassTile";

// Conjuntos do Carteador (ids em SETS, SpellDeck.jsx).
export const SET_LOOK = {
  jackpot: ["#967200", Star],
  magicFlush: ["#6d3fc0", WandSparkles],
  blindingFlush: ["#b86a14", Sun],
  fullStatus: ["#1f8060", Biohazard],
  tripleSupport: ["#2f64a8", HandHeart],
  doubleTrouble: ["#a3343c", Swords],
  magicPair: ["#b43c7c", Sword],
};

/** Conjunto de cartas numa ficha de aposta. */
export default function SetChip({ id, className = "size-10" }) {
  const [color, Icon] = SET_LOOK[id] || [undefined, Sparkles];
  return <ClassTile shape="chip" color={color} icon={<Icon />} className={className} />;
}
