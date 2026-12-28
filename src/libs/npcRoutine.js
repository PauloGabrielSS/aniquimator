// Rotina fixa (Livro Básico, p. 301): o inimigo repete as ações na mesma ordem. Fica no NPC
// (`routine`: lista de passos) e, no combate, em `combatStats.steps` (se o mestre mudar só
// ali) e `combatStats.stepAt` (o próximo passo). Cada passo é "lista|nome".

const LISTS = [["attacks", "a", "Ataque"], ["weaponattacks", "w", "Ataque"], ["spells", "s", "Feitiço"], ["actions", "c", "Ação"]];
export const MAX_STEPS = 12;

/** Tudo o que pode entrar na rotina: { key, id (o mesmo da aba Rolagens), list, name, item }. */
export const routineMoves = (npc) =>
  LISTS.flatMap(([list, letter, none]) => (npc?.[list] || []).map((item, i) => ({ key: `${list}|${item.name || item.weapon?.name || `#${i}`}`, id: `${letter}${i}`, list, name: item.name || item.weapon?.name || none, item })));

/** Os passos que ainda existem no NPC, na ordem. */
export function routineSteps(npc) {
  const moves = new Map(routineMoves(npc).map((m) => [m.key, m]));
  const saved = Array.isArray(npc?.combatStats?.steps) ? npc.combatStats.steps : npc?.routine;
  return (Array.isArray(saved) ? saved : []).slice(0, MAX_STEPS).map((k) => moves.get(k)).filter(Boolean);
}
export const routineAt = (npc, steps = routineSteps(npc)) => (steps.length ? (Math.max(0, Number(npc?.combatStats?.stepAt) || 0)) % steps.length : 0);
/** O próximo passo depois de usar `key`, ou null quando não era a vez dele. */
export function afterStep(npc, key) {
  const steps = routineSteps(npc);
  const at = routineAt(npc, steps);
  return steps.length && steps[at].key === key ? (at + 1) % steps.length : null;
}

/** Ação renomeada (ou com a arma trocada): os passos da rotina seguem o nome novo. `id` = "a0", "s1"… */
export function followRename(before, after, id) {
  if (!Array.isArray(before?.routine) || !before.routine.length) return after;
  const keyOf = (n) => routineMoves(n).find((m) => m.id === id)?.key;
  const from = keyOf(before);
  const to = keyOf(after);
  if (!from || !to || from === to || routineMoves(after).some((m) => m.key === from)) return after;
  return { ...after, routine: before.routine.map((k) => (k === from ? to : k)) };
}
export const moveId = (list, i) => { const l = LISTS.find(([k]) => k === list); return l ? `${l[1]}${i}` : null; };
