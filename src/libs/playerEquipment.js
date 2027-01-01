// Equipamento em uso pela ficha: armas (inclusive personalizadas e Escudos
// Gêmeos), armadura, escudos, acessórios, bônus de precisão/dano e a rolagem
// de ataque. Mesmas regras do PlayerEquipment original.

import weaponCatalog from "./weapons";
import { damageMods, passives } from "./passives";
import { derivePlayer } from "./playerDerived";
import { isSecondaryForm } from "./customWeaponForm";
import { sphereBonus } from "./technospheres";

const sumSkill = (player, special) =>
  (player.classes || [])
    .flatMap((c) => c.skills || [])
    .filter((s) => s.specialSkill === special)
    .reduce((t, s) => t + (Number(s.currentLvl) || 0), 0);

const ATT_KEY = { dexterity: "DES", insight: "AST", might: "VIG", will: "VON", willpower: "VON" };
export const attrShort = (k) => ATT_KEY[k] || "DES";

function customStats(w, secondary) {
  const customizations = (secondary ? w.secondCurrentCustomizations : w.customizations) || [];
  const category = secondary ? w.secondSelectedCategory : w.category;
  let damage = 5;
  let precision = 0;
  let martial = false;
  for (const c of customizations) {
    switch (c?.name) {
      case "weapon_customization_accurate":
        precision += 2;
        break;
      case "weapon_customization_elemental":
        damage += 2;
        break;
      case "weapon_customization_powerful":
        damage += category === "weapon_category_heavy" ? 7 : 5;
        martial = true;
        break;
      case "weapon_customization_magicdefenseboost":
      case "weapon_customization_quick":
        martial = true;
        break;
      default:
        break;
    }
  }
  if (!secondary && w.overrideDamage) damage = Number(w.customDamageMod) || 0;
  if (!secondary && w.overrideAccuracy) precision = Number(w.customAccuracyMod) || 0;
  damage += parseInt((secondary ? w.secondDamageModifier : w.damageModifier) || 0, 10);
  precision += parseInt((secondary ? w.secondPrecModifier : w.precModifier) || 0, 10);
  return { damage, precision, martial };
}

export function normalizeCustom(w) {
  const transforming = (w.customizations || []).some((c) => c.name === "weapon_customization_transforming");
  const secondary = isSecondaryForm(w);
  const s = customStats(w, secondary);
  const range = secondary ? w.secondSelectedRange || "weapon_range_melee" : w.range || "weapon_range_melee";
  const check = (secondary ? w.secondSelectedAccuracyCheck : w.accuracyCheck) || { att1: "dexterity", att2: "might" };
  let type = secondary ? w.secondSelectedType || "physical" : w.type || "physical";
  if (!secondary && (w.overrideType || w.overrideDamageType) && w.customDamageType) type = w.customDamageType;
  if (secondary && w.secondOverrideDamageType && w.secondCustomDamageType) type = w.secondCustomDamageType;
  return {
    key: "cw-" + (w.name || "") + (secondary ? "-2" : ""),
    name: secondary ? w.secondWeaponName || `${w.name} (forma 2)` : w.name,
    category: secondary ? w.secondSelectedCategory || "weapon_category_brawling" : w.category || "weapon_category_brawling",
    melee: range === "weapon_range_melee",
    // Personalizada é de duas mãos, a não ser que a pessoa escolha uma (`hands: 1`).
    hands: secondary && [1, 2].includes(Number(w.secondHands)) ? Number(w.secondHands) : Number(w.hands) === 1 ? 1 : 2,
    martial: s.martial,
    att1: check.att1 === "willpower" ? "will" : check.att1,
    att2: check.att2 === "willpower" ? "will" : check.att2,
    prec: s.precision,
    damage: s.damage,
    type,
    // A segunda forma pode ter qualidade própria; vazia, vale a da principal.
    quality: (secondary && w.secondQuality) || w.quality || "",
    isCustom: true,
    icon: (secondary && w.secondIcon) || w.icon || undefined,
    isTransforming: transforming,
    isSecondaryForm: secondary,
    original: w,
  };
}

const UNARMED = weaponCatalog.find((w) => w.name === "Unarmed Strike");

export function getEquipment(player) {
  const weapons = (player.weapons || []).filter((x) => x.isEquipped);
  const customWeapons = (player.customWeapons || []).filter((x) => x.isEquipped);
  const armor = (player.armor || []).filter((x) => x.isEquipped);
  const shields = (player.shields || []).filter((x) => x.isEquipped);
  const accessories = (player.accessories || []).filter((x) => x.isEquipped);

  const vehicle = (player.classes || [])
    .flatMap((c) => c.spells || [])
    .filter((s) => s && s.spellType === "pilot-vehicle" && (s.showInPlayerSheet ?? true))
    .flatMap((s) => s.vehicles || [])
    .find((v) => v.enabled);
  const modules = (vehicle?.modules || []).filter((m) => m.equipped);
  const hasArmorModule = modules.some((m) => m.type === "pilot_module_armor");

  const list = [
    ...weapons.map((w, i) => ({
      key: `w-${i}-${w.name}`,
      name: w.name,
      category: w.category,
      melee: !!w.melee,
      hands: w.hands,
      martial: !!w.martial,
      att1: w.att1 || "dexterity",
      att2: w.att2 || "might",
      prec: Number(w.prec) || 0,
      damage: Number(w.damage) || 0,
      type: w.type || "physical",
      quality: w.quality || "",
    })),
    ...customWeapons.map((w) => {
      const c = normalizeCustom(w);
      const b = sphereBonus(player.tech, w, "weapon");
      return { ...c, prec: c.prec + b.prec, damage: c.damage + b.damage, type: b.type || c.type };
    }),
  ];

  // Guardião — Escudeiro Duplo: com 2 escudos, ganha o ataque "Escudos Gêmeos".
  const dualShield = (player.classes || []).some((c) =>
    (c.skills || []).some((s) => s.specialSkill === "Dual Shieldbearer" && s.currentLvl === 1)
  );
  if (dualShield && shields.length >= 2) {
    list.push({
      key: "twin-shields",
      name: "Escudos Gêmeos",
      category: "Brawling",
      melee: true,
      hands: 2,
      martial: false,
      att1: "might",
      att2: "might",
      prec: 0,
      damage: 5 + sumSkill(player, "Defensive Mastery"),
      type: "physical",
      quality: "Causa dano adicional igual ao seu NP em Maestria Defensiva.",
    });
  }

  // Sem arma nenhuma na lista ou com as mãos cheias, sempre dá para atacar desarmado. `bare`: não é um item da ficha.
  if (!list.some((w) => w.name === UNARMED.name))
    list.push({ ...UNARMED, key: "unarmed", bare: true, icon: "fist", quality: "" });

  const sumOf = (items, field) => items.reduce((t, x) => t + (Number(x[field]) || 0), 0);
  const armorField = (f) => (armor.length ? Number(armor[0][f]) || 0 : 0);
  const mods = {
    precMelee:
      (player.modifiers?.meleePrec || 0) + armorField("precModifier") + sumOf(shields, "precModifier") + sumOf(accessories, "precModifier") + sumSkill(player, "Melee Weapon Mastery"),
    precRanged:
      (player.modifiers?.rangedPrec || 0) + armorField("precModifier") + sumOf(shields, "precModifier") + sumOf(accessories, "precModifier") + sumSkill(player, "Ranged Weapon Mastery"),
    dmgMelee: armorField("damageMeleeModifier") + sumOf(shields, "damageMeleeModifier") + sumOf(accessories, "damageMeleeModifier"),
    dmgRanged: armorField("damageRangedModifier") + sumOf(shields, "damageRangedModifier") + sumOf(accessories, "damageRangedModifier"),
    meleeMastery: sumSkill(player, "Melee Weapon Mastery"),
    rangedMastery: sumSkill(player, "Ranged Weapon Mastery"),
  };

  // Ganhos automáticos (habilidades, poderes heroicos, Arcano fundido) já somados em cada arma.
  const auto = passives(player);
  const armed = list.map((w) => {
    const m = damageMods(player, { range: w.melee ? "melee" : "ranged", category: w.category, name: w.name, type: w.type }, auto);
    if (!m.parts.length) return w;
    return { ...w, damage: w.damage + m.bonus, prec: w.prec + m.prec, type: m.type || "physical", noType: m.type === "", bonusParts: m.parts };
  });

  return { weapons: armed, armor, shields, accessories, mods, hasArmorModule };
}

/** Dados atuais (com condições) de cada atributo, pela chave da arma. */
export function currentDice(player) {
  const a = derivePlayer(player).attrs;
  return { dexterity: a.DES.current, insight: a.AST.current, might: a.VIG.current, will: a.VON.current };
}

/** Rola um ataque com a arma. */
export function rollAttack(player, weapon, mods) {
  const dice = currentDice(player);
  const d1 = dice[weapon.att1] || 8;
  const d2 = dice[weapon.att2] || 8;
  const r1 = Math.floor(Math.random() * d1) + 1;
  const r2 = Math.floor(Math.random() * d2) + 1;
  const precBonus = weapon.melee ? mods.precMelee : mods.precRanged;
  const dmgBonus = weapon.melee ? mods.dmgMelee : mods.dmgRanged;
  const high = Math.max(r1, r2);
  return {
    dice: [
      { attr: attrShort(weapon.att1), size: d1, value: r1 },
      { attr: attrShort(weapon.att2), size: d2, value: r2 },
    ],
    precision: r1 + r2 + weapon.prec + precBonus,
    precParts: { weapon: weapon.prec, bonus: precBonus },
    damage: high + weapon.damage + dmgBonus,
    damageParts: { high, weapon: weapon.damage, bonus: dmgBonus },
    type: weapon.noType ? "" : weapon.type,
    critFail: r1 === 1 && r2 === 1,
    critSuccess: r1 === r2 && r1 >= 6,
  };
}
