// Preparar iguaria na ficha (Atlas: Fantasia Natural, Gourmet, p. 149–151).
import { generateTasteKey, getIngredientTastes, tasteCombinations } from "./gourmetCookingData";

const EN = ["bitter", "salty", "sour", "sweet", "umami"];
const cap = (x) => (x ? x.charAt(0).toUpperCase() + x.slice(1) : "");

/** Sabor como chave em inglês, venha ele traduzido ("Amargo") ou não. Vazio = sem sabor definido. */
export function tasteId(taste, t) {
  const s = String(taste || "").trim().toLowerCase();
  if (EN.includes(s)) return s;
  const i = getIngredientTastes(t).slice(0, 5).findIndex((x) => x.name.trim().toLowerCase() === s);
  return i >= 0 ? EN[i] : "";
}
const tasteName = (id, t) => getIngredientTastes(t)[EN.indexOf(id)]?.name || id;

/** Livro de receitas como objeto (o formato gravado), mesmo se a ficha tiver a lista antiga. */
export function bookOf(spell) {
  const ce = spell?.cookbookEffects;
  if (!ce) return {};
  if (!Array.isArray(ce)) return ce;
  return Object.fromEntries(ce.filter((e) => e?.taste1 && e?.taste2).map((e) => [generateTasteKey(e.taste1, e.taste2), e]));
}

/**
 * Combinações de uma lista de sabores (uma por ingrediente): cada par diferente dá
 * um efeito. Devolve [{ id, name, key, taste1, taste2, entry }], com `entry` se já descoberta.
 */
export function dishCombos(tastes, spell, t) {
  const book = bookOf(spell);
  const found = new Map();
  tastes.forEach((a, i) =>
    tastes.slice(i + 1).forEach((b) => {
      const combo = a && b && tasteCombinations.find((c) => c.key === generateTasteKey(a, b));
      if (!combo || found.has(combo.key)) return;
      const n1 = tasteName(combo.taste1, t);
      const n2 = tasteName(combo.taste2, t);
      const hit = Object.entries(book).find(([, e]) => generateTasteKey(tasteId(e.taste1, t), tasteId(e.taste2, t)) === combo.key);
      found.set(combo.key, {
        id: combo.key,
        name: `${cap(n1)} + ${cap(n2)}`,
        taste1: n1.toLowerCase(),
        taste2: n2.toLowerCase(),
        key: hit ? hit[0] : generateTasteKey(n1, n2),
        entry: hit && String(hit[1].effect || "").trim() ? hit[1] : null,
      });
    })
  );
  return [...found.values()];
}
