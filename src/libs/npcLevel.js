// Mudar o nível de um NPC (Livro Básico, p. 302): PV, PM, precisão e dano saem das
// contas de sempre. O que muda à mão são os atributos, um dado a cada 20 níveis,
// e os pontos de habilidade, um a cada 10.

import { calcAvailableSkills, calcDamage, calcHP, calcInit, calcMagic, calcMP, calcPrecision, calcUsedSkills } from "./npcs";
import { npcDefenses } from "./combat";
import { formsOf } from "./npcPhases";

export const LEVELS = Array.from({ length: 12 }, (_, i) => (i + 1) * 5);
export const NPC_ATTRS = [["dexterity", "Destreza"], ["insight", "Astúcia"], ["might", "Vigor"], ["will", "Vontade"]];

const clampLevel = (n) => Math.max(5, Math.min(60, n));
/** Dados a subir (positivo) ou a descer (negativo) entre dois níveis. */
export const diceSteps = (from, to) => Math.floor(to / 20) - Math.floor(from / 20);
export const canStep = (size, up) => (up ? size < 12 : size > 6);

const step = (attributes, key, up) => (canStep(attributes[key], up) ? { ...attributes, [key]: attributes[key] + (up ? 2 : -2) } : attributes);
/** Sugestão: mexe no maior dado que ainda aceita, para o NPC continuar com o mesmo jeito. */
export function suggestPicks(attributes, n) {
  const up = n > 0;
  let now = attributes;
  const out = [];
  for (let i = 0; i < Math.abs(n); i++) {
    const best = NPC_ATTRS.map(([k]) => k).filter((k) => canStep(now[k], up)).sort((a, b) => now[b] - now[a])[0];
    if (!best) break;
    out.push(best);
    now = step(now, best, up);
  }
  return out;
}

/**
 * Aumentos de atributo que faltam (positivo) ou sobram (negativo) no nível do NPC. Todos os
 * perfis iniciais do livro somam 32 (d8 d8 d8 d8, d10 d8 d8 d6…) e cada aumento soma 2,
 * então a soma dos dados diz tudo. Veículos não seguem os perfis; o companheiro é nível 5.
 */
export function attributeBalance(npc) {
  if (npc?.rank === "groupvehicle" || npc?.extra?.freeAttrs) return { due: 0, missing: 0 }; // freeAttrs: o mestre dispensou a regra
  const due = npc?.rank === "companion" ? 0 : Math.max(0, diceSteps(0, Number(npc?.lvl) || 5));
  const sum = NPC_ATTRS.reduce((n, [k]) => n + (Number(npc?.attributes?.[k]) || 8), 0);
  return { due, missing: due - (sum - 32) / 2 };
}
/** Os atributos com o que falta (ou sobra) já resolvido, pela sugestão de sempre. */
export function balanceAttributes(npc) {
  const { missing } = attributeBalance(npc);
  const start = Object.fromEntries(NPC_ATTRS.map(([k]) => [k, Number(npc.attributes?.[k]) || 8]));
  return suggestPicks(start, missing).reduce((a, k) => step(a, k, missing > 0), start);
}

const apply = (npc, lvl, picks, up) => ({ ...npc, lvl, attributes: picks.reduce((a, k) => step(a, k, up), npc.attributes) });

/** Cópia do NPC no nível `to`. As outras fases andam junto, com a mesma diferença. */
export function levelNpc(npc, to, picks) {
  const by = to - npc.lvl;
  const out = apply(npc, to, picks, by > 0);
  const forms = formsOf(npc);
  if (forms.length) {
    out.forms = forms.map((f) => {
      const lvl = clampLevel((Number(f.lvl) || npc.lvl) + by);
      const n = diceSteps(Number(f.lvl) || npc.lvl, lvl);
      return apply(f, lvl, n === diceSteps(npc.lvl, to) ? picks : suggestPicks(f.attributes, n), by > 0);
    });
  }
  return out;
}

export const freePoints = (npc) => calcAvailableSkills(npc) - calcUsedSkills(npc);

/** O que o mestre compara antes de criar: [rótulo, valor]. */
export function levelNumbers(npc) {
  const attack = npc.attacks?.[0] || npc.weaponattacks?.[0];
  const { def, mdef } = npcDefenses(npc);
  return [
    ["PV", calcHP(npc)],
    ["PM", calcMP(npc)],
    ["Iniciativa", calcInit(npc)],
    ["Defesa", def],
    ["Defesa Mágica", mdef],
    ...(attack ? [["Precisão", `+${calcPrecision(attack, npc)}`], ["Dano", `RA + ${calcDamage(attack, npc)}`]] : []),
    ...(npc.spells?.length ? [["Teste de Magia", `+${calcMagic(npc)}`]] : []),
  ];
}
