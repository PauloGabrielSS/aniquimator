/**
 * O que mudou nos pontos de habilidade entre duas contas ({ avail, used, gains, costs }).
 * `delta` é quanto os pontos livres subiram ou desceram; `label`, a origem que mais mudou.
 */
export function skillChange(before, after) {
  const delta = after.avail - after.used - (before.avail - before.used);
  if (Math.abs(delta) < 0.01) return null;
  const diff = (a, b, sign) => {
    const x = Object.fromEntries(a);
    const y = Object.fromEntries(b);
    return [...new Set([...Object.keys(x), ...Object.keys(y)])].map((k) => [k, sign * ((y[k] || 0) - (x[k] || 0))]);
  };
  const changed = [...diff(before.gains, after.gains, 1), ...diff(before.costs, after.costs, -1)].filter(([, v]) => Math.abs(v) > 0.01).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
  // A origem precisa ir no mesmo sentido do total.
  const main = changed.find(([, v]) => Math.sign(v) === Math.sign(delta)) || changed[0];
  if (!main) return null;
  return { delta, label: changed.length > 1 ? `${main[0]} e mais ${changed.length - 1}` : main[0] };
}
