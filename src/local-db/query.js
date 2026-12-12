// Avaliação das consultas (where / orderBy / limit / startAfter) em memória,
// com a mesma semântica do Firestore para os casos usados pelo app.

export const DOCUMENT_ID = "__name__";

function getField(docItem, path) {
  if (path === DOCUMENT_ID) return docItem.id;
  return path.split(".").reduce((obj, key) => (obj == null ? undefined : obj[key]), docItem.data);
}

function prim(v) {
  return v != null && typeof v === "object" && typeof v.valueOf === "function"
    ? v.valueOf()
    : v;
}

function typeRank(v) {
  if (v === null || v === undefined) return 0;
  if (typeof v === "boolean") return 1;
  if (typeof v === "number") return 2;
  if (typeof v === "string") return 4;
  return 5;
}

export function compareValues(a, b) {
  a = prim(a);
  b = prim(b);
  const ra = typeRank(a);
  const rb = typeRank(b);
  if (ra !== rb) return ra - rb;
  if (ra === 0) return 0;
  if (ra === 5) {
    const sa = JSON.stringify(a);
    const sb = JSON.stringify(b);
    return sa < sb ? -1 : sa > sb ? 1 : 0;
  }
  return a < b ? -1 : a > b ? 1 : 0;
}

function equals(a, b) {
  return typeRank(prim(a)) === typeRank(prim(b)) && compareValues(a, b) === 0;
}

function matchWhere(docItem, { field, op, value }) {
  const v = getField(docItem, field);
  switch (op) {
    case "==":
      return equals(v, value);
    case "!=":
      return v !== undefined && !equals(v, value);
    case "<":
    case "<=":
    case ">":
    case ">=": {
      if (v === undefined || typeRank(prim(v)) !== typeRank(prim(value))) return false;
      const c = compareValues(v, value);
      return op === "<" ? c < 0 : op === "<=" ? c <= 0 : op === ">" ? c > 0 : c >= 0;
    }
    case "in":
      return Array.isArray(value) && value.some((x) => equals(v, x));
    case "not-in":
      return v !== undefined && Array.isArray(value) && !value.some((x) => equals(v, x));
    case "array-contains":
      return Array.isArray(v) && v.some((x) => equals(x, value));
    case "array-contains-any":
      return Array.isArray(v) && Array.isArray(value) && v.some((x) => value.some((y) => equals(x, y)));
    default:
      throw new Error(`Operador não suportado: ${op}`);
  }
}

export function runQuery(docs, constraints = []) {
  const wheres = constraints.filter((c) => c.type === "where");
  const orders = constraints.filter((c) => c.type === "orderBy");
  const limitC = constraints.filter((c) => c.type === "limit").pop();
  const cursor = constraints.filter((c) => c.type === "startAfter" || c.type === "startAt").pop();

  let result = docs.filter((d) => wheres.every((w) => matchWhere(d, w)));

  // Firestore omite documentos sem o campo usado no orderBy.
  result = result.filter((d) =>
    orders.every((o) => o.field === DOCUMENT_ID || getField(d, o.field) !== undefined)
  );

  const cmp = (a, b) => {
    for (const o of orders) {
      const c = compareValues(getField(a, o.field), getField(b, o.field));
      if (c !== 0) return o.direction === "desc" ? -c : c;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
  result.sort(cmp);

  if (cursor) {
    result = result.filter((d) => {
      for (let i = 0; i < cursor.values.length && i < orders.length; i++) {
        const o = orders[i];
        let c = compareValues(getField(d, o.field), cursor.values[i]);
        if (o.direction === "desc") c = -c;
        if (c !== 0) return c > 0;
      }
      return cursor.type === "startAt";
    });
  }

  if (limitC) result = result.slice(0, limitC.count);
  return result;
}
