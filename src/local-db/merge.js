// Junta duas edições da mesma ficha feitas ao mesmo tempo (o dono e o mestre).
// `base` é a versão de onde as duas partiram. O que só um mudou fica como ele
// deixou; se os dois mudaram a mesma coisa, vale a `mine` (a que está sendo gravada).

const isObj = (v) => !!v && typeof v === "object" && !Array.isArray(v);

/** Igualdade que ignora a ordem das chaves (o banco não a preserva). */
export function same(a, b) {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (!isObj(a) || !isObj(b)) return false;
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => k in b && same(a[k], b[k]));
}

const idOf = (x) => (isObj(x) ? x.id || x.name || x.skillName || x.customName || x.spellName || x.spellType : typeof x === "string" ? x : undefined);

/** Item por nome/id, ou null se algum não tem ou se repete. */
function keyed(list) {
  const m = new Map();
  for (const x of list) {
    const k = idOf(x);
    if (!k || m.has(k)) return null;
    m.set(k, x);
  }
  return m;
}

function mergeLists(base, mine, theirs) {
  const [b, m, t] = [base, mine, theirs].map(keyed);
  if (b && m && t) {
    const out = [];
    m.forEach((x, k) => {
      if (t.has(k)) out.push(merge3(b.get(k), x, t.get(k)));
      // O outro tirou: some, a não ser que eu tenha criado ou mexido nele.
      else if (!b.has(k) || !same(x, b.get(k))) out.push(x);
    });
    t.forEach((x, k) => {
      if (!m.has(k) && (!b.has(k) || !same(x, b.get(k)))) out.push(x);
    });
    return out;
  }
  if (base.length === mine.length && base.length === theirs.length) return mine.map((x, i) => merge3(base[i], x, theirs[i]));
  return mine;
}

export function merge3(base, mine, theirs) {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  if (Array.isArray(mine) && Array.isArray(theirs)) return mergeLists(Array.isArray(base) ? base : [], mine, theirs);
  if (!isObj(mine) || !isObj(theirs)) return mine;
  const from = isObj(base) ? base : {};
  const out = {};
  new Set([...Object.keys(mine), ...Object.keys(theirs)]).forEach((k) => {
    const v = merge3(from[k], mine[k], theirs[k]);
    if (v !== undefined) out[k] = v;
  });
  return out;
}
