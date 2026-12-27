import { useSyncExternalStore } from "react";
import { Atom, Bird, Bot, Bug, Castle, Cat, Cog, Crown, Dna, Dog, Droplet, Eye, Feather, Fish, Flame, Gem, Ghost, Leaf, Moon, Mountain, PawPrint, Rabbit, Shell, Skull, Snail, Snowflake, Sprout, Sun, Swords, Tornado, Turtle, User, VenetianMask, Wand2, Zap } from "lucide-react";

/** As espécies das regras, com ícone e um resumo próprio do que dão. As chaves seguem as do projeto original. */
export const SPECIES_INFO = [
  { id: "Beast", icon: PawPrint, note: "Animais e feras. Sem afinidades grátis." },
  { id: "Construct", icon: Cog, note: "Imune a veneno e a envenenado, resistente a terra." },
  { id: "Demon", icon: Flame, note: "Resistente a dois tipos de dano à escolha." },
  { id: "Elemental", icon: Tornado, note: "Imune a veneno, a envenenado e a mais um tipo à escolha." },
  { id: "Monster", icon: Eye, note: "Criaturas estranhas e aberrações. Sem afinidades grátis." },
  { id: "Plant", icon: Sprout, note: "Vulnerável a ar, raio, fogo ou gelo (à escolha)." },
  { id: "Undead", icon: Skull, note: "Imune a trevas e veneno, vulnerável a luz." },
  { id: "Humanoid", icon: User, note: "Pessoas e povos. Sem afinidades grátis." },
  { id: "Variant Humanoid", icon: VenetianMask, note: "Humanoide com um traço incomum. Sem afinidades grátis." },
];
export const SPECIES_IDS = SPECIES_INFO.map((s) => s.id);

/** Ícones para espécies criadas pelo mestre (guardados pelo nome). */
export const CUSTOM_ICONS = { Ghost, Bird, Fish, Snail, Rabbit, Cat, Dog, Turtle, Shell, Bug, Feather, Dna, Gem, Crown, Moon, Sun, Mountain, Droplet, Zap, Snowflake, Leaf, Castle, Atom, Bot, Swords, Wand2, Skull, Flame, PawPrint, Eye };

const infoOf = (id) => SPECIES_INFO.find((s) => s.id === id) || SPECIES_INFO[0];
/** Nome e ícone que aparecem para o NPC: a espécie criada (extra.speciesName) ou a das regras. */
export function speciesView(npc, t = (x) => x) {
  const base = infoOf(npc?.species || "Beast");
  const name = String(npc?.extra?.speciesName || "").trim();
  return { name: name || t(base.id), icon: (name && CUSTOM_ICONS[npc.extra.speciesIcon]) || base.icon, base: base.id, custom: !!name };
}

// Espécies criadas ficam salvas no aparelho do mestre: { name, icon, base }.
const KEY = "aniq.customSpecies";
const clean = (list) =>
  (Array.isArray(list) ? list : [])
    .map((s) => ({ name: String(s?.name || "").trim().slice(0, 40), icon: CUSTOM_ICONS[s?.icon] ? s.icon : "Ghost", base: SPECIES_IDS.includes(s?.base) ? s.base : "Monster" }))
    .filter((s) => s.name)
    .slice(0, 40);
let list = (() => {
  try {
    return clean(JSON.parse(localStorage.getItem(KEY) || "[]"));
  } catch {
    return [];
  }
})();
const subs = new Set();
const save = (next) => {
  list = clean(next);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* sem armazenamento: vale só nesta sessão */
  }
  subs.forEach((f) => f());
};
export const useCustomSpecies = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => list);
export const addCustomSpecies = (s) => save([...list.filter((x) => x.name.toLowerCase() !== String(s.name).trim().toLowerCase()), s]);
export const removeCustomSpecies = (name) => save(list.filter((x) => x.name !== name));
