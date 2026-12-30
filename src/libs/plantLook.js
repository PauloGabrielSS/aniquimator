// Aparência de cada magissemente no jardim, seguindo a descrição da planta.
// Os desenhos (pétalas, folhas, miolos, chão, ar) ficam em
// components/player/spells/GardenPlant.jsx; aqui só se escolhe e colore.
//
// petals: camadas de trás para a frente [quantas, formato, cor, tamanho, { arc, angles, turn, mark }]
//   arc: abertura em graus (flor vista de lado); angles: ângulos à mão; mark: cor da listra
// core: [tipo, cor, cor 2]   leaf: [formato, cor]   stem: [cor, grossura]
// tops: altura da ponta por seção   side: flores menores [x, y, tamanho] a partir da ponta
// berries: [cor, [x, y]…]   thorns: espinhos no caule   ground: chão   air: o que flutua na flor aberta
const GREEN = "#4fae53";
const WOOD = "#7c5a3c";

const SPECIES = {
  // Resiste no gelo: folhas em lâmina saindo da neve e a trombeta amarela.
  magiseed_arctic_narcissus: { petals: [[6, "point", "#eff6ff", 1]], core: ["trumpet", "#fbbf24", "#d97706"], leaf: ["blade", "#5fa88a"], ground: "snow", air: "snow", glow: "#93c5fd" },
  // Vulcão em erupção: camadas do vermelho ao amarelo sobre lava.
  magiseed_blazing_chrysanthemum: { petals: [[18, "thin", "#dc2626", 1.12], [16, "thin", "#f97316", 0.88, { turn: 10 }], [12, "thin", "#fde047", 0.58]], core: ["dot", "#fef9c3"], leaf: ["lobed", "#5d7f35"], ground: "lava", air: "ember", glow: "#f97316" },
  magiseed_desert_dahlia: { petals: [[12, "spoon", "#be4b62", 1.05], [12, "spoon", "#e8798a", 0.8, { turn: 15 }], [8, "spoon", "#fbb6a6", 0.52]], core: ["dot", "#b45309"], leaf: ["fleshy", "#8aa06a"], ground: "sand", air: "dust" },
  // Arvorezinha: quem floresce são as folhas em leque.
  magiseed_golden_ginkgo: { petals: [[9, "ginkgo", "#eab308", 1.1], [6, "ginkgo", "#facc15", 0.72, { turn: 30 }]], core: ["none"], leaf: ["fan", "#eab308"], stem: [WOOD, 5], side: [[-24, 14, 0.5], [25, 20, 0.5]], air: "leaf", glow: "#facc15" },
  // Espiga de flores pálidas ao lado da lápide.
  magiseed_grave_asphodel: { petals: [[6, "thin", "#e2e8f0", 0.62, { mark: "#7c3aed" }]], core: ["stamens", "#7c3aed"], leaf: ["blade", "#6b8f7b"], tops: [86, 62, 40, 24], side: [[-13, 13, 0.85], [13, 19, 0.85], [-14, 29, 0.75], [13, 36, 0.65]], ground: "grave", air: "wisp", glow: "#a78bfa" },
  // Três pétalas em pé e três caídas.
  magiseed_hermit_iris: { petals: [[0, "fall", "#5b4bc4", 1.05, { angles: [-118, 118, 180], mark: "#facc15" }], [0, "round", "#8f80ea", 1, { angles: [-30, 30, 0] }]], core: ["dot", "#facc15"], leaf: ["blade", "#4c9a6a"], ground: "moss", air: "rune", glow: "#8f80ea" },
  // Folhas em gancho, sinos roxos e as bagas venenosas.
  magiseed_hookleaf_nightshade: { petals: [[5, "point", "#7c3aed", 0.8]], core: ["cone", "#fde047"], leaf: ["hook", "#3f7a4a"], side: [[-21, 20, 0.6], [21, 27, 0.6]], berries: ["#4c1d95", [-13, 36], [-19, 41], [15, 43], [9, 47]], ground: "dark", air: "poison", glow: "#7c3aed" },
  // Galhos de madeira curvados como chifres, espinhos, florzinhas e frutos vermelhos.
  magiseed_horned_hawthorn: { petals: [[5, "round", "#fff1f2", 0.6]], core: ["stamens", "#e11d48"], leaf: ["lobed", "#4d8b45"], stem: [WOOD, 4.6], horns: WOOD, thorns: "#4a3423", side: [[-18, 12, 0.85], [18, 14, 0.85]], berries: ["#dc2626", [-11, 27], [-16, 32], [12, 30], [17, 36]], air: "petal", glow: "#fecdd3" },
  // Floresce à noite, em taça, num galho lenhoso, com a lua atrás.
  magiseed_lunar_magnolia: { petals: [[5, "cup", "#c4b5fd", 1.1, { arc: 130 }], [4, "cup", "#f3e8ff", 1, { arc: 70 }]], core: ["none"], leaf: ["oval", "#54806b"], stem: ["#6b5566", 4.4], side: [[23, 24, 0.5]], ground: "night", back: "moon", air: "star", glow: "#c4b5fd" },
  // Boia na água, com folhas redondas.
  magiseed_ocean_lotus: { petals: [[7, "cup", "#0ea5e9", 1.15, { arc: 170 }], [6, "cup", "#7dd3fc", 1, { arc: 110 }], [3, "cup", "#e0f2fe", 0.85, { arc: 44 }]], core: ["none"], leaf: ["pad", "#3fa37c"], tops: [104, 100, 95, 92], ground: "water", air: "bubble", glow: "#38bdf8" },
  magiseed_pilgrim_gazalia: { petals: [[14, "point", "#fb923c", 1, { mark: "#9a3412" }], [10, "point", "#fcd34d", 0.66, { turn: 12 }]], core: ["eye", "#78350f", "#fde047"], leaf: ["needle", "#7a9a58"], side: [[-22, 30, 0.45]], ground: "sand", air: "gold", glow: "#fbbf24" },
  // Bola de sementes que o vento leva.
  magiseed_prancing_dandelion: { petals: [[18, "seed", "#f8fafc", 1.05], [12, "seed", "#e2e8f0", 0.72, { turn: 15 }]], core: ["dot", "#a8a29e"], leaf: ["tooth", "#58a64a"], low: true, air: "seed", glow: "#e2e8f0", bud: "#facc15" },
  // Coroa de brácteas em volta da cúpula.
  magiseed_regal_protea: { petals: [[9, "cup", "#be185d", 1.15, { arc: 190 }], [8, "cup", "#ec4899", 0.98, { arc: 140 }]], core: ["dome", "#fbcfe8", "#be185d"], leaf: ["fleshy", "#6f9a6b"], stem: ["#8a5a4a", 4.6], ground: "clay", air: "gold", glow: "#f9a8d4" },
  magiseed_remedy_lily: { petals: [[6, "lily", "#fdf2f8", 1.12, { mark: "#34d399" }]], core: ["stamens", "#d97706", "long"], leaf: ["needle", "#3fae7a"], side: [[-22, 24, 0.5]], ground: "moss", air: "heal", glow: "#34d399" },
  // Pétalas serrilhadas em espiral e caule cheio de espinhos.
  magiseed_serrated_rose: { petals: [[7, "jag", "#9f1239", 1.05], [6, "jag", "#e11d48", 0.82, { turn: 25 }], [5, "jag", "#fb4a6b", 0.56]], core: ["spiral", "#9f1239"], leaf: ["serrate", "#35763f"], stem: ["#3f7a3a", 3.8], thorns: "#7f1d1d", air: "petal", glow: "#e11d48" },
  // Ave-do-paraíso de prata, com a língua azul.
  magiseed_silver_strelitzia: { petals: [[0, "point", "#38bdf8", 1, { angles: [62] }], [0, "point", "#cbd5e1", 1.15, { angles: [-34, 34, 0], mark: "#64748b" }]], core: ["beak", "#64748b", "#38bdf8"], leaf: ["paddle", "#4f8f7d"], air: "spark", glow: "#cbd5e1" },
  magiseed_star_peony: { petals: [[9, "frill", "#db4b93", 1.08], [9, "frill", "#f472b6", 0.86, { turn: 20 }], [7, "frill", "#fbcfe8", 0.6]], core: ["star", "#fde68a"], leaf: ["lobed", "#4d9155"], ground: "night", air: "star", glow: "#f472b6" },
  // Três sépalas, duas pétalas largas e o labelo, tudo listrado.
  magiseed_striped_orchid: { petals: [[0, "point", "#e879f9", 0.95, { angles: [-140, 140, 0], mark: "#86198f" }], [0, "wide", "#d946ef", 1, { angles: [-74, 74], mark: "#701a75" }]], core: ["lip", "#fef08a", "#a21caf"], leaf: ["fleshy", "#3f8f5c"], low: true, side: [[-20, 25, 0.6], [20, 35, 0.5]], ground: "moss", air: "poison", glow: "#e879f9" },
  // Emaranhado de galhos espinhosos com pompons.
  magiseed_wardwattle: { petals: [[16, "thin", "#a3e635", 0.5], [12, "thin", "#fde047", 0.36]], core: ["dot", "#facc15"], leaf: ["needle", "#4d7c0f"], stem: ["#5b4a2a", 5], tangle: "#6b5730", thorns: "#3f2f14", side: [[-22, 12, 0.95], [22, 16, 0.95], [-27, 35, 0.75], [27, 39, 0.75]], ground: "dark", air: "poison", glow: "#a3e635" },
  // Flores amarelas de pétalas franjadas e cheiro forte.
  magiseed_wrathful_carnation: { petals: [[9, "fringe", "#eab308", 1.02], [8, "fringe", "#facc15", 0.82, { turn: 20 }], [6, "fringe", "#fef08a", 0.56]], core: ["dot", "#dc2626"], leaf: ["needle", "#7fa08a"], side: [[21, 28, 0.5]], air: "anger", glow: "#facc15" },
};

// Magissementes próprias: o nome escolhido pela pessoa dá a pista.
const EXTRA = {
  sunflower: { petals: [[18, "point", "#eab308", 1.08], [16, "point", "#facc15", 0.9, { turn: 11 }]], core: ["eye", "#5b3716", "#8b5a2b"], leaf: ["lobed", GREEN], stem: ["#4d9142", 4.4], air: "gold", glow: "#facc15" },
  tulip: { petals: [[4, "cup", "#be123c", 1.1, { arc: 62 }], [3, "cup", "#fb7185", 1, { arc: 34 }]], core: ["none"], leaf: ["blade", GREEN], air: "pollen" },
  cactus: { petals: [[12, "point", "#f472b6", 0.7]], core: ["dot", "#fde047"], leaf: ["fleshy", "#4f9a5f"], stem: ["#4f9a5f", 13], thorns: "#f5f5f4", ground: "sand", air: "dust" },
};
const WORDS = [
  [/girassol/, "sunflower"], [/tulipa/, "tulip"], [/c[aá]cto/, "cactus"],
  [/narciso/, "arctic_narcissus"], [/cris[aâ]ntemo/, "blazing_chrysanthemum"], [/d[aá]lia/, "desert_dahlia"], [/ginkgo/, "golden_ginkgo"],
  [/asf[oó]delo/, "grave_asphodel"], [/[ií]ris\b/, "hermit_iris"], [/beladona|sombra/, "hookleaf_nightshade"], [/espinheiro/, "horned_hawthorn"],
  [/magn[oó]lia|lua|lunar/, "lunar_magnolia"], [/l[oó]tus|vit[oó]ria/, "ocean_lotus"], [/gaz[aâ]nia|gazalia/, "pilgrim_gazalia"], [/dente-de-le[aã]o/, "prancing_dandelion"],
  [/pr[oó]tea/, "regal_protea"], [/l[ií]rio/, "remedy_lily"], [/\brosas?\b|roseira/, "serrated_rose"], [/estrel[ií]cia/, "silver_strelitzia"],
  [/pe[oô]nia/, "star_peony"], [/orqu[ií]dea/, "striped_orchid"], [/muralha|espinho|ac[aá]cia/, "wardwattle"], [/cravo/, "wrathful_carnation"],
];

/** Sem pista no nome: uma margarida com cor própria, sempre a mesma para o mesmo nome. */
function daisy(name) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
  return { petals: [[12, "round", `hsl(${h} 70% 62%)`, 1], [8, "round", `hsl(${(h + 25) % 360} 80% 78%)`, 0.62, { turn: 22 }]], core: ["dot", "#fde047"], leaf: ["oval", GREEN], air: "pollen" };
}

export function plantLook(seed) {
  const custom = String(seed?.customName || "").toLowerCase();
  let look = SPECIES[seed?.name];
  if (!look) {
    const key = /margarida/.test(custom) ? null : WORDS.find(([re]) => re.test(custom))?.[1];
    look = EXTRA[key] || SPECIES[`magiseed_${key}`] || daisy(custom);
  }
  return { stem: ["#3f9142", 3.4], tops: [86, 66, 46, 36], side: [], ground: "soil", glow: look.petals[0][2], ...look };
}

// Cor do vaso de cada planta: a da flor, fechada para o desenho branco aparecer (as brancas usam a do detalhe).
const POTS = {
  arctic_narcissus: "#3a78a8", blazing_chrysanthemum: "#c2410c", desert_dahlia: "#a83c52", golden_ginkgo: "#967200",
  grave_asphodel: "#5b4a8a", hermit_iris: "#5145b0", hookleaf_nightshade: "#5b21a6", horned_hawthorn: "#a3213f",
  lunar_magnolia: "#7a63b8", ocean_lotus: "#0a74a6", pilgrim_gazalia: "#b85a14", prancing_dandelion: "#5f7a52",
  regal_protea: "#a8165a", remedy_lily: "#1f8060", serrated_rose: "#8f1536", silver_strelitzia: "#4a6478",
  star_peony: "#b53a7c", striped_orchid: "#a02aae", wardwattle: "#587a12", wrathful_carnation: "#8f6a00",
};
export function potColor(seed) {
  const own = POTS[String(seed?.name || "").replace("magiseed_", "")];
  if (own) return own;
  // Própria: a cor da planta desenhada no jardim; sem nome ainda, barro.
  return seed?.customName ? `color-mix(in oklab, ${plantLook(seed).petals[0][2]} 72%, black)` : "#a3522c";
}
