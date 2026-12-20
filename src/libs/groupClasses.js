// Classes da mesa: criadas pelo mestre para um grupo (src/local-db/classes.js).
// Na ficha viram uma classe própria (`isHomebrew`) com `groupClass` apontando a origem.

export const CHOICE_TEXT = "PV ou PM máximos +5, à sua escolha.";
export const isChoice = (x) => /hit points or mind points|pv ou pm/i.test(String(x || ""));

export const emptyClass = () => ({
  name: "",
  about: "",
  look: { icon: "", color: "#4a6b86" },
  benefits: { hpplus: 0, mpplus: 0, ipplus: 0, isCustomBenefit: false, martials: {}, rituals: {}, spellClasses: [], custom: [] },
  skills: [],
  heroics: [],
});

const copy = (x) => JSON.parse(JSON.stringify(x));
const origin = (c) => ({ groupId: c.groupId, id: c.id, rev: c.updatedAt });

/** Entrada de classe para a ficha, no nível 1. */
export const toSheetClass = (c) => ({
  name: c.name,
  lvl: 1,
  benefits: copy(c.benefits),
  skills: c.skills.map((s) => ({ ...s, currentLvl: 0 })).sort((a, b) => a.skillName.localeCompare(b.skillName, "pt-BR")),
  heroic: { name: "", description: "" },
  spells: [],
  isHomebrew: true,
  look: c.look,
  groupClass: origin(c),
});

/** Versão nova do mestre sem perder o que é do jogador: níveis, feitiços, heroica e a escolha de PV ou PM. */
export function refreshSheetClass(mine, c) {
  const fresh = toSheetClass(c);
  const lvl = new Map((mine.skills || []).map((s) => [s.skillName, s.currentLvl || 0]));
  const choice = fresh.benefits.custom?.some(isChoice) ? mine.benefits?.hpmpChoice : null;
  const b = fresh.benefits;
  return {
    ...mine,
    name: fresh.name,
    look: fresh.look,
    groupClass: fresh.groupClass,
    skills: fresh.skills.map((s) => ({ ...s, currentLvl: Math.min(s.maxLvl, lvl.get(s.skillName) || 0) })),
    benefits: { ...b, ...(choice && { hpmpChoice: choice }), hpplus: b.hpplus + (choice === "hp" ? 5 : 0), mpplus: b.mpplus + (choice === "mp" ? 5 : 0) },
  };
}

/** Molde para o editor a partir de uma classe do livro ou de uma ficha (já no idioma do site). */
export function fromClass(c, t, own = false) {
  const tr = own ? (x) => x || "" : (x) => t(x || "");
  const b = c.benefits || {};
  const choice = (b.custom || []).some(isChoice);
  return {
    ...emptyClass(),
    name: tr(c.name),
    look: c.look || { icon: own ? "" : c.name, color: "" },
    benefits: {
      ...emptyClass().benefits,
      hpplus: (b.hpplus || 0) - (b.hpmpChoice === "hp" ? 5 : 0),
      mpplus: (b.mpplus || 0) - (b.hpmpChoice === "mp" ? 5 : 0),
      ipplus: b.ipplus || 0,
      martials: { ...b.martials },
      rituals: { ...b.rituals },
      spellClasses: [...(b.spellClasses || [])],
      custom: [...(choice ? [CHOICE_TEXT] : []), ...(b.custom || []).filter((x) => !isChoice(x)).map((x) => tr(String(x)))],
    },
    skills: (c.skills || []).map((s) => ({ skillName: tr(s.skillName), maxLvl: s.maxLvl, description: tr(s.description), specialSkill: s.specialSkill || "" })),
  };
}
