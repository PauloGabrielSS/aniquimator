// Formas mágicas do Cavaleiro Mágico (Codex Extra, p. 49-51). Resumos próprios.
//
// player.magicForms = [{ id, name, motivation, aura, focuses: [k, k], type,
//   weapon, armor, weaponQuality, armorQuality }]   weapon/armor = nome da base ou ""
// player.magicFormActive = { id }
// Ao transformar, o equipamento da forma entra no inventário com `fromForm` e
// o que estava em uso fica com `formStowed`, para voltar sozinho no fim.
import weapons from "./weapons";
import armorList from "./armor";
import { damageType } from "./damageTypes";

export const FOCUSES = [
  { key: "burning", name: "Ardente", type: "fire", cats: ["Firearm", "Bow"], martial: false, weaponText: "arma de fogo ou arco", look: "tons de vermelho" },
  { key: "bright", name: "Brilhante", type: "light", cats: ["Sword"], martial: true, weaponText: "espada", look: "tons de amarelo" },
  { key: "celestial", name: "Celeste", type: "wind", cats: ["Arcane"], martial: false, weaponText: "arma arcana", look: "asas e auréola; tons de verde" },
  { key: "freezing", name: "Congelante", type: "ice", cats: ["Brawling", "Thrown"], martial: false, weaponText: "arma de luta ou arremesso", look: "tons de azul" },
  { key: "electric", name: "Eletrizante", type: "bolt", cats: ["spear_category"], martial: true, weaponText: "lança", look: "tons de laranja" },
  { key: "rocky", name: "Rochoso", type: "earth", cats: ["Heavy", "Flail"], martial: true, weaponText: "arma pesada ou malho", look: "tons de marrom" },
  { key: "dark", name: "Sombrio", type: "dark", cats: ["Dagger"], martial: true, weaponText: "adaga", look: "máscara e capuz; tons de roxo" },
];
export const focus = (k) => FOCUSES.find((f) => f.key === k);
export const AURAS = [
  { key: "weakness", name: "Fraqueza", cond: "fraco" },
  { key: "courage", name: "Coragem", cond: "abalado" },
  { key: "folly", name: "Tolice", cond: "atordoado" },
  { key: "zeal", name: "Zelo", cond: "lento" },
];
export const MOTIVATIONS = [
  { key: "affection", name: "Afeto", who: "Cada aliado na cena com quem você tem um Laço" },
  { key: "rage", name: "Raiva", who: "Cada inimigo na cena com quem você tem um Laço" },
];

export function auraText(form) {
  const a = AURAS.find((x) => x.key === form?.aura);
  const m = MOTIVATIONS.find((x) => x.key === form?.motivation);
  if (!a || !m) return "";
  return `${m.who} fica ${m.key === "affection" ? `imune à condição ${a.cond}` : a.cond}.`;
}
const isBook = (b) => !/rework/i.test(b.name);
export const formWeapons = (f) => weapons.filter((w) => isBook(w) && w.name !== "Unarmed Strike" && (f?.focuses || []).some((k) => focus(k)?.cats.includes(w.category)));
/** Os focos marciais liberam qualquer armadura básica; os outros, só as não marciais. */
export const formArmors = (f) => armorList.filter((a) => isBook(a) && (!a.martial || (f?.focuses || []).some((k) => focus(k)?.martial)));

const hasSkill = (p, name) => (p?.classes || []).some((c) => (c.skills || []).some((s) => s.skillName === name && Number(s.currentLvl) > 0));
export const knightLevel = (p, name) => (p?.classes || []).flatMap((c) => c.skills || []).filter((s) => s.skillName === name).reduce((n, s) => n + (Number(s.currentLvl) || 0), 0);
/** 25 PM; Impulso do Coração tira 1 por Laço de admiração, lealdade ou afeto (mínimo 20). */
export function formCost(p) {
  if (!hasSkill(p, "Heart's Impulse")) return 25;
  const n = (p.info?.bonds || []).filter((b) => b.admiration || b.loyalty || b.affection).length;
  return Math.max(20, 25 - n);
}

const strip = (x, ...keys) => {
  const o = { ...x };
  keys.forEach((k) => delete o[k]);
  return o;
};
const stow = (x) => (x.isEquipped ? { ...x, isEquipped: false, formStowed: true } : x);
const CUSTOM_KEYS = ["overrideDamageType", "customDamageType", "secondOverrideDamageType", "secondCustomDamageType"];
const retype = (w, type) => (w.isEquipped ? { ...w, type, formType: { type: w.type } } : w);
const retypeCustom = (w, type) =>
  w.isEquipped ? { ...w, overrideDamageType: true, customDamageType: type, secondOverrideDamageType: true, secondCustomDamageType: type, formType: Object.fromEntries(CUSTOM_KEYS.map((k) => [k, w[k] ?? null])) } : w;

export function leaveForm(p) {
  const back = (list) => {
    const l = (list || []).filter((x) => !x.fromForm).map((x) => (x.formType ? strip({ ...x, ...x.formType }, "formType") : x));
    const any = l.some((x) => x.formStowed);
    return l.map((x) => (x.formStowed ? strip({ ...x, isEquipped: true }, "formStowed") : any && x.isEquipped ? { ...x, isEquipped: false } : x));
  };
  const out = { ...p, armor: back(p.armor), shields: back(p.shields), magicFormActive: null };
  // Armas comuns e personalizadas dividem as mãos: se uma voltou, a outra sai.
  const was = (l) => (l || []).some((x) => x.formStowed);
  const returned = was(p.weapons) || was(p.customWeapons);
  out.weapons = back(p.weapons);
  out.customWeapons = back(p.customWeapons);
  if (returned) {
    if (!was(p.weapons)) out.weapons = out.weapons.map((x) => (x.isEquipped ? { ...x, isEquipped: false } : x));
    if (!was(p.customWeapons)) out.customWeapons = out.customWeapons.map((x) => (x.isEquipped ? { ...x, isEquipped: false } : x));
  }
  return out;
}

export function enterForm(p0, form, { cost = 0, t = (x) => x } = {}) {
  let p = p0.magicFormActive ? leaveForm(p0) : p0;
  const w = formWeapons(form).find((x) => x.name === form.weapon);
  const a = formArmors(form).find((x) => x.name === form.armor);
  const type = damageType(form.type) ? form.type : focus(form.focuses?.[0])?.type || "physical";
  p = { ...p, magicFormActive: { id: form.id } };
  if (cost) p.stats = { ...p.stats, mp: { ...p.stats.mp, current: Math.max(0, p.stats.mp.current - cost) } };
  if (w) {
    let free = 2 - w.hands;
    p.weapons = [
      ...(p.weapons || []).map(stow),
      { name: `${t(w.name)} (${form.name})`, quality: form.weaponQuality || "", qualityCost: 0, selectedQuality: "", cost: 0, base: w, category: w.category, melee: !!w.melee, ranged: !!w.ranged, type, hands: w.hands, att1: w.att1, att2: w.att2, martial: w.martial, prec: w.prec, damage: w.damage, damageBonus: false, damageReworkBonus: false, precBonus: false, rework: false, damageModifier: 0, precModifier: 0, defModifier: 0, mDefModifier: 0, isEquipped: true, fromForm: true },
    ];
    p.customWeapons = (p.customWeapons || []).map(stow);
    p.shields = (p.shields || []).map((s) => (s.isEquipped ? (free-- > 0 ? s : stow(s)) : s));
  } else {
    p.weapons = (p.weapons || []).map((x) => retype(x, type));
    p.customWeapons = (p.customWeapons || []).map((x) => retypeCustom(x, type));
  }
  if (a)
    p.armor = [
      ...(p.armor || []).map(stow),
      { name: `${t(a.name)} (${form.name})`, quality: form.armorQuality || "", qualityCost: 0, selectedQuality: "", cost: 0, base: a, category: "Armor", def: a.def, mdef: a.mdef, init: a.init, martial: a.martial, rework: false, defModifier: 0, mDefModifier: 0, initModifier: 0, magicModifier: 0, precModifier: 0, damageMeleeModifier: 0, damageRangedModifier: 0, isEquipped: true, fromForm: true },
    ];
  return p;
}
