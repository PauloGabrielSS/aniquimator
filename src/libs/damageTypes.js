// Tipos de dano de Fabula Ultima (nomes da edição brasileira), com as cores
// dos ícones de tipo do site e os termos usados para reconhecê-los no texto.

export const DAMAGE_TYPES = [
  { key: "physical", label: "Físico", color: "#a8a6a3", re: /f[ií]sic[oa]s?/ },
  { key: "wind", label: "Ar", color: "#9fc214", re: /\b(ar|vento|a[eé]reo)\b/ },
  { key: "bolt", label: "Raio", color: "#e6c800", re: /\b(raio|el[eé]tric[oa]s?|eletricidade|rel[aâ]mpago)\b/ },
  { key: "dark", label: "Trevas", color: "#ed153e", re: /\b(trevas|sombri[oa]s?|escurid[aã]o)\b/ },
  { key: "earth", label: "Terra", color: "#cc8d2e", re: /\b(terra|terrestre)\b/ },
  { key: "fire", label: "Fogo", color: "#f79010", re: /\b(fogo|[ií]gne[oa]s?|chamas?)\b/ },
  { key: "ice", label: "Gelo", color: "#5bc0eb", re: /\b(gelo|g[eé]lid[oa]s?|frio)\b/ },
  { key: "light", label: "Luz", color: "#e0c84a", re: /\b(luz|luminos[oa]s?|sagrad[oa]s?)\b/ },
  { key: "poison", label: "Veneno", color: "#d757a1", re: /\b(veneno|venenos[oa]s?|t[oó]xic[oa]s?)\b/ },
];

/** Nome do tipo quando ele aparece sozinho, como rótulo: "Fogo". No meio de frase ("dano de fogo"), use t(tipo). */
export const typeLabel = (t, key) => {
  const name = String(t(key) || "");
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export const damageType = (key) => DAMAGE_TYPES.find((d) => d.key === key) || null;

/**
 * Encontra os tipos de dano citados no texto, só quando aparecem junto da
 * palavra "dano" (ex.: "dano de fogo", "dano elétrico", "de dano sombrio").
 */
export function detectDamageTypes(text) {
  const t = String(text || "").toLowerCase();
  const found = [];
  const re = /danos?\s+((?:(?:de|do|da|dos|das)\s+)?[a-zà-ú]+(?:\s*(?:,|\be\b|\bou\b)\s*(?:(?:de|do|da)\s+)?[a-zà-ú]+)*)/g;
  let m;
  while ((m = re.exec(t))) {
    const words = m[1];
    for (const w of words.split(/\s*(?:,|\be\b|\bou\b)\s*/)) {
      for (const d of DAMAGE_TYPES) {
        if (d.re.test(w) && !found.includes(d.key)) found.push(d.key);
      }
    }
  }
  return found;
}

/** Tipos de dano do feitiço: o escolhido no editor, ou os detectados no efeito. */
export function spellDamageTypes(spell) {
  if (spell?.damageType === "none") return [];
  if (spell?.damageType) return [spell.damageType];
  return detectDamageTypes(spell?.description);
}
