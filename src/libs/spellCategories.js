// Categorias de feitiço criadas pelo jogador: player.spellCategories = [{ id, name, spells }].
// Para quem lê ou edita feitiços elas aparecem como "classes" só de feitiços, no fim da lista;
// fora daqui não contam como classe (nível, PV, habilidades).

const toClass = (c) => ({ id: c.id, name: c.name, spells: c.spells || [], skills: [], lvl: 0, benefits: { spellClasses: ["default"] }, _category: true });
const fromClass = ({ id, name, spells }) => ({ id, name, spells: spells || [] });

/** Classes da ficha + categorias próprias, para listar feitiços. */
export const spellOwners = (player) => [...(player?.classes || []), ...(player?.spellCategories || []).map(toClass)];

/** Ficha com as categorias no meio das classes (só para o editor de feitiços). */
export const foldCategories = (player) => ({ ...player, classes: spellOwners(player) });

function unfold(player) {
  const classes = player.classes || [];
  const { spellCategories: _old, ...rest } = player;
  const own = classes.filter((c) => c._category).map(fromClass);
  return { ...rest, classes: classes.filter((c) => !c._category), ...(own.length || _old ? { spellCategories: own } : {}) };
}

/** setPlayer que entende a ficha de `foldCategories`. */
export const categorySetter = (setPlayer) => (next) =>
  setPlayer((prev) => {
    const before = foldCategories(prev);
    const after = typeof next === "function" ? next(before) : next;
    return after === before ? prev : unfold(after);
  });

/** Motivo para o nome não servir, ou "". `id`: categoria que está sendo renomeada. */
export function categoryNameError(player, name, t, id) {
  const n = name.trim().toLowerCase();
  if (!n) return "Dê um nome à categoria.";
  const taken = spellOwners(player).some((c) => !(c._category && c.id === id) && [c.name, t(c.name || "")].some((x) => String(x).toLowerCase() === n));
  return taken ? "Já existe uma classe ou categoria com esse nome." : "";
}

export const newCategory = (name) => ({ id: `cat-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, name: name.trim(), spells: [] });
