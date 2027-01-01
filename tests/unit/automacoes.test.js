import { afterEach, describe, expect, it } from "vitest";
import { spellList } from "@/libs/classes";
import data from "@/translation/data.json";
import { spellConds } from "@/libs/spellConds";
import { damageMods, effectiveAffinities, effectiveImmunities, ipCost, passives } from "@/libs/passives";
import { attackChoices, healingPower, spellblades, tameLimit, withChoices } from "@/libs/attackOptions";
import { lastStand, triggerAsks, withstandHeal } from "@/libs/triggers";
import { derivePlayer } from "@/libs/playerDerived";
import { withGiverBonus } from "@/libs/healing";
import { spellSlots } from "@/libs/spellSlots";
import { setTableEffects } from "@/libs/tableEffects";

const pt = new Map(data.map((d) => [d.key, d["pt-BR"]]));
const t = (k) => pt.get(k) || k;
const hero = ({ skills = {}, heroics = [], ...rest } = {}) => ({
  id: "p", lvl: 20, attributes: { dexterity: 8, insight: 10, might: 8, willpower: 8 }, statuses: {}, info: { bonds: [] },
  stats: { hp: { current: 40, max: 60 }, mp: { current: 30, max: 60 }, ip: { current: 6, max: 6 } },
  classes: [
    { name: "A", lvl: 5, benefits: {}, spells: [], skills: Object.entries(skills).map(([skillName, currentLvl]) => ({ skillName, currentLvl, ...(skillName === "Dodge" && { specialSkill: "Dodge" }) })) },
    ...heroics.map((name, i) => ({ name: `H${i}`, lvl: 10, benefits: {}, spells: [], skills: [], heroic: { name } })),
  ],
  ...rest,
});
const sword = { name: "Espada", category: "Sword", melee: true, att1: "dexterity", att2: "might", prec: 1, damage: 6, type: "physical", quality: "", isEquipped: true };
const bow = { ...sword, name: "Arco", category: "Bow", melee: false };
afterEach(() => setTableEffects([]));

describe("conta direta na ficha", () => {
  it("Bolsos Fundos tira 1 PI, sem passar de 1", () => {
    const p = hero({ heroics: ["Bolsos Fundos"] });
    expect([3, 2, 1].map((n) => ipCost(p, n))).toEqual([2, 1, 1]);
    expect(ipCost(hero(), 3)).toBe(3);
  });
  it("Imunidade à Condição vale a escolhida", () => {
    const p = hero({ heroics: ["Imunidade à Condição"], passiveChoice: { "h:Imunidade à Condição": "slow" } });
    expect(effectiveImmunities(p).slow).toBe(true);
    expect(effectiveImmunities(hero({ heroics: ["Imunidade à Condição"] }))).toEqual({});
  });
  it("Adepto das Lâminas pede adaga corpo a corpo", () => {
    const base = derivePlayer(hero({ heroics: ["Adepto das Lâminas"] }));
    const armed = derivePlayer(hero({ heroics: ["Adepto das Lâminas"], weapons: [{ ...sword, category: "Dagger" }] }));
    expect([armed.def.value - base.def.value, armed.mdef.value - base.mdef.value]).toEqual([1, 1]);
  });
  it("Câmera Lenta soma na Iniciativa, no dano e na redução, e junta com a Maestria", () => {
    const p = hero({ heroics: ["Câmera Lenta"], skills: { Dodge: 2, "Stolen Time": 3, "Defensive Mastery": 1 }, shields: [] });
    expect(derivePlayer(p).init.value).toBe(5);
    expect(passives(p).reduce).toMatchObject({ value: 2 });
    expect(damageMods(p, { range: "melee", type: "physical" }).bonus).toBe(3);
    const shielded = passives({ ...p, shields: [{ isEquipped: true }] });
    expect(shielded.reduce.value).toBe(1); // só a Maestria
  });
  it("Pulso das Larvas não muda com outras fontes", () => {
    const p = hero({ heroics: ["Pulso das Larvas"], counters: { grave: 1 }, affinities: { light: "ab" } });
    expect(effectiveAffinities(p)).toMatchObject({ dark: "im", poison: "im", physical: "rs", light: "vu" });
    expect(effectiveAffinities({ ...p, counters: { grave: 0 } })).toEqual({ light: "ab" });
  });
  it("Fórmula Secreta vale para poção e magisfera, não para feitiço", () => {
    const p = hero({ skills: { "Secret Formula": 2 } });
    expect(withGiverBonus({ hp: 50 }, p, "potion")).toEqual({ hp: 60 });
    expect(withGiverBonus({ hp: 50 }, p, "spell")).toEqual({ hp: 50 });
    expect(damageMods(p, { range: "spell", magisphere: true }).bonus).toBe(2);
    expect(damageMods(p, { range: "spell" }).bonus).toBe(0);
  });
  it("Domínio Quimérico abre duas vagas", () => {
    const p = hero({ skills: { "Spell Mimic": 1 }, heroics: ["Domínio Quimérico"] });
    p.classes[0].benefits.spellClasses = ["default"];
    expect(spellSlots(p)[0].left).toBe(5);
  });
});

describe("feitiços que mudam a ficha", () => {
  const two = { weapons: [sword, { ...bow }] };
  it("arma encantada troca o tipo só daquela arma", () => {
    const p = hero({ ...two, selfEffects: [{ id: "1", title: "Arma Elemental (Fogo)", text: "x" }] });
    expect(damageMods(p, { range: "melee", name: "Espada", type: "physical" }).type).toBe("fire");
    expect(damageMods(p, { range: "ranged", name: "Arco", type: "physical" }).type).toBe("physical");
    expect(damageMods(p, { range: "spell", type: "ice" }).type).toBe("ice");
    expect(damageMods({ ...p, passiveChoice: { "rs:Arma Elemental": "Arco" } }, { range: "ranged", name: "Arco", type: "physical" }).type).toBe("fire");
  });
  it("também quando o aliado lança em mim", () => {
    setTableEffects([{ effects: [{ id: "e", targetId: "p", title: "Arma Espiritual", text: "x" }, { id: "f", targetId: "p", title: "Reforçar (Lento)", text: "x" }] }]);
    expect(damageMods(hero(two), { range: "melee", name: "Espada", type: "physical" }).type).toBe("light");
    expect(effectiveImmunities(hero(two)).slow).toBe(true);
  });
  it("Piedade e Imbatível seguram em 1 PV, uma vez", () => {
    const mercy = hero({ selfEffects: [{ id: "m", title: "Piedade", text: "" }] });
    const a = lastStand(mercy).apply(mercy);
    expect([a.stats.hp.current, a.selfEffects.length, lastStand(a)]).toEqual([1, 0, null]);
    const tank = hero({ heroics: ["Imbatível"] });
    const b = lastStand(tank).apply(tank);
    expect([b.stats.hp.current, lastStand(b)]).toEqual([1, null]);
  });
});

describe("opções ao atacar e lançar", () => {
  it("troca o pior dado, e só quando melhora", () => {
    const p = hero({ skills: { "Knowledge Is Power": 1, Psychokinesis: 1 } });
    expect(attackChoices(p, sword).map((x) => x.v)).toEqual(["insight"]);
    const w = withChoices(p, sword, ["insight"]).weapon;
    expect([w.att1, w.att2].filter((x) => x === "insight")).toHaveLength(1);
  });
  it("Barragem, Golpe das Sombras e Tiro de Aviso", () => {
    const p = hero({ skills: { Barrage: 1, "Shadow Strike": 2, "Warning Shot": 3, "Bone Crusher": 1 }, heroics: ["Mira Perfeita"] });
    expect(attackChoices(p, bow).map((x) => x.v)).toEqual(["multi", "shadow", "tame:shaken", "tame:slow", "tame:mp"]);
    expect(attackChoices(p, { ...bow, quality: "Tem multi (3)." }).some((x) => x.v === "multi")).toBe(false);
    const plan = withChoices(p, bow, ["multi", "shadow", "tame:slow", "tame:mp"]);
    expect(plan).toMatchObject({ mp: 10, shadow: 2, mute: true, conds: ["slow"], mploss: 30 });
    expect(plan.weapon.type).toBe("dark");
    expect([tameLimit(p, bow), tameLimit(p, sword)]).toEqual([2, 1]);
  });
  it("Lâmina Mágica respeita o custo e a categoria", () => {
    const p = hero({ skills: { Spellblade: 1 }, weapons: [sword, { ...sword, name: "Cajado", category: "Arcane" }] });
    expect(spellblades(p, 10).map((w) => w.name)).toEqual(["Espada"]);
    expect(spellblades(p, 20)).toEqual([]);
  });
  it("Poder Curativo usa a quantidade de Laços", () => expect(healingPower(hero({ skills: { "Healing Power": 2 }, info: { bonds: [{}, {}, {}] } }))).toBe(6));
});

describe("avisos na hora certa", () => {
  const bonds = [{ name: "Lia", admiration: true, hatred: true }];
  it("cada evento pergunta o seu", () => {
    const p = hero({ skills: { "Absorb MP": 2, Agony: 1, Consume: 3, "Heart of Darkness": 1, "Indomitable Spirit": 1 }, info: { bonds }, weapons: [{ ...sword, category: "Arcane" }], statuses: { slow: true } });
    const ids = (e) => triggerAsks(p, e).map((a) => a.id);
    expect([ids({ t: "hurt" }), ids({ t: "crisis" }), ids({ t: "fabula" }), ids({ t: "dealt", spell: true }), ids({ t: "dealt" })]).toEqual([["absorb"], ["heart"], ["spirit"], ["consume", "agony"], ["agony"]]);
    expect(triggerAsks(p, { t: "hurt" })[0].options[0].run(p).stats.mp.current).toBe(34);
    const heart = triggerAsks(p, { t: "crisis" })[0].options[0].run(p, "Rei");
    expect(heart.info.bonds[1]).toMatchObject({ name: "Rei", hatred: true });
    expect(triggerAsks(heart, { t: "crisis" })).toEqual([]);
    expect(triggerAsks(p, { t: "fabula" })[0].options.map((o) => o.label)).toEqual(["5 PV", "5 PM", "Sair de Lento"]);
  });
  it("não pergunta com PV e PM cheios", () => {
    const p = hero({ skills: { "Absorb MP": 2 }, stats: { hp: { current: 5, max: 60 }, mp: { current: 60, max: 60 } } });
    expect(triggerAsks(p, { t: "hurt" })).toEqual([]);
  });
  it("Resistir usa o Laço mais forte", () => expect(withstandHeal(hero({ skills: { Withstand: 3 }, info: { bonds } }))).toBe(6));
});

it("condições lidas dos feitiços do livro", () => {
  const got = {};
  spellList.filter((s) => s.isOffensive).forEach((s) => {
    const c = spellConds(t(s.description));
    if (c.fixed.length || c.choose.length) got[t(s.name)] = c;
  });
  expect(got).toEqual({
    Enfurecer: { fixed: ["enraged"], choose: [] },
    Alucinação: { fixed: [], choose: ["dazed", "shaken"] },
    Torpor: { fixed: [], choose: ["slow", "weak"] },
  });
});
