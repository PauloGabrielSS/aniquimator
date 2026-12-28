/** Número que o acessório equipado soma às contas. */
const worn = (npc, key) => Number(npc.accessory?.[key]) || 0;

export function calcHP(npc) {
  let hp = 2 * npc.lvl + 5 * npc.attributes.might;

  // Skill Extra HP
  if (npc.extra?.hp) {
    hp += parseInt(npc.extra.hp);
  }

  // Rank
  if (npc.rank === "champion1") {
    hp = hp * 1;
  }

  if (npc.rank === "elite" || npc.rank === "champion2") {
    hp = hp * 2;
  }

  if (npc.rank === "champion3") {
    hp = hp * 3;
  }

  if (npc.rank === "champion4") {
    hp = hp * 4;
  }

  if (npc.rank === "champion5") {
    hp = hp * 5;
  }

  if (npc.rank === "champion6") {
    hp = hp * 6;
  }

  if (npc.rank === "companion") {
    const sl = npc.companionlvl || 1;
    const lvl = npc.companionpclvl || 5;
    const extraHP = npc.extra && npc.extra.hp ? parseInt(npc.extra.hp) : 0;
    hp = sl * npc.attributes.might + Math.floor(lvl / 2) + extraHP;
  }

  if (npc.rank === "groupvehicle") {
    hp = hp * 1;
  }

  return hp;
}

export function calcMP(npc) {
  let mp = npc.lvl + 5 * npc.attributes.will;
  // Skill Extra MP
  if (npc.extra?.mp) {
    mp += parseInt(npc.extra.mp);
  }
  // Rank
  if (
    npc.rank === "champion1" ||
    npc.rank === "champion2" ||
    npc.rank === "champion3" ||
    npc.rank === "champion4" ||
    npc.rank === "champion5" ||
    npc.rank === "champion6"
  ) {
    mp = mp * 2;
  }

  return mp;
}

export function calcInit(npc) {
  let init = (npc.attributes.dexterity + npc.attributes.insight) / 2;

  // Skill Extra Init
  let flatinit = Number(npc.extra?.extrainit);
  if (!isNaN(flatinit)) {
    init += flatinit;
  }

  if (npc.extra?.init) {
    init += 4;
  }

  // Rank
  if (npc.rank === "champion1") {
    init = init + 1;
  }
  if (npc.rank === "elite" || npc.rank === "champion2") {
    init = init + 2;
  }
  if (npc.rank === "champion3") {
    init = init + 3;
  }
  if (npc.rank === "champion4") {
    init = init + 4;
  }
  if (npc.rank === "champion5") {
    init = init + 5;
  }
  if (npc.rank === "champion6") {
    init = init + 6;
  }
  if (npc.rank === "groupvehicle") {
    init = 0;
  }


  // Armor
  if (npc.armor?.init) {
    init += npc.armor?.init;
  }
  init += worn(npc, "initModifier");

  return init;
}

export function calcDef(npc) {
  let def = 0;

  // Check if DEF is overridden
  if (npc.extra?.defOverride) {
    // When overridden, only use the override value
    return npc.extra?.def || 0;
  }

  // Normal calculation when not overridden
  // Armor
  if (npc.armor?.def) {
    def += npc.armor?.def;
  }

  if (npc.armor?.defbonus) {
    def += npc.armor?.defbonus;
  }

  // Shield
  if (npc.shield?.def) {
    def += npc.shield?.def;
  }

  if (npc.shield?.defbonus) {
    def += npc.shield?.defbonus;
  }

  def += worn(npc, "defModifier");

  // Skill Extra def (bonus)
  if (npc.extra?.def) {
    def += npc.extra?.def;
  }

  return def;
}

export function calcMDef(npc) {
  let mdef = 0;

  // Check if M.DEF is overridden
  if (npc.extra?.mDefOverride) {
    // When overridden, only use the override value
    return npc.extra?.mDef || 0;
  }

  // Normal calculation when not overridden
  // Armor
  if (npc.armor?.mdefbonus) {
    mdef += npc.armor?.mdefbonus;
  }

  // Shield
  if (npc.shield?.mdefbonus) {
    mdef += npc.shield?.mdefbonus;
  }

  mdef += worn(npc, "mDefModifier");

  // Skill Extra M def (bonus)
  if (npc.extra?.mDef) {
    mdef += npc.extra?.mDef;
  }

  return mdef;
}

export function calcDamage(attack, npc) {
  let number = 5;

  // Level
  number = number + Math.floor(npc.lvl / 20) * 5;

  // Extra Damage
  if (attack.extraDamage) {
    number = number + 5;
  }

  // Equip
  if (attack.weapon) {
    number = number - 5 + attack.weapon.damage;
  }

  // Flat Damage Input
  if (attack.flatdmg) {
    number += Number(attack.flatdmg);
  }

  number += worn(npc, (attack.weapon?.range || attack.range) === "distance" ? "damageRangedModifier" : "damageMeleeModifier");

  // Group Vehicle Rules
  if (npc.rank === "groupvehicle") {
    number = number + 5;
  }

  return number;
}

/** +5 de dano nos níveis 20, 40 e 60 (Livro Básico, p. 303). */
export const levelDamage = (npc) => Math.floor((Number(npc?.lvl) || 5) / 20) * 5;
/**
 * O que soma ao dano escrito na magia: o do nível (`levelDmg`) e o do poder Dano melhorado
 * (`extraDamage`). Magias antigas não têm `levelDmg`: o número delas pode já incluir o nível.
 */
export const spellBonus = (spell, npc) => (spell?.levelDmg ? levelDamage(npc) : 0) + (spell?.extraDamage ? 5 : 0);

export function calcPrecision(attack, npc) {
  // console.debug(attack, npc);
  let number = 0;

  // Level
  number = number + Math.floor(npc.lvl / 10);

  // Extra Precision
  if (npc.extra?.precision) {
    number = number + 3;
  }

  // Equip
  if (attack.weapon) {
    number = number + attack.weapon.prec;
  }

  // Companion
  if (npc.rank === "companion") {
    const sl = npc.companionlvl || 1;
    number = number + sl;
  }
  number += worn(npc, "precModifier");
  //Flat Hit Input
  if (attack.flathit) {
    number += Number(attack.flathit);
  }

  return number;
}

export function calcMagic(npc) {
  let number = 0;

  // Level
  number = number + Math.floor(npc.lvl / 10);

  // Extra Precision
  if (npc.extra?.magic) {
    number = number + 3;
  }

  // Companion
  if (npc.rank === "companion") {
    const sl = npc.companionlvl || 1;
    number = number + sl;
  }

  number += worn(npc, "magicModifier");

  return number;
}

export function calcAvailableSkills(npc) {
  return (
    calcAvailableSkillsFromSpecies(npc) +
    calcAvailableSkillsFromLevel(npc) +
    calcAvailableSkillsFromVulnerabilities(npc) +
    calcAvailableSkillsFromRank(npc)
  );
}

export function calcAvailableSkillsFromSpecies(npc) {
  let number = 4;

  if (
    npc.species === "Construct" ||
    npc.species === "Elemental" ||
    npc.species === "Undead"
  ) {
    number = 2;
  }

  if (
    npc.species === "Demon" ||
    npc.species === "Plant" ||
    npc.species === "Humanoid"
  ) {
    number = 3;
  }

  if (npc.species === "Variant Humanoid") {
    number = 4;
  }

  return number;
}

export function calcAvailableSkillsFromLevel(npc) {
  return Math.floor(npc.lvl / 10);
}

/** Afinidades que vêm com a espécie. A planta escolhe a fraqueza entre quatro tipos (`PLANT_WEAK`). */
export const FREE_AFFINITIES = {
  Construct: { poison: "im", earth: "rs" },
  Elemental: { poison: "im" },
  Undead: { dark: "im", poison: "im", light: "vu" },
};
export const PLANT_WEAK = ["wind", "bolt", "fire", "ice"];

/**
 * Pontos de cada afinidade (Livro Básico, p. 303 a 307), por tipo de dano: `{ gain, cost, free }`.
 * Resistência vale meio ponto (o poder dá duas), imunidade 1, e absorver custa 1 em cima
 * de uma resistência ou imunidade. O que a espécie dá é grátis, e a fraqueza dela não rende.
 * `lost`: meio ponto por tirar a fraqueza que a espécie obriga a ter.
 */
export function affinityPoints(npc) {
  const aff = npc?.affinities || {};
  const own = FREE_AFFINITIES[npc?.species] || {};
  const types = {};
  const has = (v) => Object.keys(aff).filter((k) => aff[k] === v);
  let choices = npc?.species === "Demon" ? 2 : 0; // resistências à escolha
  let extraImmunity = npc?.species === "Elemental" ? 1 : 0;
  const take = () => choices > 0 && choices--;
  has("rs").forEach((k) => {
    const free = own[k] === "rs" || own[k] === "im" || !!take();
    types[k] = { cost: free ? 0 : 0.5, free };
  });
  has("im").forEach((k) => {
    const free = own[k] === "im" || (extraImmunity > 0 && !!extraImmunity--);
    types[k] = { cost: free ? 0 : 1, free };
  });
  has("ab").forEach((k) => {
    const free = own[k] === "rs" || own[k] === "im" || !!take() || (extraImmunity > 0 && !!extraImmunity--);
    types[k] = { cost: free ? 1 : 1.5, free: false };
  });
  const weak = npc?.species === "Plant" ? PLANT_WEAK.find((k) => aff[k] === "vu") : own.light === "vu" ? (aff.light === "vu" ? "light" : undefined) : null;
  has("vu").forEach((k) => (types[k] = k === weak ? { gain: 0, free: true } : { gain: k === "physical" ? 2 : 1 }));
  return { types, lost: weak === undefined ? 0.5 : 0 };
}
const affinitySum = (npc, kind, field) => {
  const { types } = affinityPoints(npc);
  return Object.entries(types).reduce((n, [k, v]) => n + (npc.affinities[k] === kind ? v[field] || 0 : 0), 0);
};

export const calcAvailableSkillsFromVulnerabilities = (npc) => affinitySum(npc, "vu", "gain");

export function calcAvailableSkillsFromRank(npc) {
  if (npc.rank === "elite") {
    return 1;
  }

  if (npc.rank === "champion1") {
    return 1;
  }

  if (npc.rank === "champion2") {
    return 2;
  }

  if (npc.rank === "champion3") {
    return 3;
  }

  if (npc.rank === "champion4") {
    return 4;
  }

  if (npc.rank === "champion5") {
    return 5;
  }

  if (npc.rank === "champion6") {
    return 6;
  }

  if (npc.rank === "groupvehicle") {
    return 3;
  }

  return 0;
}

export function calcUsedSkills(npc) {
  return (
    calcUsedSkillsFromSpecialAttacks(npc) +
    calcUsedSkillsFromExtraDefs(npc) +
    calcUsedSkillsFromExtraHP(npc) +
    calcUsedSkillsFromExtraMP(npc) +
    calcUsedSkillsFromExtraInit(npc) +
    calcUsedSkillsFromExtraPrecision(npc) +
    calcUsedSkillsFromExtraMagic(npc) +
    calcUsedSkillsFromResistances(npc) +
    calcUsedSkillsFromImmunities(npc) +
    calcUsedSkillsFromAbsorbs(npc) +
    calcUsedSkillsFromLostWeakness(npc) +
    calcUsedSkillsFromOpposed(npc) +
    calcUsedSkillsFromSpecial(npc) +
    calcUsedSkillsFromSpells(npc) +
    calcUsedSkillsFromEquip(npc) +
    calcUsedSkillsFromOtherActions(npc) +
    calcUsedSkillsFromStatusImmunity(npc)
  );
}

/** Condições a que a espécie já é imune, sem gastar pontos. */
export const FREE_STATUS = { Construct: ["poisoned"], Elemental: ["poisoned"], Undead: ["poisoned"], Plant: ["dazed", "shaken", "enraged"] };
const STATUS_KEYS = ["slow", "dazed", "weak", "shaken", "enraged", "poisoned"];
/** Imunidades a condições que contam para o custo (fora as da espécie). */
export const paidStatusImmunities = (npc) => STATUS_KEYS.filter((k) => npc.immunities?.[k] && !(FREE_STATUS[npc.species] || []).includes(k));

/** Cada ponto dá imunidade a duas condições: a conta vem das condições marcadas. */
export function calcUsedSkillsFromStatusImmunity(npc) {
  return Math.ceil(paidStatusImmunities(npc).length / 2);
}

export function calcUsedSkillsFromOtherActions(npc) {
  let sum = 0;

  npc.actions?.forEach((actionItem) => {
    sum += parseFloat(actionItem.spCost ?? 1) || 0;
  });

  return sum;
}

// Fichas antigas guardam o efeito como um texto solto.
const effects = (a) => (Array.isArray(a.special) ? a.special.length : a.special ? 1 : 0);
export function calcUsedSkillsFromSpecialAttacks(npc) {
  let sum = 0;
  npc.attacks?.forEach((attack) => {
    sum += effects(attack);
    if (attack.extraDamage) {
      sum++;
    }
  });

  npc.weaponattacks?.forEach((attack) => {
    sum += effects(attack);
    if (attack.extraDamage) {
      sum++;
    }
  });

  return sum;
}

export function calcUsedSkillsFromExtraDefs(npc) {
  let defCost = 0;
  let mDefCost = 0;

  // Only count def bonus if not overridden
  if (npc.extra?.def && !npc.extra?.defOverride) {
    defCost = npc.extra.def;
  }

  // Only count mDef bonus if not overridden
  if (npc.extra?.mDef && !npc.extra?.mDefOverride) {
    mDefCost = npc.extra.mDef;
  }

  if (defCost === 0 && mDefCost === 0) {
    return 0;
  }

  return (defCost + mDefCost) / 3;
}

export function calcUsedSkillsFromExtraHP(npc) {
  if (!npc.extra?.hp) {
    return 0;
  }
  return npc.extra.hp / 10;
}

export function calcUsedSkillsFromExtraMP(npc) {
  if (!npc.extra?.mp) {
    return 0;
  }
  return npc.extra.mp / 10 / 2;
}

export function calcUsedSkillsFromExtraInit(npc) {
  if (!npc.extra?.init) {
    return 0;
  }
  return 1;
}

export function calcUsedSkillsFromExtraPrecision(npc) {
  if (!npc.extra?.precision) {
    return 0;
  }
  return 1;
}

/** +3 em testes opostos numa situação (`extra.opposed`, com o texto em `extra.opposedWhen`). */
export const calcUsedSkillsFromOpposed = (npc) => (npc.extra?.opposed ? 1 : 0);

export function calcUsedSkillsFromExtraMagic(npc) {
  if (!npc.extra?.magic) {
    return 0;
  }
  return 1;
}

export const calcUsedSkillsFromResistances = (npc) => affinitySum(npc, "rs", "cost");
export const calcUsedSkillsFromImmunities = (npc) => affinitySum(npc, "im", "cost");
export const calcUsedSkillsFromAbsorbs = (npc) => affinitySum(npc, "ab", "cost");
export const calcUsedSkillsFromLostWeakness = (npc) => affinityPoints(npc).lost;

export function calcUsedSkillsFromSpecial(npc) {
  let sum = 0;

  npc.special?.forEach((specialItem) => {
    sum += parseFloat(specialItem.spCost ?? 1) || 0;
  });

  return sum;
}

export function calcUsedSkillsFromSpells(npc) {
  // Cada magia vale meio ponto; +5 de dano (Dano melhorado) custa 1.
  return (npc.spells || []).reduce((n, x) => n + 0.5 + (x.extraDamage ? 1 : 0), 0);
}

export function calcUsedSkillsFromEquip(npc) {
  let equip = false;

  if (npc.weaponattacks?.length > 0) {
    equip = true;
  }

  if (npc.armor && npc.armor.cost !== 0) {
    equip = true;
  }

  if (npc.shield && npc.shield.cost !== 0) {
    equip = true;
  }

  if (npc.accessory) {
    equip = true;
  }

  if (npc.species === "Humanoid" || npc.species === "Variant Humanoid") {
    equip = false;
  }

  return equip ? 1 : 0;
}
