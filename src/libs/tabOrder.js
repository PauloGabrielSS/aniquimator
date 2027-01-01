// Ordem das abas da ficha escolhida pela pessoa, guardada neste aparelho, por ficha.
// A lista salva pode ter abas que hoje não aparecem (Feitiços sem feitiços, por exemplo): elas guardam o lugar.

const KEY = "aniq.tabOrder.";

export function readTabOrder(sheetId) {
  try {
    const v = JSON.parse(localStorage.getItem(KEY + sheetId));
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveTabOrder(sheetId, keys) {
  try {
    localStorage.setItem(KEY + sheetId, JSON.stringify(keys));
  } catch {
    /* só nesta visita */
  }
}

/** Todas as chaves na ordem da pessoa; as que ela nunca moveu (ou acabaram de ser liberadas) vão para o fim. */
export const fullOrder = (saved, keys) => [...saved, ...keys.filter((k) => !saved.includes(k))];

/** Tira `key` do lugar e põe antes (ou depois) de `target`. Devolve a mesma lista quando nada muda. */
export function moveTab(order, key, target, after) {
  if (key === target) return order;
  const next = order.filter((k) => k !== key);
  const i = next.indexOf(target);
  if (i < 0) return order;
  next.splice(i + (after ? 1 : 0), 0, key);
  return next.every((k, j) => k === order[j]) ? order : next;
}
