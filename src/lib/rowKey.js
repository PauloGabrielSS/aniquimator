// Chave estável para itens de lista sem id: acompanha o objeto, e não a posição.
const keys = new WeakMap();
let last = 0;
export function rowKey(item) {
  if (!item || typeof item !== "object") return String(item);
  if (!keys.has(item)) keys.set(item, `r${++last}`);
  return keys.get(item);
}
/** A versão editada de um item continua com a chave dele. */
export function sameRow(before, after) {
  keys.set(after, rowKey(before));
  return after;
}
