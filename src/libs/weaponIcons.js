// Ícones que a pessoa escolhe para uma arma personalizada (campo `icon` do item).
// Só a chave fica salva; o desenho vem daqui (game-icons, via react-icons).
import {
  GiBattleAxe, GiBoomerang, GiBowArrow, GiBroadDagger, GiBroadsword, GiCannon, GiChakram, GiCrossbow, GiCrystalBall, GiCrystalWand, GiDaggers, GiFist, GiFlail,
  GiFlamethrower, GiGauntlet, GiGlaive, GiHarpoonTrident, GiKatana, GiKnifeThrust, GiLightningSaber, GiMaceHead, GiMagicSwirl, GiNunchaku, GiPistolGun, GiPocketBow,
  GiRelicBlade, GiRevolver, GiSai, GiScythe, GiShuriken, GiSickle, GiSpellBook, GiSpikedMace, GiStoneSpear, GiTridentShield, GiWarhammer, GiWhip, GiWizardStaff,
} from "react-icons/gi";

export const WEAPON_ICONS = [
  ["broadsword", "Espada", GiBroadsword],
  ["katana", "Katana", GiKatana],
  ["relic-blade", "Lâmina antiga", GiRelicBlade],
  ["saber", "Sabre de luz", GiLightningSaber],
  ["dagger", "Adaga", GiBroadDagger],
  ["daggers", "Adagas", GiDaggers],
  ["knife", "Faca", GiKnifeThrust],
  ["sai", "Sai", GiSai],
  ["axe", "Machado", GiBattleAxe],
  ["warhammer", "Martelo", GiWarhammer],
  ["mace", "Maça", GiMaceHead],
  ["spiked-mace", "Maça cravada", GiSpikedMace],
  ["flail", "Mangual", GiFlail],
  ["spear", "Lança", GiStoneSpear],
  ["trident", "Tridente", GiHarpoonTrident],
  ["glaive", "Glaive", GiGlaive],
  ["scythe", "Foice", GiScythe],
  ["sickle", "Foice curta", GiSickle],
  ["whip", "Chicote", GiWhip],
  ["nunchaku", "Nunchaku", GiNunchaku],
  ["fist", "Punho", GiFist],
  ["gauntlet", "Manopla", GiGauntlet],
  ["bow", "Arco", GiBowArrow],
  ["short-bow", "Arco curto", GiPocketBow],
  ["crossbow", "Besta", GiCrossbow],
  ["pistol", "Pistola", GiPistolGun],
  ["revolver", "Revólver", GiRevolver],
  ["cannon", "Canhão", GiCannon],
  ["flamethrower", "Lança-chamas", GiFlamethrower],
  ["shuriken", "Shuriken", GiShuriken],
  ["chakram", "Chakram", GiChakram],
  ["boomerang", "Bumerangue", GiBoomerang],
  ["staff", "Cajado", GiWizardStaff],
  ["wand", "Varinha", GiCrystalWand],
  ["orb", "Orbe", GiCrystalBall],
  ["tome", "Grimório", GiSpellBook],
  ["magic", "Magia", GiMagicSwirl],
  ["trident-shield", "Tridente e escudo", GiTridentShield],
];

/** O componente do ícone escolhido, ou null (a tela usa o ícone padrão). */
export const weaponIcon = (key) => WEAPON_ICONS.find((i) => i[0] === key)?.[2] || null;
