// Tecnosferas (Atlas: Techno Fantasia, p. 130-143). Resumos próprios.
//
// player.tech = {
//   on, mode: "full" | "integrated" | "mnemo" | "hoplo",
//   hoplo: [{ id, key, at }],                       at = techId do item (ou null)
//   mnemo: [{ id, name, className, skills: [{ skillName, lvl }], heroic, at }]   at = techId | "self" | null
// }
// No item (arma personalizada ou armadura): techId e techSlot (alpha…delta).
import { DAMAGE_TYPES } from "./damageTypes";

export const TECH_MODES = [
  { key: "full", name: "Completa", hint: "Mnemosferas e hoplosferas ocupam os espaços dos itens." },
  { key: "integrated", name: "Integradas", hint: "Mnemosferas ficam com você (1 + nível ÷ 15); hoplosferas, nos itens." },
  { key: "mnemo", name: "Só mnemosferas", hint: "Equipamento segue a regra normal. Ativas: 1 + nível ÷ 15." },
  { key: "hoplo", name: "Só hoplosferas", hint: "Classes seguem a regra normal. Sem o espaço δ." },
];
export const TECH_SLOTS = [
  { key: "alpha", sym: "α", spaces: 1, mnemo: 1, cost: 0 },
  { key: "beta", sym: "β", spaces: 2, mnemo: 1, cost: 600 },
  { key: "gamma", sym: "γ", spaces: 3, mnemo: 2, cost: 1500 },
  { key: "delta", sym: "δ", spaces: 4, mnemo: 2, cost: 1800, weapon: true },
];
export const techSlot = (k) => TECH_SLOTS.find((s) => s.key === k) || TECH_SLOTS[0];
export const MNEMO_CLASSES = ["Sharpshooter", "Commander", "Dancer", "Elementalist", "Entropist", "Loremaster", "Esper", "Spiritist", "Fury", "Guardian", "Rogue", "Weaponmaster", "Orator", "Chimerist", "Chanter"];
export const selfMnemoLimit = (player) => 1 + Math.floor((Number(player?.lvl) || 0) / 15);
export const mnemoLevel = (m) => (m.skills || []).reduce((n, s) => n + (Number(s.lvl) || 0), 0);
export const mnemoValue = (m) => 500 + 300 * mnemoLevel(m);

const elem = (d66, name, type) => {
  const l = DAMAGE_TYPES.find((x) => x.key === type).label.toLowerCase();
  return { d66, name, type, text: `Resistência a ${l}. Em arma: o dano dela vira ${l}.`, c2: `Imunidade a ${l}.`, c3: `Seu dano de ${l} ignora Resistências, e você pode mudar para ${l} o tipo do dano que causar.` };
};
const attr = (d66, name, label) => ({ d66, name, size: 2, text: `Seu dado de ${label} conta como um passo maior (máximo d12).` });
const foe = (d66, name, who, stat) => ({ d66, name, weapon: true, text: `+2 de dano contra ${who}.`, c2: `${stat === "def" ? "Defesa" : "Defesa Mágica"} +1.`, b2: { [stat]: 1 } });
const hit = (d66, name, cond) => ({ d66, name, weapon: true, size: 2, text: `Cada alvo atingido pela arma fica ${cond}.` });
const imm = (d66, name, cond, c2, b2) => ({ d66, name, text: `Você é imune a ${cond}.`, c2, b2 });

export const HOPLOSPHERES = [
  attr(11, "Ágil", "Destreza"),
  elem(12, "Ártica", "ice"),
  foe(13, "Abençoada", "mortos-vivos", "mdef"),
  attr(14, "Bravo", "Vontade"),
  imm(15, "Cristalino", "atordoado", "+2 em testes abertos para examinar criaturas, itens e locais."),
  elem(16, "Ciclônica", "wind"),
  elem(21, "Trevas", "dark"),
  hit(22, "Atordoante", "atordoado"),
  foe(23, "Disruptora", "construtos", "def"),
  { d66: 24, name: "Dreno", weapon: true, text: "Ao atingir uma ou mais criaturas com a arma, recupere 3 PV e 3 PM." },
  imm(25, "Energizadora", "fraco", "Quando recuperar PV, recupere +2 PV."),
  { d66: 26, name: "Expansivo", weapon: true, size: 2, text: "Ataques com a arma têm multi (2)." },
  hit(31, "Assustadora", "abalado"),
  foe(32, "Gladiadora", "humanoides", "def"),
  foe(33, "Cavaleiresca", "monstros", "mdef"),
  { d66: 34, name: "Médica", text: "Suas poções recuperam +2 PV e/ou PM.", c2: "Suas poções recuperam mais 1 PV e/ou PM." },
  attr(35, "Forte", "Vigor"),
  foe(36, "Oculta", "elementais", "mdef"),
  { d66: 41, name: "Perfurante", weapon: true, text: "O dano da arma ignora Resistências.", c2: "O dano da arma ignora Resistências e Imunidades." },
  elem(42, "Venenosa", "poison"),
  foe(43, "Predadora", "feras", "def"),
  imm(44, "Rápida", "lento", "Iniciativa +2.", { init: 2 }),
  elem(45, "Radiante", "light"),
  foe(46, "Colheita", "plantas", "def"),
  attr(51, "Reveladora", "Astúcia"),
  { d66: 52, name: "Afiada", weapon: true, text: "+1 de Precisão com a arma.", b1: { prec: 1 }, c2: "+2 de dano com a arma.", b2: { damage: 2 } },
  hit(53, "Debochada", "enfurecido"),
  elem(54, "Sísmica", "earth"),
  foe(55, "Cética", "demônios", "mdef"),
  hit(56, "Agarradora", "lento"),
  { d66: 61, name: "Feiticeira", weapon: true, text: "Ataques com a arma atingem a Defesa Mágica.", c2: "Seus feitiços causam +2 de dano, e os que recuperam PV recuperam +2 PV." },
  imm(62, "Firme", "abalado", "Quando recuperar PM, recupere +2 PM."),
  hit(63, "Cansativa", "fraco"),
  hit(64, "Tóxica", "envenenado"),
  elem(65, "Vulcânica", "fire"),
  elem(66, "Voltaica", "bolt"),
].map((h) => ({ key: String(h.d66), size: 1, ...h }));
export const hoplo = (key) => HOPLOSPHERES.find((h) => h.key === key);
export const randomHoplo = () => HOPLOSPHERES[Math.floor(Math.random() * HOPLOSPHERES.length)].key;

/** Regras do item: quantos espaços, quantos usados e o que está errado. */
export function itemSpheres(tech, techId, kind, slotKey) {
  const slot = techSlot(slotKey);
  const hop = (tech?.hoplo || []).filter((h) => h.at === techId && hoplo(h.key));
  const mne = (tech?.mnemo || []).filter((m) => m.at === techId);
  const used = hop.reduce((n, h) => n + hoplo(h.key).size, 0) + mne.length;
  const problems = [];
  if (slot.weapon && kind !== "weapon") problems.push("O espaço δ é só para armas.");
  if (slot.weapon && ["hoplo", "integrated"].includes(tech?.mode)) problems.push("Nesta variante não há espaço δ.");
  if (used > slot.spaces) problems.push(`Usa ${used} de ${slot.spaces} espaços.`);
  if (mne.length > slot.mnemo) problems.push(`No máximo ${slot.mnemo} mnemosfera${slot.mnemo > 1 ? "s" : ""} neste espaço.`);
  if (kind !== "weapon" && hop.some((h) => hoplo(h.key).weapon)) problems.push("Há uma hoplosfera que só entra em armas.");
  if (kind === "weapon" && new Set(hop.map((h) => hoplo(h.key).type).filter(Boolean)).size > 1) problems.push("Uma arma não pode ter hoplosferas de tipos de dano diferentes.");
  return { slot, hop, mne, used, problems };
}

/** Agrupa hoplosferas iguais do item e aplica a coagulação. */
export function coagulated(hop) {
  const count = {};
  hop.forEach((h) => (count[h.key] = (count[h.key] || 0) + 1));
  return Object.entries(count).map(([key, n]) => {
    const h = hoplo(key);
    const c2 = n >= 2 && h.c2;
    return { key, n, sphere: h, lines: [h.text, c2 && h.c2, n >= 3 && h.c3].filter(Boolean), c2, c3: n >= 3 && !!h.c3 };
  });
}

/** Bônus numéricos das hoplosferas de um item equipado. */
export function sphereBonus(tech, item, kind) {
  const out = { def: 0, mdef: 0, init: 0, prec: 0, damage: 0, type: null };
  if (!tech?.on || tech.mode === "mnemo" || !item?.techId) return out;
  const add = (b, n = 1) => Object.entries(b || {}).forEach(([k, v]) => (out[k] += v * n));
  coagulated(itemSpheres(tech, item.techId, kind, item.techSlot).hop).forEach(({ n, sphere }) => {
    if (sphere.weapon && kind !== "weapon") return;
    add(sphere.b1, n);
    // Cada esfera ao lado de outra igual soma o próprio efeito de coagulação.
    if (n >= 2) add(sphere.b2, n);
    if (kind === "weapon" && sphere.type) out.type = sphere.type;
  });
  return out;
}

export function techTotals(player) {
  const t = { def: 0, mdef: 0, init: 0 };
  const eq = (l) => (l || []).filter((x) => x.isEquipped);
  [...eq(player?.customWeapons).map((x) => sphereBonus(player.tech, x, "weapon")), ...eq(player?.armor).map((x) => sphereBonus(player.tech, x, "armor"))].forEach((b) => {
    t.def += b.def; t.mdef += b.mdef; t.init += b.init;
  });
  return t;
}

/** Mnemosferas valendo agora: no item equipado ou com o personagem. */
export function activeMnemo(player) {
  const tech = player?.tech;
  if (!tech?.on || tech.mode === "hoplo") return [];
  const ids = new Set([...(player.customWeapons || []), ...(player.armor || [])].filter((x) => x.isEquipped && x.techId).map((x) => x.techId));
  const self = tech.mode === "full" ? false : true;
  return (tech.mnemo || []).filter((m) => (self ? m.at === "self" : ids.has(m.at)));
}
