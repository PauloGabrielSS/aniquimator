// Símbolos do Simbolista (Atlas: Alta Fantasia), desenhados como círculos de
// constelação. Resumos escritos para o Aniquimator (consulte o livro para o
// texto completo). Cada glifo usa coordenadas de -1 a 1 (centro = 0,0).

const DMG = ["Ar", "Raio", "Trevas", "Terra", "Fogo", "Gelo", "Luz", "Veneno"];

export const SYMBOLS = {
  symbol_binding: {
    title: "Vinculação",
    color: "#a5b4fc",
    geometry: "square",
    summary: "Os dados atuais de atributo do portador nunca passam dos dados base.",
    glyph: [
      [[-0.68, 0], [-0.32, -0.36], [0.04, 0], [-0.32, 0.36], [-0.68, 0]],
      [[-0.04, 0], [0.32, -0.36], [0.68, 0], [0.32, 0.36], [-0.04, 0]],
    ],
  },
  symbol_creation: {
    title: "Criação",
    color: "#2dd4bf",
    geometry: "hexagram",
    summary: "Em conflito, destrua o símbolo para não gastar Pontos de Inventário.",
    glyph: [
      [[0, -0.7], [0.6, -0.35], [0.6, 0.35], [0, 0.7], [-0.6, 0.35], [-0.6, -0.35], [0, -0.7]],
      [[-0.6, -0.35], [0, 0], [0.6, -0.35]],
      [[0, 0], [0, 0.7]],
    ],
  },
  symbol_despair: {
    title: "Desespero",
    color: "#818cf8",
    geometry: "triangle-down",
    summary: "Em conflito, o portador recupera só metade dos PV e PM.",
    glyph: [
      [[0, -0.75], [0.36, -0.05], [0.3, 0.38], [0, 0.58], [-0.3, 0.38], [-0.36, -0.05], [0, -0.75]],
      [[0, -0.38], [-0.12, -0.08], [0.1, 0.08], [-0.06, 0.32]],
    ],
  },
  symbol_destiny: {
    title: "Destino",
    color: "#e879f9",
    geometry: "diamond",
    summary: "Após um teste do portador, gaste 1 Ponto de Fabula para forçá-lo a rolar de novo (exceto críticos).",
    glyph: [
      [[-0.45, -0.7], [0.45, -0.7], [-0.45, 0.7], [0.45, 0.7], [-0.45, -0.7]],
      [[0, 0.2], [0, 0.55]],
    ],
  },
  symbol_elements: {
    title: "Elementos",
    color: "#86efac",
    geometry: "triangles",
    summary: "Quando o portador causar dano, gaste PM igual a 1/3 do total para mudar o tipo.",
    options: DMG,
    glyph: [
      [[0, 0], [0, -0.62], [0.46, -0.52]],
      [[0, 0], [0.54, 0.31], [0.2, 0.72]],
      [[0, 0], [-0.54, 0.31], [-0.66, -0.2]],
    ],
  },
  symbol_enmity: {
    title: "Inimizade",
    color: "#f87171",
    geometry: "square",
    summary: "Em Crise, inimigos que o vejam devem incluí-lo entre os alvos, se puderem.",
    glyph: [
      [[-0.62, 0.62], [0.55, -0.55]],
      [[-0.46, 0.24], [-0.24, 0.46]],
      [[0.62, 0.62], [-0.55, -0.55]],
      [[0.46, 0.24], [0.24, 0.46]],
    ],
  },
  symbol_flux: {
    title: "Fluxo",
    color: "#22d3ee",
    geometry: "diamond",
    summary: "O portador ganha — ou perde e não pode ganhar — imunidade à condição escolhida.",
    options: ["Atordoado", "Abalado", "Lento", "Fraco"],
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
    title: "Proibição",
    color: "#fb923c",
    geometry: "pentagram",
    summary: "Antes da ação escolhida, o portador perde 5 PV e 5 PM (10 no nível 20+, 20 no 40+).",
    options: ["Ataque", "Guarda", "Objetivo", "Feitiço", "Poder"],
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
    title: "Crescimento",
    color: "#a3e635",
    geometry: "triangle",
    summary: "Feitiços “Até três criaturas” do portador podem ter até quatro alvos (pagando o PM extra).",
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
    title: "Metamorfose",
    color: "#c084fc",
    geometry: "heptagram",
    summary: "A criatura (não PJ) conta como a Espécie escolhida para poderes e efeitos.",
    options: ["Fera", "Constructo", "Demônio", "Elemental", "Monstro", "Planta", "Morto-vivo"],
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
    title: "Prosperidade",
    color: "#facc15",
    geometry: "square",
    summary: "Ao gastar Fabula para invocar um Traço ou Laço, o portador recebe 100 zênites.",
    glyph: [
      [[-0.46, -0.48], [0.46, -0.48], [-0.46, 0.48], [0.46, 0.48]],
      [[-0.26, 0], [0.26, 0]],
    ],
  },
  symbol_protection: {
    title: "Proteção",
    color: "#60a5fa",
    geometry: "octagon",
    summary: "O portador ganha Resistência ao tipo de dano escolhido.",
    options: DMG,
    glyph: [
      [[-0.55, -0.55], [0, -0.7], [0.55, -0.55], [0.46, 0.2], [0, 0.74], [-0.46, 0.2], [-0.55, -0.55]],
      [[0, -0.7], [0, 0.74]],
      [[-0.52, -0.06], [0.52, -0.06]],
    ],
  },
  symbol_rebellion: {
    title: "Rebelião",
    color: "#fb7185",
    geometry: "triangle",
    summary: "Com um Vilão na cena, dados iguais em testes opostos do portador viram sucesso crítico.",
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
    title: "Renascimento",
    color: "#fbbf24",
    geometry: "triangle",
    summary: "Ao cair a 0 PV, destrua o símbolo para ficar com exatamente 1 PV.",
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
    title: "Vingança",
    color: "#f472b6",
    geometry: "diamond",
    summary: "Quem, em Crise, atingir o portador com ataque ou feitiço ofensivo recupera 5 PV e 5 PM.",
    glyph: [
      [[-0.66, -0.42], [-0.5, -0.72], [-0.3, -0.58], [-0.18, -0.32]],
      [[0.66, -0.42], [0.5, -0.72], [0.3, -0.58], [0.18, -0.32]],
      [[-0.18, -0.32], [0, -0.22], [0.18, -0.32]],
      [[0, -0.22], [0, 0.18], [0.08, 0.48], [0.34, 0.66], [0.62, 0.52], [0.66, 0.22], [0.46, 0.1]],
      [[0, -0.06], [-0.4, 0.02]],
      [[0, 0.1], [-0.36, 0.3]],
    ],
  },
  symbol_sacrifice: {
    title: "Sacrifício",
    color: "#ef4444",
    geometry: "triangle-down",
    summary: "Quando o portador sofrer dano, destrua o símbolo para sofrer o dano no lugar dele.",
    glyph: [
      [[0, -0.76], [0, 0.34]],
      [[-0.36, -0.36], [0.36, -0.36]],
      [[0, 0.5], [0.15, 0.68], [0, 0.82], [-0.15, 0.68], [0, 0.5]],
    ],
  },
  symbol_sorcery: {
    title: "Feitiçaria",
    color: "#a5b4fc",
    geometry: "pentagram",
    summary: "Feitiços que tenham o portador como alvo custam 5 PM a menos (mín. 5). Cumulativo.",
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
    title: "Verdade",
    color: "#fde047",
    geometry: "octagon",
    summary: "+2 para examinar ou localizar o portador e em ataques e feitiços contra ele. Cumulativo.",
    glyph: [
      [[0, -0.76], [0, 0.76]],
      [[-0.76, 0], [0.76, 0]],
      [[-0.48, -0.48], [0.48, 0.48]],
      [[0.48, -0.48], [-0.48, 0.48]],
      [[0, -0.28], [0.28, 0], [0, 0.28], [-0.28, 0], [0, -0.28]],
    ],
  },
  symbol_weakness: {
    title: "Fraqueza",
    color: "#f87171",
    geometry: "triangle",
    summary: "O portador sofre +5 de dano do tipo escolhido.",
    options: DMG,
    glyph: [
      [[-0.3, -0.72], [0.02, -0.72], [-0.16, -0.08], [0.18, -0.08], [-0.2, 0.74]],
      [[0.16, -0.72], [0.44, -0.72], [0.3, -0.22], [0.52, -0.22], [0.1, 0.74]],
    ],
  },
};

export const CUSTOM_SYMBOL = {
  title: "Símbolo",
  color: "#cbd5e1",
  geometry: "pentagram",
  summary: "",
  glyph: [[[0, -0.72], [0.42, 0.58], [-0.68, -0.22], [0.68, -0.22], [-0.42, 0.58], [0, -0.72]]],
};

export const SYMBOL_ORDER = Object.keys(SYMBOLS).sort((a, b) => SYMBOLS[a].title.localeCompare(SYMBOLS[b].title, "pt-BR"));

export function symbolMeta(sym) {
  if (sym && SYMBOLS[sym.name]) return SYMBOLS[sym.name];
  return { ...CUSTOM_SYMBOL, title: sym?.customName || "Personalizado", summary: sym?.effect || "" };
}
