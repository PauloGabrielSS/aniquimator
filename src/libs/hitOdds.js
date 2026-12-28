/**
 * Chances exatas de um teste de dois dados contra uma dificuldade: acerto, crítico (dados
 * iguais, 6 ou mais) e falha crítica (dois 1). `high` é a média do maior dado (RA) quando acerta.
 */
export function hitOdds(a, b, bonus, target) {
  let hit = 0;
  let crit = 0;
  let fumble = 0;
  let high = 0;
  for (let x = 1; x <= a; x++)
    for (let y = 1; y <= b; y++) {
      if (x === 1 && y === 1) {
        fumble++;
        continue;
      }
      const isCrit = x === y && x >= 6;
      if (isCrit) crit++;
      if (isCrit || x + y + bonus >= target) {
        hit++;
        high += Math.max(x, y);
      }
    }
  const total = a * b;
  return { hit: hit / total, crit: crit / total, fumble: fumble / total, high: hit ? high / hit : 0 };
}
