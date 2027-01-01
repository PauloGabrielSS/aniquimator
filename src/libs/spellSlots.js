// Quantos feitiços a ficha ainda pode aprender em cada classe, pelo nível da habilidade de magia.
const SLOTS = {
  "Elemental Magic": (sl) => sl,
  "Entropic Magic": (sl) => sl,
  "Spiritual Magic": (sl) => sl,
  // O Quimerista guarda até NP + 2 feitiços, aprendidos com as criaturas.
  "Spell Mimic": (sl) => sl + 2,
};

/** Classes com feitiço por aprender: `[{ name, left }]`. */
export function spellSlots(player) {
  const out = [];
  for (const cls of player?.classes || []) {
    const types = cls.benefits?.spellClasses || [];
    if (!types.includes("default")) continue;
    const allowed = (cls.skills || []).reduce((n, s) => (SLOTS[s.skillName] && Number(s.currentLvl) > 0 ? n + SLOTS[s.skillName](Number(s.currentLvl)) : n), 0);
    // A Aposta do Entropista conta como um dos feitiços dele.
    const used = (cls.spells || []).filter((s) => s && (s.spellType === "default" || s.spellType === "gamble")).length;
    if (allowed > used) out.push({ name: cls.name, left: allowed - used });
  }
  return out;
}
