// Subir de nível (Livro Básico, p. 227): um nível de classe com um poder dela e, nos
// níveis 20 e 40, um atributo um passo maior. Tudo entra na ficha de uma vez.
import { withMaxStats } from "./playerDerived";
import { MAX_LVL } from "./levelGains";

export const PLAYER_ATTRS = [["dexterity", "Destreza"], ["insight", "Astúcia"], ["might", "Vigor"], ["willpower", "Vontade"]];
const die = (p, k) => Number(p?.attributes?.[k]) || 8;
/** Aumentos de atributo que o nível já deu. */
export const attributeSteps = (lvl) => (lvl >= 40 ? 2 : lvl >= 20 ? 1 : 0);

/**
 * Aumentos que faltam (positivo) ou sobram (negativo). As distribuições iniciais somam 32
 * e cada aumento soma 2. `freeAttrs`: a pessoa dispensou a regra nesta ficha.
 */
export function playerAttributeBalance(player) {
  const due = attributeSteps(Number(player?.lvl) || 5);
  if (player?.freeAttrs) return { due, missing: 0 };
  return { due, missing: due - (PLAYER_ATTRS.reduce((n, [k]) => n + die(player, k), 0) - 32) / 2 };
}

/** Aumentos a escolher ao chegar no próximo nível (inclui os que ficaram para trás). */
export function attributesToPick(player) {
  const lvl = (Number(player?.lvl) || 5) + 1;
  const gained = attributeSteps(lvl) - attributeSteps(lvl - 1);
  const need = player?.freeAttrs ? gained : Math.max(0, Math.ceil(playerAttributeBalance({ ...player, lvl }).missing));
  return Math.min(need, PLAYER_ATTRS.filter(([k]) => die(player, k) < 12).length);
}

/** Classe do catálogo pronta para entrar na ficha no nível 1, sem poderes. */
export function newSheetClass(source, name = source.name, isHomebrew = false) {
  return {
    name,
    lvl: 1,
    benefits: structuredClone(source.benefits),
    skills: source.skills.map((s) => ({ ...s, currentLvl: 0 })).sort((a, b) => a.skillName.localeCompare(b.skillName)),
    heroic: { name: "", description: "" },
    spells: [],
    isHomebrew,
  };
}

/** A classe com mais um nível e, se escolhido, mais um nível do poder `skill`. */
function raise(cls, isNew, skill, heroic) {
  return {
    ...cls,
    lvl: isNew ? 1 : Math.min(10, (parseInt(cls.lvl, 10) || 0) + 1),
    skills: (cls.skills || []).map((s) =>
      s.skillName === skill ? { ...s, currentLvl: Math.min(Number(s.maxLvl) || 1, (Number(s.currentLvl) || 0) + 1) } : s
    ),
    ...(heroic?.name ? { heroic } : {}),
  };
}

/**
 * Ficha no próximo nível, com 10 EXP a menos. O que não foi escolhido fica como está.
 * `className`: classe que já está na ficha; `newClass`: classe nova (de `newSheetClass`).
 */
export function applyLevelUp(player, { className, newClass, skill, heroic, attrs = [], identity, theme } = {}) {
  const lvl = Number(player.lvl) || 5;
  if (lvl >= MAX_LVL) return player;
  const classes = (player.classes || []).map((c) => (!newClass && c.name === className ? raise(c, false, skill, heroic) : c));
  const attributes = { ...player.attributes };
  attrs.forEach((k) => (attributes[k] = Math.min(12, die({ attributes }, k) + 2)));
  return withMaxStats({
    ...player,
    lvl: lvl + 1,
    attributes,
    classes: newClass ? [...classes, raise(newClass, true, skill)] : classes,
    info: {
      ...player.info,
      exp: Math.max(0, (Number(player.info?.exp) || 0) - 10),
      ...(identity !== undefined && { identity }),
      ...(theme !== undefined && { theme }),
    },
  });
}
