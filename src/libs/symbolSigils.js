// Símbolos do Simbolista (Atlas: Alta Fantasia, p. 144). A descrição de cada um vem de `${name}_desc`.
// `glyph` é o desenho em symbolGlyphs.js, pintado dentro do círculo ritual por SymbolSigil.jsx.

const DMG = ["Ar", "Fogo", "Gelo", "Luz", "Raio", "Terra", "Trevas", "Veneno"];

export const SYMBOLS = {
  symbol_binding: {
    glyph: "symbol_binding",
    prefix: "Símbolo das",
    title: "Amarras",
    color: "#a5b4fc",
  },
  symbol_creation: {
    glyph: "symbol_creation",
    prefix: "Símbolo da",
    title: "Criação",
    color: "#2dd4bf",
  },
  symbol_despair: {
    glyph: "symbol_despair",
    prefix: "Símbolo do",
    title: "Desespero",
    color: "#818cf8",
  },
  symbol_destiny: {
    glyph: "symbol_destiny",
    prefix: "Símbolo do",
    title: "Destino",
    color: "#e879f9",
  },
  symbol_elements: {
    glyph: "symbol_elements",
    prefix: "Símbolo dos",
    title: "Elementos",
    color: "#86efac",
    options: DMG,
  },
  symbol_enmity: {
    glyph: "symbol_enmity",
    prefix: "Símbolo da",
    title: "Inimizade",
    color: "#f87171",
  },
  symbol_flux: {
    glyph: "symbol_flux",
    prefix: "Símbolo do",
    title: "Fluxo",
    color: "#22d3ee",
    options: ["Abalado", "Atordoado", "Lento", "Fraco"],
    modes: [
      { id: "gain", label: "Ganha imunidade" },
      { id: "lose", label: "Perde imunidade" },
    ],
  },
  symbol_forbiddance: {
    glyph: "symbol_forbiddance",
    prefix: "Símbolo da",
    title: "Proibição",
    color: "#fb923c",
    options: ["Ataque", "Guarda", "Feitiço", "Objetivo", "Poder"],
  },
  symbol_growth: {
    glyph: "symbol_growth",
    prefix: "Símbolo do",
    title: "Crescimento",
    color: "#a3e635",
  },
  symbol_metamorphosis: {
    glyph: "symbol_metamorphosis",
    prefix: "Símbolo da",
    title: "Metamorfose",
    color: "#c084fc",
    options: ["Fera", "Construto", "Demônio", "Elemental", "Monstro", "Planta", "Morto-vivo"],
  },
  symbol_prosperity: {
    glyph: "symbol_prosperity",
    prefix: "Símbolo da",
    title: "Prosperidade",
    color: "#facc15",
  },
  symbol_protection: {
    glyph: "symbol_protection",
    prefix: "Símbolo da",
    title: "Proteção",
    color: "#60a5fa",
    options: DMG,
  },
  symbol_rebellion: {
    glyph: "symbol_rebellion",
    prefix: "Símbolo da",
    title: "Rebelião",
    color: "#fb7185",
  },
  symbol_rebirth: {
    glyph: "symbol_rebirth",
    prefix: "Símbolo do",
    title: "Renascimento",
    color: "#fbbf24",
  },
  symbol_revenge: {
    glyph: "symbol_revenge",
    prefix: "Símbolo da",
    title: "Vingança",
    color: "#f472b6",
  },
  symbol_sacrifice: {
    glyph: "symbol_sacrifice",
    prefix: "Símbolo do",
    title: "Sacrifício",
    color: "#ef4444",
  },
  symbol_sorcery: {
    glyph: "symbol_sorcery",
    prefix: "Símbolo da",
    title: "Feitiçaria",
    color: "#a5b4fc",
  },
  symbol_truth: {
    glyph: "symbol_truth",
    prefix: "Símbolo da",
    title: "Verdade",
    color: "#fde047",
  },
  symbol_weakness: {
    glyph: "symbol_weakness",
    prefix: "Símbolo da",
    title: "Fraqueza",
    color: "#f87171",
    options: DMG,
  },
};

export const CUSTOM_SYMBOL = {
  glyph: "custom",
  title: "Símbolo",
  color: "#cbd5e1",
};

export const SYMBOL_ORDER = Object.keys(SYMBOLS).sort((a, b) => SYMBOLS[a].title.localeCompare(SYMBOLS[b].title, "pt-BR"));

export function symbolMeta(sym) {
  if (sym && SYMBOLS[sym.name]) return SYMBOLS[sym.name];
  return { ...CUSTOM_SYMBOL, prefix: "Símbolo", title: sym?.customName || "Personalizado", custom: true };
}
