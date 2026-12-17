// Projetos e fabricação. Livro Básico, p. 134-139; Atlas: Fantasia Natural, p. 74-77.
// Resumos próprios.
//
// player.projects = [{ id, name, description, power, area, use, flaw, flawText,
//   ingredient, hasIngredient, cost, need, progress, stored }]

export const POWERS = {
  minor: { name: "Menor", cost: 100, can: "Iluminar, levar gente ou carga por terra ou água, dar uma pequena proteção.", dmg: null, heal: null, guard: "1 Resistência (só consumível)" },
  medium: { name: "Média", cost: 200, can: "Andar debaixo d'água, suprimir um efeito mágico, falar ou emitir sons, fazer uma tarefa por você, dar energia por pouco tempo.", dmg: "weak", heal: "strong", guard: "1 Resistência" },
  major: { name: "Maior", cost: 400, can: "Voar, mudar uma área por pouco tempo, cancelar um feitiço, ter inteligência simples, lutar ao seu lado, prender um alvo.", dmg: "strong", heal: "intense", guard: "1 Imunidade ou 2 Resistências" },
  extreme: { name: "Extrema", cost: 800, can: "Mudar uma área por muito tempo, conter um demônio, evitar uma catástrofe, ter personalidade completa.", dmg: "intense", heal: "intense20", guard: "2 Imunidades ou 3 Resistências" },
};
export const AREAS = {
  individual: { name: "Individual", mult: 1, ex: "uma pessoa, uma porta, uma arma" },
  small: { name: "Pequena", mult: 2, ex: "um grupo, uma criatura grande, uma cabana" },
  large: { name: "Grande", mult: 3, ex: "uma multidão, uma casa, uma aeronave" },
  huge: { name: "Enorme", mult: 4, ex: "uma fortaleza, um lago, uma aldeia" },
};
export const USES = {
  consumable: { name: "Consumível", mult: 1, ex: "funciona uma vez" },
  permanent: { name: "Permanente", mult: 5, ex: "funciona sempre" },
};

const TIERS = { weak: [10, 20, 30], strong: [30, 40, 50], intense: [40, 60, 80] };
/** Dano (ou cura) fraco, forte ou intenso para o nível. Livro Básico, p. 93. */
export function tierValue(tier, lvl) {
  const i = lvl >= 40 ? 2 : lvl >= 20 ? 1 : 0;
  return tier === "intense20" ? TIERS.intense[i] + 20 : TIERS[tier][i];
}

export function projectCost({ power, area, use, flaw }) {
  return POWERS[power].cost * AREAS[area].mult * USES[use].mult * (flaw ? 0.75 : 1);
}
export const projectNeed = (cost) => Math.max(1, Math.floor(cost / 100));
/** Progresso por dia: PJs + PJs inventores + NP em Visionário + ajudantes. */
export const dailyProgress = ({ pcs = 0, tinkerers = 0, visionary = 0, helpers = 0 }) => pcs + Math.min(pcs, tinkerers) + visionary + helpers;
export const needsIngredient = (p) => p.power !== "minor";

export const PROJECT_EXAMPLES = [
  { name: "Grande aeronave", description: "Leva até cinquenta pessoas. Armas e barreiras são projetos à parte.", power: "major", area: "large", use: "permanent" },
  { name: "Golem atirador", description: "Arma flutuante que age no fim do seu turno e causa dano físico fraco a um alvo.", power: "major", area: "individual", use: "permanent", flaw: true, flawText: "Faz muito barulho e pode parar com uma oportunidade." },
  { name: "Botas magnéticas", description: "Andam com segurança por superfícies de metal, até nas paredes e no teto.", power: "medium", area: "individual", use: "permanent" },
  { name: "Espinho neutralizador", description: "Fincado no chão, impede feitiços e rituais até o fim da cena ou até ser destruído.", power: "major", area: "small", use: "consumable", flaw: true, flawText: "Afeta aliados também." },
  { name: "Pó-de-pureza", description: "Até o fim da cena, os aliados próximos têm Resistência a trevas e veneno.", power: "medium", area: "small", use: "consumable" },
  { name: "Óleo piromático", description: "Um frasco que explode em chamas: dano fraco de fogo numa área grande.", power: "medium", area: "large", use: "consumable" },
];

/** Materiais do inventário (itens marcados como material e com valor). */
export const playerMaterials = (player) => (player?.items || []).map((it, index) => ({ it, index })).filter(({ it }) => it.material && Number(it.cost) > 0);
/** Tira do inventário uma quantidade de cada material: { [índice]: n }. */
export function consumeMaterials(items, use) {
  return (items || []).map((it, i) => (use[i] ? { ...it, quantity: (Number(it.quantity) || 1) - use[i] } : it)).filter((it, i) => !use[i] || it.quantity > 0);
}
export const materialsValue = (player, use) => Object.entries(use).reduce((n, [i, q]) => n + (Number(player.items?.[i]?.cost) || 0) * q, 0);
/** Custo máximo de um item fabricado: 60 × nível. */
export const craftLimit = (lvl) => 60 * (Number(lvl) || 0);
