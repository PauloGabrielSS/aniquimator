import { GiAnvil, GiPentacle } from "react-icons/gi";
import { ClassIcon, classColor } from "./classIcons";
import { ritualDisciplines } from "./ritualDisciplines";
import { projectsAllowed } from "../components/player/equipment/EquipmentInventory";

// Abas que a ficha libera conforme o personagem ganha poderes (visual em abas, no PC). Cada uma tem a cor e,
// quando é de uma classe só, o símbolo da classe. Nas telas menores, tudo isso continua dentro de Feitiços.

const byClass = (name) => {
  const Icon = ({ className }) => <ClassIcon name={name} className={className} />;
  return { icon: Icon, color: classColor(name) };
};
const hasSpell = (...types) => (p) => (p.classes || []).some((c) => (c.spells || []).some((s) => s && types.includes(s.spellType) && s.showInPlayerSheet !== false));

export const UNLOCKED = [
  { key: "rituals", slug: "rituais", label: "Rituais", icon: GiPentacle, color: "#8257c9", on: (p) => ritualDisciplines(p).length > 0 },
  { key: "arcana", slug: "arcanos", label: "Arcanos", ...byClass("Arcanist"), on: hasSpell("arcanist", "arcanist-rework") },
  { key: "gadgets", slug: "engenhocas", label: "Engenhocas", ...byClass("Tinkerer"), on: hasSpell("tinkerer-alchemy", "tinkerer-infusion", "tinkerer-magitech") },
  { key: "projects", slug: "projetos", label: "Projetos", icon: GiAnvil, color: "#b0783a", on: (p) => projectsAllowed(p) || (p.projects || []).length > 0 },
  { key: "garden", slug: "jardim", label: "Jardim", ...byClass("Floralist"), on: hasSpell("magiseed") },
  { key: "deck", slug: "cartas", label: "Cartas", ...byClass("Ace of Cards"), on: hasSpell("deck") },
  { key: "symbols", slug: "simbolos", label: "Símbolos", ...byClass("Symbolist"), on: hasSpell("symbol") },
  { key: "dances", slug: "dancas", label: "Danças", ...byClass("Dancer"), on: hasSpell("dance") },
  { key: "chant", slug: "magicanto", label: "Magicanto", ...byClass("Chanter"), on: hasSpell("magichant") },
  { key: "cooking", slug: "cozinha", label: "Cozinha", ...byClass("Gourmet"), on: hasSpell("cooking") },
  { key: "invocations", slug: "invocacoes", label: "Invocações", ...byClass("Invoker"), on: hasSpell("invocation") },
  { key: "gifts", slug: "dons", label: "Dons", ...byClass("Esper"), on: hasSpell("gift") },
  { key: "therio", slug: "terioformas", label: "Terioformas", ...byClass("Mutant"), on: hasSpell("therioform") },
  { key: "stars", slug: "constelacoes", label: "Constelações", ...byClass("Astrologer"), on: (p) => (p.classes || []).some((c) => c.name === "Astrologer" && (c.skills || []).some((s) => /Constellation$/.test(s.skillName || "") && Number(s.currentLvl) > 0)) },
  { key: "vehicle", slug: "veiculo", label: "Veículo", ...byClass("Pilot"), on: (p) => (p.classes || []).some((c) => (c.spells || []).some((s) => s?.spellType === "pilot-vehicle" && s.showInPlayerSheet !== false && (s.vehicles || []).length > 0)) },
];

/** As abas liberadas da ficha, na ordem da lista. */
export const unlockedTabs = (player) => (player ? UNLOCKED.filter((o) => o.on(player)) : []);

const OWN = new Set(["arcanist", "arcanist-rework", "tinkerer-alchemy", "tinkerer-infusion", "tinkerer-magitech", "magiseed", "deck", "symbol", "dance", "magichant", "cooking", "invocation", "gift", "therioform", "pilot-vehicle"]);
/** Sobra algo para a aba Feitiços, fora do que tem aba própria? */
export const hasPlainSpells = (player) => (player?.classes || []).some((c) => (c.spells || []).some((s) => s && !OWN.has(s.spellType)));
