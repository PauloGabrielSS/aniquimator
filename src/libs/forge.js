// Arcano da Forja: o item básico criado ao dispensar (Livro Básico, pág. 181).
import weapons from "./weapons";
import armor from "./armor";
import shields from "./shields";
import { isReworkBase } from "./playtest";

export const FORGE_ARCANUM = "Arcano da Forja";

const basic = (b) => b.cost > 0 && !b.note && !isReworkBase(b);
export const FORGE_KINDS = {
  weapon: { label: "Arma", list: "weapons", bases: weapons.filter(basic) },
  armor: { label: "Armadura", list: "armor", bases: armor.filter(basic) },
  shield: { label: "Escudo", list: "shields", bases: shields.filter(basic) },
};

/** O item pronto para a ficha. Arma forjada causa dano de fogo no lugar de físico. */
export function forgedItem(kind, base, name) {
  const common = { name: `${name} (Forja)`, quality: "", qualityCost: 0, selectedQuality: "", cost: 0, base, martial: !!base.martial, rework: false, forged: true, isEquipped: false, precModifier: 0, defModifier: 0, mDefModifier: 0 };
  if (kind === "weapon")
    return {
      ...common,
      category: base.category, melee: !!base.melee, ranged: !!base.ranged, type: base.type === "physical" ? "fire" : base.type,
      hands: base.hands, att1: base.att1, att2: base.att2, damage: base.damage, prec: base.prec,
      totalBonus: 0, damageBonus: false, damageReworkBonus: false, precBonus: false, damageModifier: 0,
    };
  return {
    ...common,
    category: kind === "armor" ? "Armor" : "Shield",
    def: base.def, mdef: base.mdef, init: base.init, initModifier: 0, magicModifier: 0, damageMeleeModifier: 0, damageRangedModifier: 0,
  };
}

/** Tira da ficha o que a Forja tinha criado antes (o anterior desaparece). */
export function withoutForged(player) {
  const next = { ...player };
  Object.values(FORGE_KINDS).forEach(({ list }) => {
    if ((next[list] || []).some((x) => x?.forged)) next[list] = next[list].filter((x) => !x?.forged);
  });
  return next;
}
