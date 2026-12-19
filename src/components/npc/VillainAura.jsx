import React from "react";
import DamageAura from "../player/equipment/DamageAura";

const COLOR = { minor: "#7c3aed", major: "#be123c", supreme: "#b45309" };

/** Aura sombria de vilão, mais forte conforme a importância. `still`: parada até passar o mouse (galeria). */
export default function VillainAura({ npc, still }) {
  const color = COLOR[npc?.villain];
  if (!color) return null;
  return <DamageAura type="dark" color={color} className={`aq-villain aq-villain-${npc.villain}${still ? " aq-villain-still" : ""}`} />;
}
