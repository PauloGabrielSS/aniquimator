// Últimas rolagens feitas neste aparelho (testes da ficha, ataques, feitiços).
// Alimenta a fonte para o OBS do app para Windows; nada vai para o servidor.
const MAX = 5;
let rolls = [];
const listeners = new Set();

/** Anota uma rolagem: o mesmo formato de shareRoll. */
export function noteRoll(character, roll) {
  if (!roll) return;
  const dice = Array.isArray(roll.dice) ? roll.dice.map((d) => `${d.attr ? `${d.attr} ` : ""}${d.value}${d.size ? `/d${d.size}` : ""}`).join(" + ") : "";
  rolls = [{ at: Date.now() + Math.random(), who: String(character?.name || "Personagem").slice(0, 40), title: String(roll.title || "Rolagem").slice(0, 80), total: roll.total ?? "", dice: dice.slice(0, 80), crit: !!roll.critSuccess, fumble: !!roll.critFail }, ...rolls].slice(0, MAX);
  listeners.forEach((l) => l());
}

export const recentRolls = () => rolls;
export function subscribeRolls(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
