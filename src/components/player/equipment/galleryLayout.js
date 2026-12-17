// Conta das colunas da galeria de equipamento, separada do React.

const GUESS = 160; // altura usada até o cartão ser medido

export const columnsFor = (width, min, gap) => Math.max(1, Math.floor((width + gap) / (min + gap)));

/**
 * Coloca cada item na coluna escolhida pela pessoa para esta quantidade de
 * colunas; sem escolha, na mais curta. Em cada coluna não sobra espaço.
 */
export function placeItems(items, n, heights, gap) {
  const bottoms = Array(n).fill(0);
  const placed = items.map(({ id, columns }) => {
    const saved = columns?.[n];
    const col = n > 1 && Number.isInteger(saved) && saved >= 0 && saved < n ? saved : bottoms.indexOf(Math.min(...bottoms));
    const h = heights[id] || GUESS;
    const top = bottoms[col];
    bottoms[col] += h + gap;
    return { id, col, top, h };
  });
  return { placed, height: Math.max(0, Math.max(...bottoms) - gap) };
}

/** Onde o item arrastado se encaixa: coluna sob o ponteiro e posição nela. */
export function dropTarget(placed, dragged, px, py, n, colW, gap) {
  const col = Math.min(n - 1, Math.max(0, Math.floor((px + gap / 2) / (colW + gap))));
  const list = placed.filter((p) => p.col === col && p.id !== dragged);
  const index = list.filter((p) => py > p.top + p.h / 2).length;
  const prev = list[index - 1];
  const line = prev ? prev.top + prev.h + gap / 2 - 2 : -gap / 2 - 2;
  return { col, index, line };
}

/** Aplica o encaixe: devolve a ordem de leitura e a coluna de cada item. */
export function moveTo(placed, dragged, target, n, gap) {
  const cols = Array.from({ length: n }, (_, c) => placed.filter((p) => p.col === c && p.id !== dragged));
  cols[target.col].splice(target.index, 0, placed.find((p) => p.id === dragged));
  const out = [];
  cols.forEach((list, col) => {
    let top = 0;
    list.forEach((p) => {
      out.push({ id: p.id, col, top });
      top += p.h + gap;
    });
  });
  out.sort((a, b) => a.top - b.top || a.col - b.col);
  return { ids: out.map((p) => p.id), columns: Object.fromEntries(out.map((p) => [p.id, p.col])) };
}
