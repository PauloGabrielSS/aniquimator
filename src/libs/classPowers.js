// Poderes que a classe já traz com um painel próprio (Baralho do Carteador, Magicanto, Símbolos…).
// Quem aprende a habilidade não precisa criar o painel em Feitiços: ele aparece sozinho na ficha.
// Engenhocas, Arcanos e apostas ficam de fora, porque dependem de uma escolha que a ficha não adivinha.

const AUTO = {
  deck: ["Magic Cards", () => ({ spellName: "Ace of Cards Deck", suitConfiguration: { Air: "air", Earth: "earth", Fire: "fire", Ice: "ice" }, cardsInDeck: 30, hand: [], discardPile: [] })],
  magichant: ["Magichant", () => ({ keys: [], tones: [] })],
  symbol: ["Symbolism", () => ({ symbols: [] })],
  dance: ["Dance", () => ({ dances: [] })],
  gift: ["Psychic Gifts", () => ({ gifts: [], clock: 0 })],
  therioform: ["Theriomorphosis", () => ({ therioforms: [] })],
  "pilot-vehicle": ["Personal Vehicle", () => ({ vehicles: [] })],
  magiseed: ["Chloromancy", () => ({ magiseeds: [], currentMagiseed: null, growthClock: 0, gardenDescription: "" })],
  cooking: ["Cooking", () => ({ spellName: "Cookbook", cookbookEffects: [] })],
  invocation: ["Invocation", () => ({ spellName: "Invocation", invocations: [], activeWellsprings: [] })],
};

/** Painel novo e vazio de um tipo, ou nada quando o tipo não é desses. */
export const newPower = (type) => (AUTO[type] ? { spellType: type, showInPlayerSheet: true, ...AUTO[type][1]() } : null);

/** A habilidade que dá o painel foi aprendida? Classe sem essa habilidade (criada na mesa) vale por si. */
const learned = (cls, skillName) => {
  const skill = (cls.skills || []).find((s) => s.skillName === skillName);
  return skill ? Number(skill.currentLvl) > 0 : Number(cls.lvl) > 0;
};

/** A ficha com os painéis que faltavam. Devolve o mesmo objeto quando não falta nenhum. */
export function withClassPowers(player) {
  let changed = false;
  const classes = (player?.classes || []).map((cls) => {
    const missing = (cls.benefits?.spellClasses || []).filter((type) => AUTO[type] && learned(cls, AUTO[type][0]) && !(cls.spells || []).some((s) => s?.spellType === type));
    if (!missing.length) return cls;
    changed = true;
    return { ...cls, spells: [...(cls.spells || []), ...missing.map(newPower)] };
  });
  return changed ? { ...player, classes } : player;
}
