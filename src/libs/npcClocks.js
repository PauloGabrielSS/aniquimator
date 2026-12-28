// Relógio de um feitiço ou de uma ação do NPC (`clock: { sections, round }` no item):
// no combate vira um relógio comum da cena, ligado ao item por `npcMove`. Só com ele
// cheio o item pode ser usado, e usar esvazia o relógio.

export const CLOCK_SIZES = [4, 6, 8, 10, 12];

/** O relógio pedido pelo item, ou null. `round`: seções que enchem a cada rodada. */
export function moveClock(it) {
  const sections = Math.round(Number(it?.clock?.sections) || 0);
  if (sections < 2) return null;
  return { sections: Math.min(30, sections), round: Math.max(0, Math.min(3, Number(it.clock.round) || 0)) };
}
export const clockText = (it) => {
  const c = moveClock(it);
  return c && `relógio de ${c.sections}${c.round ? `, +${c.round} por rodada` : ""}`;
};

/** Liga o item ao relógio do combate. Pelo nome: a ordem da lista pode mudar. */
export const moveKey = (npc, list, it, i) => `${npc.combatId}|${list}|${it.name || `#${i}`}`;
export const findMoveClock = (clocks, key) => (clocks || []).find((c) => c.npcMove === key) || null;
export const ownedBy = (clock, combatId) => !!clock.npcMove?.startsWith(`${combatId}|`);
export const filledOf = (c) => (c?.state || []).filter(Boolean).length;
export const isFull = (c) => !!c && filledOf(c) >= c.sections;

/** O id (o da aba Rolagens) do feitiço ou da ação de um relógio, ou null. */
export function readyId(npc, key) {
  for (const [list, letter] of [["spells", "s"], ["actions", "c"]]) {
    const i = (npc[list] || []).findIndex((it, j) => moveClock(it) && moveKey(npc, list, it, j) === key);
    if (i >= 0) return `${letter}${i}`;
  }
  return null;
}

/** Os que enchem por rodada e ainda não têm relógio no combate: nascem na primeira virada. */
export function roundClocks(npcs, clocks, max, newId) {
  const out = [];
  npcs.forEach((n) => {
    if (n.combatStats?.hidden || (n.combatStats?.currentHp ?? 1) <= 0) return;
    ["spells", "actions"].forEach((list) =>
      (n[list] || []).forEach((it, i) => {
        const key = moveKey(n, list, it, i);
        if (!moveClock(it)?.round || findMoveClock([...clocks, ...out], key) || clocks.length + out.length >= max) return;
        out.push(newMoveClock(n, key, it, newId()));
      })
    );
  });
  return out;
}

/** Relógio novo, vazio e escondido da mesa. Sem o nome verdadeiro de quem está anônimo. */
export function newMoveClock(npc, key, it, id) {
  const { sections, round } = moveClock(it);
  const who = npc.combatStats?.anon || npc.name || "NPC";
  return { id, name: `${it.name || "Ação"} (${who})`.slice(0, 30), sections, state: Array(sections).fill(false), npcMove: key, ...(round && { auto: { round } }) };
}
