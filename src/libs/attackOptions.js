// Opções que um poder abre na hora de atacar ou lançar um feitiço (a pessoa liga no preparo).
// Regras resumidas por conta própria; os textos e as páginas estão em classes.js.
import { hasHeroic, skillLevel } from "./passives";
import { currentDice, getEquipment } from "./playerEquipment";
import { statusName } from "./combat";

const ATTR = { insight: "Astúcia", will: "Vontade" };

/** Troca um dos dados da Precisão pelo atributo, no lado em que rende mais; null se não melhora nada. */
function swapDie(weapon, attr, dice, kept) {
  const size = (k) => dice[k] || 8;
  const sides = ["att1", "att2"].filter((s) => s !== kept && size(attr) > size(weapon[s])).sort((a, b) => size(weapon[a]) - size(weapon[b]));
  return sides[0] || null;
}

const multiOf = (weapon) => Number(/multi\s*\(?(\d)/i.exec(weapon?.quality || "")?.[1]) || 1;

/** O que dá para ligar neste ataque: [{ v, label, group, on? }]. `on`: começa ligado (só melhora o teste). */
export function attackChoices(player, weapon) {
  const lvl = (n) => skillLevel(player, n);
  const out = [];
  const dice = currentDice(player);
  const storm = lvl(weapon.melee ? "Bladestorm" : "Barrage");
  if (storm && multiOf(weapon) < 3) out.push({ v: "multi", label: `${weapon.melee ? "Chuva de Lâminas" : "Barragem"}: multi (${multiOf(weapon) + 1}) · 10 PM` });
  for (const [skill, attr, name] of [["Knowledge Is Power", "insight", "Conhecimento é Poder"], ["Psychokinesis", "will", "Psicocinese"]])
    if (lvl(skill) && swapDie(weapon, attr, dice)) out.push({ v: attr, label: `${name}: ${ATTR[attr]} no teste`, on: true });
  const shadow = lvl("Shadow Strike");
  if (shadow) out.push({ v: "shadow", label: `Golpe das Sombras: perde d${dice.might} PV, +${shadow} + d${dice.might} de dano` });
  const tame = lvl(weapon.melee ? "Bone Crusher" : "Warning Shot");
  if (tame)
    [...(weapon.melee ? ["dazed", "weak"] : ["shaken", "slow"]), "mp"].forEach((k) => out.push({ v: `tame:${k}`, label: k === "mp" ? `−${tame * 10} PM` : statusName(k), group: weapon.melee ? "Quebra-ossos" : "Tiro de Aviso" }));
  return out;
}

/** Quantas opções de Quebra-ossos ou Tiro de Aviso cabem num ataque (Mira Perfeita dá duas). */
export const tameLimit = (player, weapon) => (!weapon.melee && hasHeroic(player, "Mira Perfeita") ? 2 : 1);

/**
 * O ataque com o que foi ligado: { weapon, mp, shadow, mute, conds, mploss, notes }.
 * `shadow`: NH do Golpe das Sombras (o dado de Vigor sai só ao rolar); `mute`: o ataque não causa dano.
 */
export function withChoices(player, weapon, on = []) {
  const dice = currentDice(player);
  let w = weapon;
  let kept = null;
  for (const attr of ["insight", "will"]) {
    const side = on.includes(attr) && swapDie(w, attr, dice, kept);
    if (!side) continue;
    w = { ...w, [side]: attr };
    kept = side;
  }
  const plan = { weapon: w, mp: 0, shadow: 0, mute: false, conds: [], mploss: 0, notes: [] };
  if (on.includes("multi")) {
    plan.mp = 10;
    plan.notes.push(`multi (${Math.min(3, multiOf(weapon) + 1)})`);
  }
  if (on.includes("shadow")) {
    plan.shadow = skillLevel(player, "Shadow Strike");
    plan.weapon = { ...w, type: "dark", noType: false };
    plan.notes.push("Golpe das Sombras");
  }
  const tame = on.filter((x) => x.startsWith("tame:")).map((x) => x.slice(5));
  if (tame.length) {
    plan.mute = true;
    plan.conds = tame.filter((k) => k !== "mp");
    if (tame.includes("mp")) plan.mploss = skillLevel(player, weapon.melee ? "Bone Crusher" : "Warning Shot") * 10;
    plan.notes.push(`${weapon.melee ? "Quebra-ossos" : "Tiro de Aviso"}: ${[...plan.conds.map(statusName), plan.mploss && `−${plan.mploss} PM`].filter(Boolean).join(" e ")}, sem dano`);
  }
  return plan;
}

/** Lâmina Mágica: armas que podem emprestar o teste de Precisão a um feitiço deste custo. */
export function spellblades(player, cost) {
  const lvl = skillLevel(player, "Spellblade");
  if (!lvl || cost > lvl * 10) return [];
  return getEquipment(player).weapons.filter((w) => !w.bare && /dagger|bow|sword|spear|brawling|flail/i.test(w.category || ""));
}

/** Poder Curativo: PV que cada aliado alvo recupera (NH × Laços). */
export const healingPower = (player) => skillLevel(player, "Healing Power") * (player?.info?.bonds || []).length;
