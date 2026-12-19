// Aparência das magissementes no jardim: cor, miolo e formato das pétalas.
// [pétalas, formato, cor, miolo]; formatos em components/player/spells/GardenPlant.jsx.
const LOOK = {
  magiseed_arctic_narcissus: [6, "point", "#dbeafe", "#fbbf24"],
  magiseed_blazing_chrysanthemum: [16, "thin", "#f97316", "#fde047"],
  magiseed_desert_dahlia: [14, "round", "#e8798a", "#b45309"],
  magiseed_golden_ginkgo: [7, "fan", "#eab308", "#a16207"],
  magiseed_grave_asphodel: [6, "thin", "#cbd5e1", "#7c3aed"],
  magiseed_hermit_iris: [6, "fan", "#7c6bdc", "#facc15"],
  magiseed_hookleaf_nightshade: [5, "point", "#6d28d9", "#fde047"],
  magiseed_horned_hawthorn: [5, "round", "#fecdd3", "#dc2626"],
  magiseed_lunar_magnolia: [8, "round", "#e9d5ff", "#a78bfa"],
  magiseed_ocean_lotus: [12, "point", "#38bdf8", "#fef08a"],
  magiseed_pilgrim_gazalia: [12, "point", "#fb923c", "#78350f"],
  magiseed_prancing_dandelion: [20, "thin", "#f8fafc", "#a3a3a3"],
  magiseed_regal_protea: [14, "point", "#db2777", "#fbcfe8"],
  magiseed_remedy_lily: [6, "point", "#fdf2f8", "#34d399"],
  magiseed_serrated_rose: [9, "round", "#e11d48", "#881337"],
  magiseed_silver_strelitzia: [5, "point", "#94a3b8", "#38bdf8"],
  magiseed_star_peony: [12, "round", "#f472b6", "#fde68a"],
  magiseed_striped_orchid: [5, "fan", "#c026d3", "#fef9c3"],
  magiseed_wardwattle: [8, "thin", "#84cc16", "#4d7c0f"],
  magiseed_wrathful_carnation: [12, "fan", "#dc2626", "#7f1d1d"],
};

export function plantLook(name) {
  const [petals, shape, color, core] = LOOK[name] || [8, "round", "#10b981", "#fde047"];
  return { petals, shape, color, core };
}
