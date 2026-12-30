import React from "react";
import { Armchair, Bot, CircuitBoard, Crosshair, Expand, Feather, Focus, Gem, Layers, Magnet, PersonStanding, Pickaxe, Plane, Puzzle, Radar, Reply, Rocket, ShieldHalf, ShieldPlus, Ship, Shirt, Swords, Zap } from "lucide-react";
import { GiBattleAxe, GiBowArrow, GiBroadsword, GiCannon, GiCrystalBall, GiFlail, GiFlamethrower, GiGauntlet, GiHarpoonTrident, GiHorseHead, GiKatana, GiMinigun, GiRelicBlade, GiRoundShield, GiScythe, GiStoneSpear, GiWizardStaff } from "react-icons/gi";
import ClassTile from "./ClassTile";

const FRAME = { pilot_frame_exoskeleton: PersonStanding, pilot_frame_mecha: Bot, pilot_frame_steed: GiHorseHead };
const MODULE = {
  flexible_plating: Feather, heavy_plating: ShieldPlus, runic_plating: Gem, standard_plating: Layers,
  arcane: GiWizardStaff, axe: GiBattleAxe, blade: GiKatana, bow: GiBowArrow, cannon: GiCannon, claw: GiGauntlet, claymore: GiRelicBlade, esoteric: GiCrystalBall,
  flail: GiFlail, flamer: GiFlamethrower, machine_gun: GiMinigun, rifle: Crosshair, scythe: GiScythe, shield: GiRoundShield, spear: GiStoneSpear, sword: GiBroadsword, trident: GiHarpoonTrident,
  aerial: Plane, "anti-element": ShieldHalf, advanced_targeting: Focus, counterstrike: Reply, excavation: Pickaxe, expanded_plating: Expand, magistatic: Magnet, power: Zap,
  rapid_interface: CircuitBoard, seafarer: Ship, seat: Armchair, secondary_offensive: Swords, sensor: Radar, turbo: Rocket,
};
// Armadura azul, arma vermelha, suporte verde.
const KIND = { pilot_module_armor: ["#2f6f94", Shirt], pilot_module_weapon: ["#a3343c", GiBroadsword], pilot_module_support: ["#3f7a3a", Puzzle] };

/** Emblema do veículo, na cor do tema, com o tipo de estrutura. */
export function VehicleBadge({ vehicle, className }) {
  const Icon = FRAME[vehicle?.frame] || PersonStanding;
  return <ClassTile shape="crest" icon={<Icon />} className={className} />;
}

/** Emblema de um módulo: a cor diz se é armadura, arma ou suporte. */
export function ModuleBadge({ module, className = "size-10" }) {
  const [color, fallback] = KIND[module.type] || [undefined, Puzzle];
  const Icon = MODULE[String(module.name).replace("pilot_module_", "")] || fallback;
  return <ClassTile shape="crest" color={color} icon={<Icon />} className={className} />;
}
