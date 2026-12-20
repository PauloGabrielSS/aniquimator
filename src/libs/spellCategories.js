// Categorias de feitiço criadas pelo jogador: player.spellCategories = [{ id, name, spells }].
// Para quem lê ou edita feitiços elas aparecem como "classes" só de feitiços, no fim da lista;
// fora daqui não contam como classe (nível, PV, habilidades).

const toClass = (c) => ({ id: c.id, name: c.name, spells: c.spells || [], skills: [], lvl: 0, benefits: { spellClasses: ["default"] }, _category: true, ...(c.spellsOrdered && { spellsOrdered: true }) });
const fromClass = ({ id, name, spells, spellsOrdered }) => ({ id, name, spells: spells || [], ...(spellsOrdered && { spellsOrdered }) });

/** Classes da ficha + categorias próprias, para listar feitiços. */
export const spellOwners = (player) => [...(player?.classes || []), ...(player?.spellCategories || []).map(toClass)];

/** Listas dentro de um feitiço de classe que também podem mudar de ordem. */
export const SPELL_PARTS = { symbols: "Símbolos", dances: "Danças", gifts: "Dons", therioforms: "Terioformas", vehicles: "Veículos", magiseeds: "Magissementes", keys: "Escalas", tones: "Tons" };

export const ownerKey = (c) => (c._category ? c.id : c.name);
/**
 * Classes e categorias na ordem escolhida em "Organizar" (`player.spellOrder`).
 * As novas ficam no fim. Serve só para mostrar: não muda a ordem das classes da ficha.
 */
export function orderByOwner(player, owners) {
  const order = player?.spellOrder;
  if (!order?.length) return owners;
  const at = (c) => (order.includes(ownerKey(c)) ? order.indexOf(ownerKey(c)) : order.length);
  return [...owners].sort((a, b) => at(a) - at(b));
}
/** Para as telas que mostram os feitiços. */
export const spellOwnersInOrder = (player) => orderByOwner(player, spellOwners(player));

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
