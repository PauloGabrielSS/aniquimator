import { describe, expect, test } from "vitest";
import { effectiveAffinities, passives } from "../../src/libs/passives";
import { derivePlayer, withMaxStats } from "../../src/libs/playerDerived";
import { getEquipment } from "../../src/libs/playerEquipment";
import { spellDamageOf } from "../../src/libs/spellCost";
import { selfStatusList } from "../../src/libs/selfEffects";

const skill = (skillName, currentLvl) => ({ skillName, currentLvl });
const make = (over = {}) => ({
  lvl: 20,
  attributes: { dexterity: 8, insight: 8, might: 8, willpower: 8 },
  stats: { hp: { current: 70, max: 70 }, mp: { current: 60, max: 60 }, ip: { current: 6, max: 6 } },
  statuses: {},
  affinities: {},
  weapons: [{ name: "Espada", category: "Sword", melee: true, damage: 6, type: "physical", isEquipped: true }],
  classes: [],
  ...over,
});
const cls = (skills = [], heroic = "", spells = []) => ({ name: "X", lvl: 10, benefits: {}, skills, spells, heroic: { name: heroic } });

describe("bônus automáticos", () => {
  test("PV Extras e PM Extras entram nos máximos e podem ser desligados", () => {
    const p = make({ classes: [cls([], "PV Extras")] });
    expect(withMaxStats(p).stats.hp.max).toBe(20 + 40 + 10);
    expect(withMaxStats({ ...p, passivesOff: { "h:PV Extras": true } }).stats.hp.max).toBe(60);
    expect(withMaxStats(make({ lvl: 40, classes: [cls([], "PM Extras")] })).stats.mp.max).toBe(40 + 40 + 20);
  });

  test("Adrenalina e Sangue Sombrio só valem em crise, e viram status", () => {
    const p = make({ classes: [cls([skill("Adrenaline", 3), skill("Dark Blood", 1)])] });
    expect(getEquipment(p).weapons[0].damage).toBe(6);
    expect(selfStatusList(p)).toHaveLength(0);
    const low = { ...p, stats: { ...p.stats, hp: { current: 30, max: 70 } } };
    expect(getEquipment(low).weapons[0].damage).toBe(12);
    expect(effectiveAffinities(low)).toEqual({ dark: "rs", poison: "rs" });
    expect(selfStatusList(low).map((e) => e.title)).toEqual(["Adrenalina", "Sangue Sombrio"]);
  });

  test("Arcano fundido muda tipo, dano, resistência e imunidade", () => {
    const merged = (name) =>
      make({ arcanum: { key: "X|0", name }, statuses: { enraged: true }, classes: [cls([], "", [{ spellType: "arcanist", name }])] });
    const nimue = getEquipment(merged("Nimue")).weapons[0];
    expect([nimue.damage, nimue.noType]).toEqual([11, true]);
    expect(spellDamageOf({ damage: 10, damageType: "fire" }, "", 5, merged("Boudicca, a Lança Rebelde"))).toMatchObject({ damage: 20, type: "light" });
    const touro = merged("Arcano do Touro");
    expect(derivePlayer(touro).attrs.DES.current).toBe(8);
    expect(effectiveAffinities(merged("Arcano do Portão"))).toEqual({ dark: "rs" });
    expect(effectiveAffinities({ ...merged("Arcano do Portão"), affinities: { dark: "vu" } })).toEqual({});
  });

  test("poder de dano vale só para o alcance dele", () => {
    const p = make({ classes: [cls([], "Ataque Poderoso")] });
    expect(getEquipment(p).weapons[0].damage).toBe(11);
    expect(spellDamageOf({ damage: 10, damageType: "fire" }, "", 5, p).damage).toBe(15);
  });

  test("forma mágica, magissemente e veículo aparecem no status", () => {
    const p = make({
      magicForms: [{ id: "f", name: "Aurora" }],
      magicFormActive: { id: "f" },
      classes: [cls([], "", [{ spellType: "magiseed", currentMagiseed: { name: "s", customName: "Rosa" } }, { spellType: "pilot-vehicle", vehicles: [{ customName: "Fusca", enabled: true }] }])],
    });
    expect(selfStatusList(p).map((e) => e.title)).toEqual(["Aurora", "Rosa", "Fusca"]);
    expect(passives(p).list).toHaveLength(0);
  });
});
