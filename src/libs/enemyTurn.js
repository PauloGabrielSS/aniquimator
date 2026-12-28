// Ajuda opcional para o turno do inimigo: sortear alvos (Livro Básico, p. 297)
// e sugerir a ação, com pesos que o mestre escolhe.

import { findMoveClock, isFull, moveClock, moveKey } from "./npcClocks";

/** Ações que podem ser sugeridas; a chave é a mesma da aba Rolagens. */
/** `clocks`: os do combate. O que espera um relógio só entra com ele cheio. */
export function npcOptions(npc, { autoUseMP = true } = {}, clocks = []) {
  const waits = (list, a, i) => !!moveClock(a) && !isFull(findMoveClock(clocks, moveKey(npc, list, a, i)));
  const mp = npc.combatStats?.currentMp ?? 0;
  const weight = npc.combatStats?.routine || {};
  const list = [
    ...(npc.attacks || []).map((a, i) => ({ id: `a${i}`, name: a.name || "Ataque" })),
    ...(npc.weaponattacks || []).map((a, i) => ({ id: `w${i}`, name: a.name || a.weapon?.name || "Ataque" })),
    ...(npc.spells || []).map((a, i) => ({ id: `s${i}`, name: a.name || "Feitiço", short: (autoUseMP && (Number(a.mp) || 0) > mp) || waits("spells", a, i) })),
    ...(npc.actions || []).flatMap((a, i) => (moveClock(a) ? [{ id: `c${i}`, name: a.name || "Ação", short: waits("actions", a, i) }] : [])),
  ];
  return list.map((x) => ({ ...x, weight: weight[x.id] ?? 1 }));
}

/** Sorteia uma ação pelo peso. Peso 0 ou sem PM: fica de fora. null = nenhuma serve. */
export function pickAction(options, rand = Math.random) {
  const pool = options.filter((o) => !o.short && o.weight > 0);
  let n = rand() * pool.reduce((t, o) => t + o.weight, 0);
  return pool.find((o) => (n -= o.weight) < 0) || pool.at(-1) || null;
}

/** Sorteia até `count` alvos diferentes. */
export function pickTargets(list, count = 1, rand = Math.random) {
  const pool = [...list];
  const out = [];
  while (pool.length && out.length < count) out.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return out;
}
