// Símbolos do Simbolista (Atlas: Alta Fantasia, p. 144), desenhados como
// pinceladas (SymbolSigil.jsx). A descrição de cada um vem de `${name}_desc`.
// `lines` são traços, `fills` são formas cheias, em coordenadas de -16 a 16 (centro = 0,0);
// `turns` repete o desenho girando em volta do centro.

const DMG = ["Ar", "Fogo", "Gelo", "Luz", "Raio", "Terra", "Trevas", "Veneno"];

export const SYMBOLS = {
  symbol_binding: {
    prefix: "Símbolo das",
    title: "Amarras",
    color: "#a5b4fc",
    lines: ["M-10.7 10.7A8 5 -45 1 1 .7 -.7A8 5 -45 1 1 -10.7 10.7Z", "M-.7 .7A8 5 -45 1 1 10.7 -10.7A8 5 -45 1 1 -.7 .7Z"],
  },
  symbol_creation: {
    prefix: "Símbolo da",
    title: "Criação",
    color: "#2dd4bf",
    lines: ["M-12 13L2 -1"],
    fills: ["M-5 -7L3 -15C5 -15 7 -14 8 -13L14 -7C15 -6 15 -4 14 -3L9 2Z"],
  },
  symbol_despair: {
    prefix: "Símbolo do",
    title: "Desespero",
    color: "#818cf8",
    lines: ["M0 14C-9 7 -14 2 -14 -5C-14 -10 -10 -13 -6.5 -13C-3 -13 -1 -11 0 -8C1 -11 3 -13 6.5 -13C10 -13 14 -10 14 -5C14 2 9 7 0 14", "M0 -8L-4 -2.5L3 1L-1 6.5"],
  },
  symbol_destiny: {
    prefix: "Símbolo do",
    title: "Destino",
    color: "#e879f9",
    lines: ["M-9.5 -13L9 -10.5C11 -10 12.5 -8 12 -6L9.5 9.5C9 11.5 7 13 5 12.5L-9 10.5C-11 10 -12.5 8 -12 6L-13 -9.5Z"],
    fills: ["M-7 -5A2.3 2.3 0 1 0 -2.4 -5A2.3 2.3 0 1 0 -7 -5Z", "M-2.3 0A2.3 2.3 0 1 0 2.3 0A2.3 2.3 0 1 0 -2.3 0Z", "M2.4 5A2.3 2.3 0 1 0 7 5A2.3 2.3 0 1 0 2.4 5Z"],
  },
  symbol_elements: {
    prefix: "Símbolo dos",
    title: "Elementos",
    color: "#86efac",
    options: DMG,
    lines: ["M0 -15.5C3.5 -11 5.5 -8.5 5.5 -6A5.5 5.5 0 0 1 -5.5 -6C-5.5 -8.5 -3.5 -11 0 -15.5Z"],
    turns: 3,
  },
  symbol_enmity: {
    prefix: "Símbolo da",
    title: "Inimizade",
    color: "#f87171",
    lines: ["M-12 -13L7.5 7.5", "M12 -13L-7.5 7.5", "M2.5 11C5 9.5 9.5 5 11 2.5", "M-2.5 11C-5 9.5 -9.5 5 -11 2.5", "M7.5 7.5L12.5 13", "M-7.5 7.5L-12.5 13"],
  },
  symbol_flux: {
    prefix: "Símbolo do",
    title: "Fluxo",
    color: "#22d3ee",
    options: ["Abalado", "Atordoado", "Lento", "Fraco"],
    modes: [
      { id: "gain", label: "Ganha imunidade" },
      { id: "lose", label: "Perde imunidade" },
    ],
    lines: ["M-14 -5C-11 -12 -5 -12 -1 -6C3 0 9 0 14 -7", "M-14 7C-11 0 -5 0 -1 6C3 12 9 12 14 5"],
  },
  symbol_forbiddance: {
    prefix: "Símbolo da",
    title: "Proibição",
    color: "#fb923c",
    options: ["Ataque", "Guarda", "Feitiço", "Objetivo", "Poder"],
    lines: ["M-7.5 -1.5L-7.5 -6C-7.5 -16 7.5 -16 7.5 -6L7.5 -1.5", "M-11 -1.5C-4 -2.5 4 -2.5 11 -1.5C12 4 12 8 11 13C4 14 -4 14 -11 13C-12 8 -12 4 -11 -1.5Z"],
    fills: ["M-2.2 4A2.2 2.2 0 1 1 2.2 4L1 9L-1 9Z"],
  },
  symbol_growth: {
    prefix: "Símbolo do",
    title: "Crescimento",
    color: "#a3e635",
    lines: ["M0 15C-1 9 0 5 0 -3"],
    fills: ["M0 6C-9 7 -13 2 -14 -6C-6 -6 0 -2 0 6Z", "M0 -1C-1 -9 4 -14 13 -14C14 -6 8 -1 0 -1Z"],
  },
  symbol_metamorphosis: {
    prefix: "Símbolo da",
    title: "Metamorfose",
    color: "#c084fc",
    options: ["Fera", "Construto", "Demônio", "Elemental", "Monstro", "Planta", "Morto-vivo"],
    lines: ["M0 -2C-3 -11 -9 -14 -14.5 -12C-15.5 -4 -10 2 0 1.5", "M-0 -2C3 -11 9 -14 14.5 -12C15.5 -4 10 2 -0 1.5", "M0 1.5C-7 2 -11 6 -9.5 12C-5 14 -1 9 0 4", "M-0 1.5C7 2 11 6 9.5 12C5 14 1 9 -0 4", "M0 -5C-1 -10 -2.5 -12 -5 -14.5", "M-0 -5C1 -10 2.5 -12 5 -14.5", "M0 -5L0 10"],
  },
  symbol_prosperity: {
    prefix: "Símbolo da",
    title: "Prosperidade",
    color: "#facc15",
    lines: ["M-5 -6C-15 1 -15 14 0 14C15 14 15 1 5 -6", "M-6 -6L6 -6", "M-5 -6L-8 -13C-5 -14 -3 -11 0 -13.5C3 -11 5 -14 8 -13L5 -6"],
    fills: ["M0 -1L4.2 4.2L0 9.4L-4.2 4.2Z"],
  },
  symbol_protection: {
    prefix: "Símbolo da",
    title: "Proteção",
    color: "#60a5fa",
    options: DMG,
    lines: ["M0 -14.5C4 -11.5 8 -10.5 12.5 -10.5C13.5 1 9.5 9.5 0 14.5C-9.5 9.5 -13.5 1 -12.5 -10.5C-8 -10.5 -4 -11.5 0 -14.5Z"],
    fills: ["M0 -8C2.5 -6.7 4.5 -6 7 -5.7C7 1 5 5.5 0 8.5Z"],
  },
  symbol_rebellion: {
    prefix: "Símbolo da",
    title: "Rebelião",
    color: "#fb7185",
    lines: ["M-10 15L-10 -14", "M-10 -12C-3 -17 3 -8 13 -12C11 -8 10 -6 9.5 -5C10.5 -3 12 0 13 2C3 6 -3 -3 -10 2"],
  },
  symbol_rebirth: {
    prefix: "Símbolo do",
    title: "Renascimento",
    color: "#fbbf24",
    lines: ["M0 3C-7 5 -14 0 -14.5 -12C-10 -7 -5 -7 0 -3", "M-0 3C7 5 14 0 14.5 -12C10 -7 5 -7 -0 -3", "M0 3C0 9 -3 12 -7 14.5", "M-0 3C-0 9 3 12 7 14.5", "M0 3L0 -5C-1 -10 1 -14 5 -13"],
  },
  symbol_revenge: {
    prefix: "Símbolo da",
    title: "Vingança",
    color: "#f472b6",
    fills: ["M-10 -13C-5 -6 -5 4 -11 13C-9.5 4 -9 -4 -10 -13Z", "M0 -15.5C6 -6 6 5 -1 15.5C1 5 1.5 -5 0 -15.5Z", "M10 -13C15 -6 15 4 9 13C10.5 4 11 -4 10 -13Z"],
  },
  symbol_sacrifice: {
    prefix: "Símbolo do",
    title: "Sacrifício",
    color: "#ef4444",
    lines: ["M-11 -5L11 -5C11 3 6 7 0 7C-6 7 -11 3 -11 -5Z", "M0 7L0 14", "M-6.5 14L6.5 14"],
    fills: ["M0 -16.5C3.5 -12.5 3 -9.5 0 -9.5C-3 -9.5 -3.5 -12.5 0 -16.5Z"],
  },
  symbol_sorcery: {
    prefix: "Símbolo da",
    title: "Feitiçaria",
    color: "#a5b4fc",
    lines: ["M-13 14L0 1", "M-9 -11L-9 -5", "M-12 -8L-6 -8"],
    fills: ["M5 -15C6 -8.5 7.5 -7 14 -6C7.5 -5 6 -3.5 5 3C4 -3.5 2.5 -5 -4 -6C2.5 -7 4 -8.5 5 -15Z"],
  },
  symbol_truth: {
    prefix: "Símbolo da",
    title: "Verdade",
    color: "#fde047",
    lines: ["M-15 2C-8 -9 8 -9 15 2C8 12 -8 12 -15 2Z", "M0 -11L0 -15", "M-8.5 -9L-10.5 -12.5", "M8.5 -9L10.5 -12.5"],
    fills: ["M-4.2 1.7A4.2 4.2 0 1 0 4.2 1.7A4.2 4.2 0 1 0 -4.2 1.7Z"],
  },
  symbol_weakness: {
    prefix: "Símbolo da",
    title: "Fraqueza",
    color: "#f87171",
    options: DMG,
    lines: ["M-3 -13.5C-6 -11.5 -9 -10.5 -13.5 -10.5C-14.5 1 -11 9 -4 13.5L-6 6L-2 1L-6 -5Z", "M4 -13C7 -11 10 -10.5 14 -10.5C14.5 1 11 9.5 3 14.5L0 7L5 1.5L1 -5Z"],
  },
};

export const CUSTOM_SYMBOL = {
  title: "Símbolo",
  color: "#cbd5e1",
  lines: ["M0 -14L8.3 11.5L-13.4 -4.3L13.4 -4.3L-8.3 11.5Z"],
};

export const SYMBOL_ORDER = Object.keys(SYMBOLS).sort((a, b) => SYMBOLS[a].title.localeCompare(SYMBOLS[b].title, "pt-BR"));

export function symbolMeta(sym) {
  if (sym && SYMBOLS[sym.name]) return SYMBOLS[sym.name];
  return { ...CUSTOM_SYMBOL, prefix: "Símbolo", title: sym?.customName || "Personalizado", custom: true };
}
