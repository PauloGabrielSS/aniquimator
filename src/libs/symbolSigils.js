// Símbolos do Simbolista (Atlas: Alta Fantasia, p. 144), desenhados como
// círculos de constelação. A descrição de cada um vem de `${name}_desc`. Cada glifo usa coordenadas de -1 a 1 (centro = 0,0).

const DMG = ["Ar", "Fogo", "Gelo", "Luz", "Raio", "Terra", "Trevas", "Veneno"];

export const SYMBOLS = {
  symbol_binding: {
    prefix: "Símbolo das",
    title: "Amarras",
    color: "#a5b4fc",
    geometry: "square",
    glyph: [
      [[-0.68, 0], [-0.32, -0.36], [0.04, 0], [-0.32, 0.36], [-0.68, 0]],
      [[-0.04, 0], [0.32, -0.36], [0.68, 0], [0.32, 0.36], [-0.04, 0]],
    ],
  },
  symbol_creation: {
    prefix: "Símbolo da",
    title: "Criação",
    color: "#2dd4bf",
    geometry: "hexagram",
    glyph: [
      [[0, -0.7], [0.6, -0.35], [0.6, 0.35], [0, 0.7], [-0.6, 0.35], [-0.6, -0.35], [0, -0.7]],
      [[-0.6, -0.35], [0, 0], [0.6, -0.35]],
      [[0, 0], [0, 0.7]],
    ],
  },
  symbol_despair: {
    prefix: "Símbolo do",
    title: "Desespero",
    color: "#818cf8",
    geometry: "triangle-down",
    glyph: [
      [[0, -0.75], [0.36, -0.05], [0.3, 0.38], [0, 0.58], [-0.3, 0.38], [-0.36, -0.05], [0, -0.75]],
      [[0, -0.38], [-0.12, -0.08], [0.1, 0.08], [-0.06, 0.32]],
    ],
  },
  symbol_destiny: {
    prefix: "Símbolo do",
    title: "Destino",
    color: "#e879f9",
    geometry: "diamond",
    glyph: [
      [[-0.45, -0.7], [0.45, -0.7], [-0.45, 0.7], [0.45, 0.7], [-0.45, -0.7]],
      [[0, 0.2], [0, 0.55]],
    ],
  },
  symbol_elements: {
    prefix: "Símbolo dos",
    title: "Elementos",
    color: "#86efac",
    geometry: "triangles",
    options: DMG,
    glyph: [
      [[0, 0], [0, -0.62], [0.46, -0.52]],
      [[0, 0], [0.54, 0.31], [0.2, 0.72]],
      [[0, 0], [-0.54, 0.31], [-0.66, -0.2]],
    ],
  },
  symbol_enmity: {
    prefix: "Símbolo da",
    title: "Inimizade",
    color: "#f87171",
    geometry: "square",
    glyph: [
      [[-0.62, 0.62], [0.55, -0.55]],
      [[-0.46, 0.24], [-0.24, 0.46]],
      [[0.62, 0.62], [-0.55, -0.55]],
      [[0.46, 0.24], [0.24, 0.46]],
    ],
  },
  symbol_flux: {
    prefix: "Símbolo do",
    title: "Fluxo",
    color: "#22d3ee",
    geometry: "diamond",
    options: ["Abalado", "Atordoado", "Lento", "Fraco"],
    modes: [
      { id: "gain", label: "Ganha imunidade" },
      { id: "lose", label: "Perde imunidade" },
    ],
    glyph: [
      [[-0.72, 0.3], [-0.45, -0.26], [-0.16, 0.3], [0.14, -0.3], [0.44, 0.26], [0.72, -0.3]],
      [[0.72, -0.3], [0.5, -0.36]],
    ],
  },
  symbol_forbiddance: {
    prefix: "Símbolo da",
    title: "Proibição",
    color: "#fb923c",
    geometry: "pentagram",
    options: ["Ataque", "Guarda", "Feitiço", "Objetivo", "Poder"],
    glyph: [
      [[-0.6, -0.6], [0.6, 0.6]],
      [[0.6, -0.6], [-0.6, 0.6]],
      [[-0.6, -0.34], [-0.6, -0.6], [-0.34, -0.6]],
      [[0.34, -0.6], [0.6, -0.6], [0.6, -0.34]],
      [[-0.6, 0.34], [-0.6, 0.6], [-0.34, 0.6]],
      [[0.34, 0.6], [0.6, 0.6], [0.6, 0.34]],
    ],
  },
  symbol_growth: {
    prefix: "Símbolo do",
    title: "Crescimento",
    color: "#a3e635",
    geometry: "triangle",
    glyph: [
      [[0, 0.75], [0, -0.62]],
      [[0, 0.2], [-0.46, -0.16]],
      [[0, 0.2], [0.46, -0.16]],
      [[0, -0.16], [-0.3, -0.5]],
      [[0, -0.16], [0.3, -0.5]],
      [[0, 0.6], [-0.3, 0.76]],
      [[0, 0.6], [0.3, 0.76]],
    ],
  },
  symbol_metamorphosis: {
    prefix: "Símbolo da",
    title: "Metamorfose",
    color: "#c084fc",
    geometry: "heptagram",
    options: ["Fera", "Construto", "Demônio", "Elemental", "Monstro", "Planta", "Morto-vivo"],
    glyph: [
      [[0, -0.62], [0, 0.6]],
      [[0, -0.18], [-0.6, -0.52], [-0.8, 0.06], [0, 0.02]],
      [[0, -0.18], [0.6, -0.52], [0.8, 0.06], [0, 0.02]],
      [[0, 0.06], [-0.46, 0.6], [-0.14, 0.7], [0, 0.3]],
      [[0, 0.06], [0.46, 0.6], [0.14, 0.7], [0, 0.3]],
      [[0, -0.62], [-0.2, -0.86]],
      [[0, -0.62], [0.2, -0.86]],
    ],
  },
  symbol_prosperity: {
    prefix: "Símbolo da",
    title: "Prosperidade",
    color: "#facc15",
    geometry: "square",
    glyph: [
      [[-0.46, -0.48], [0.46, -0.48], [-0.46, 0.48], [0.46, 0.48]],
      [[-0.26, 0], [0.26, 0]],
    ],
  },
  symbol_protection: {
    prefix: "Símbolo da",
    title: "Proteção",
    color: "#60a5fa",
    geometry: "octagon",
    options: DMG,
    glyph: [
      [[-0.55, -0.55], [0, -0.7], [0.55, -0.55], [0.46, 0.2], [0, 0.74], [-0.46, 0.2], [-0.55, -0.55]],
      [[0, -0.7], [0, 0.74]],
      [[-0.52, -0.06], [0.52, -0.06]],
    ],
  },
  symbol_rebellion: {
    prefix: "Símbolo da",
    title: "Rebelião",
    color: "#fb7185",
    geometry: "triangle",
    glyph: [
      [[0, 0.74], [0, -0.7]],
      [[-0.3, -0.4], [0, -0.7], [0.3, -0.4]],
      [[-0.62, 0.16], [-0.22, 0.16]],
      [[0.22, 0.16], [0.62, 0.16]],
      [[-0.62, 0.16], [-0.62, 0.46]],
      [[0.62, 0.16], [0.62, 0.46]],
    ],
  },
  symbol_rebirth: {
    prefix: "Símbolo do",
    title: "Renascimento",
    color: "#fbbf24",
    geometry: "triangle",
    glyph: [
      [[0, -0.66], [0, 0.72]],
      [[0, -0.2], [-0.38, -0.3], [-0.8, -0.66]],
      [[-0.8, -0.66], [-0.62, 0.02], [0, 0.16]],
      [[0, -0.2], [0.38, -0.3], [0.8, -0.66]],
      [[0.8, -0.66], [0.62, 0.02], [0, 0.16]],
      [[0, 0.46], [-0.3, 0.8]],
      [[0, 0.46], [0.3, 0.8]],
      [[0, -0.66], [0.16, -0.56]],
    ],
  },
  symbol_revenge: {
    prefix: "Símbolo da",
    title: "Vingança",
    color: "#f472b6",
    geometry: "diamond",
    glyph: [
      [[-0.12, -0.42], [0.12, -0.42], [0.16, -0.12], [0, 0.1], [-0.16, -0.12], [-0.12, -0.42]],
      [[-0.12, -0.42], [-0.38, -0.5], [-0.46, -0.72]],
      [[-0.46, -0.72], [-0.32, -0.84]],
      [[-0.46, -0.72], [-0.64, -0.7]],
      [[0.12, -0.42], [0.38, -0.5], [0.46, -0.72]],
      [[0.46, -0.72], [0.32, -0.84]],
      [[0.46, -0.72], [0.64, -0.7]],
      [[-0.15, -0.3], [-0.44, -0.24]],
      [[-0.16, -0.14], [-0.46, -0.04]],
      [[-0.08, 0.02], [-0.36, 0.18]],
      [[0.15, -0.3], [0.44, -0.24]],
      [[0.16, -0.14], [0.46, -0.04]],
      [[0.08, 0.02], [0.36, 0.18]],
      [[0, 0.1], [0, 0.34], [0.1, 0.54], [0.3, 0.66], [0.5, 0.58], [0.58, 0.38], [0.46, 0.22], [0.34, 0.28]],
    ],
  },
  symbol_sacrifice: {
    prefix: "Símbolo do",
    title: "Sacrifício",
    color: "#ef4444",
    geometry: "triangle-down",
    glyph: [
      [[0, -0.76], [0, 0.34]],
      [[-0.36, -0.36], [0.36, -0.36]],
      [[0, 0.5], [0.15, 0.68], [0, 0.82], [-0.15, 0.68], [0, 0.5]],
    ],
  },
  symbol_sorcery: {
    prefix: "Símbolo da",
    title: "Feitiçaria",
    color: "#a5b4fc",
    geometry: "pentagram",
    glyph: [
      [[-0.76, 0], [-0.4, -0.34], [0, -0.44], [0.4, -0.34], [0.76, 0]],
      [[-0.76, 0], [-0.4, 0.34], [0, 0.44], [0.4, 0.34], [0.76, 0]],
      [[0, -0.22], [0.22, 0], [0, 0.22], [-0.22, 0], [0, -0.22]],
      [[0, -0.44], [0, -0.64]],
      [[-0.4, -0.34], [-0.52, -0.54]],
      [[0.4, -0.34], [0.52, -0.54]],
    ],
  },
  symbol_truth: {
    prefix: "Símbolo da",
    title: "Verdade",
    color: "#fde047",
    geometry: "octagon",
    glyph: [
      [[0, -0.76], [0, 0.76]],
      [[-0.76, 0], [0.76, 0]],
      [[-0.48, -0.48], [0.48, 0.48]],
      [[0.48, -0.48], [-0.48, 0.48]],
      [[0, -0.28], [0.28, 0], [0, 0.28], [-0.28, 0], [0, -0.28]],
    ],
  },
  symbol_weakness: {
    prefix: "Símbolo da",
    title: "Fraqueza",
    color: "#f87171",
    geometry: "triangle",
    options: DMG,
    glyph: [
      [[-0.03, -0.71], [-0.6, -0.58], [-0.56, 0.12], [-0.05, 0.72], [-0.16, 0.3], [0.04, -0.05], [-0.18, -0.35], [-0.03, -0.71]],
      [[0.13, -0.71], [0.62, -0.58], [0.58, 0.12], [0.11, 0.72], [0, 0.3], [0.2, -0.05], [-0.02, -0.35], [0.13, -0.71]],
    ],
  },
};

export const CUSTOM_SYMBOL = {
  title: "Símbolo",
  color: "#cbd5e1",
  geometry: "pentagram",
  glyph: [[[0, -0.72], [0.42, 0.58], [-0.68, -0.22], [0.68, -0.22], [-0.42, 0.58], [0, -0.72]]],
};

export const SYMBOL_ORDER = Object.keys(SYMBOLS).sort((a, b) => SYMBOLS[a].title.localeCompare(SYMBOLS[b].title, "pt-BR"));

export function symbolMeta(sym) {
  if (sym && SYMBOLS[sym.name]) return SYMBOLS[sym.name];
  return { ...CUSTOM_SYMBOL, prefix: "Símbolo", title: sym?.customName || "Personalizado", custom: true };
}
