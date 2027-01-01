// Feitiços, danças, símbolos, magissementes e poderes que dão Resistência
// (e, nas danças, trocam o tipo do dano). Só o que vale para o próprio personagem.
import { damageType } from "./damageTypes";

const COND = { slow: "Lento", dazed: "Atordoado", weak: "Fraco", shaken: "Abalado", enraged: "Furioso", poisoned: "Envenenado" };
const label = (k) => COND[k] || damageType(k)?.label || k;

/** Feitiços em que se escolhe um tipo. O título do efeito vira "Nome (Fogo)". */
const SPELLS = [
  { names: ["Elemental Shroud", "Mortalha Elemental"], types: ["wind", "bolt", "earth", "fire", "ice"] },
  { names: ["Spirit Bastion", "Bastião Espiritual"], types: ["light", "dark", "poison"] },
  { names: ["Shell", "Concha"], fixed: ["physical"] },
  // Armas encantadas: o dano da arma vira deste tipo. Reforçar: imunidade a uma condição.
  { names: ["Elemental Weapon", "Arma Elemental"], types: ["wind", "bolt", "earth", "fire", "ice"], kind: "weapon" },
  { names: ["Dark Weapon", "Arma das Trevas", "Arma Sombria"], fixed: ["dark"], kind: "weapon" },
  { names: ["Soul Weapon", "Arma Espiritual"], fixed: ["light"], kind: "weapon" },
  { names: ["Reinforce", "Reforçar"], types: Object.keys(COND), kind: "imm" },
];
const DANCES = { dance_angel: "light", dance_bat: "dark", dance_golem: "bolt", dance_griffin: "wind", dance_myrmidon: "earth", dance_phoenix: "fire", dance_yeti: "ice" };
const DANCE_NAMES = { dance_angel: "Dança do Anjo", dance_bat: "Dança do Morcego", dance_golem: "Dança do Golem", dance_griffin: "Dança do Grifo", dance_myrmidon: "Dança do Mirmidão", dance_phoenix: "Dança da Fênix", dance_yeti: "Dança do Ieti" };
const SEEDS = {
  magiseed_arctic_narcissus: ["earth", "ice"],
  magiseed_desert_dahlia: ["wind", "fire"],
  magiseed_horned_hawthorn: ["dark", "poison"],
  magiseed_silver_strelitzia: ["bolt", "light"],
  magiseed_wardwattle: ["physical"],
};
/** Mesma ordem das opções do Símbolo de Proteção (symbolSigils.js). */
const SYMBOL_TYPES = ["wind", "fire", "ice", "light", "bolt", "earth", "dark", "poison"];

/** Danças em que se escolhe entre Resistência e tipo do dano: { id, options }. A escolha fica em `player.passiveChoice[id]`. */
export const danceChoice = (name) =>
  DANCES[name] ? { id: `rs:${name}`, options: [{ v: "rs", label: `Resistência a ${label(DANCES[name])}` }, { v: "type", label: `Dano vira ${label(DANCES[name])}` }] } : null;
export const spellChoice = (name) => SPELLS.find((s) => s.types && s.names.includes(name)) || null;
export const choiceLabel = label;
/** O que a escolha decide, para o rótulo dos botões. */
export const choiceAsk = (spell) => ({ weapon: "Dano da arma vira:", imm: "Imunidade a:" })[spell?.kind] || "Resistência a:";
/** O efeito muda afinidade, tipo de dano ou imunidade só pelo título? */
export const isChoiceEffect = (e) => !!readTitle(e?.title);
export const choiceTitle = (name, type) => `${name} (${label(type)})`;

/** "Mortalha Elemental (Fogo)" → o feitiço e o tipo. */
function readTitle(title) {
  const m = /^(.*?)(?: \(([^()]+)\))?$/.exec(String(title || ""));
  const spell = SPELLS.find((s) => s.names.includes(m?.[1]));
  if (!spell) return null;
  const type = spell.types?.find((k) => label(k) === m[2]);
  return { spell, name: m[1], type };
}

/**
 * Lista do que está valendo: { id, from, rs?: [tipos], type?: tipo de dano,
 * weapon?: tipo do dano da arma encantada, imm?: [condições],
 * choice?: { value, options: [{ v, label }] } }. `received` são os efeitos
 * que a mesa aplicou neste personagem.
 */
export function resistSources(player, received = []) {
  const out = [];
  const picked = player?.passiveChoice || {};
  const typeOptions = (keys) => keys.map((v) => ({ v, label: label(v) }));

  [...(player?.selfEffects || []), ...received].forEach((e) => {
    const hit = readTitle(e.title);
    if (!hit) return;
    const gives = (list) => (hit.spell.kind === "weapon" ? { weapon: list[0] } : hit.spell.kind === "imm" ? { imm: list } : { rs: list });
    if (hit.spell.fixed) return out.push({ id: `rs:${hit.name}`, from: hit.name, ...gives(hit.spell.fixed) });
    // O tipo veio no título (escolhido ao lançar) ou se escolhe no cartão.
    const value = hit.type || picked[`rs:${hit.name}`] || "";
    out.push({ id: `rs:${hit.name}`, from: hit.name, ...gives(value ? [value] : []), choice: hit.type ? null : { value, options: typeOptions(hit.spell.types) } });
  });

  (player?.classes || []).forEach((c) =>
    (c.spells || []).forEach((s) => {
      if (!s) return;
      const dance = s.activeDance?.name;
      if (DANCES[dance]) {
        const { id, options } = danceChoice(dance);
        const value = picked[id] || "";
        const type = DANCES[dance];
        out.push({
          id, from: DANCE_NAMES[dance],
          rs: value === "rs" ? [type] : [],
          type: value === "type" ? type : undefined,
          choice: { value, options },
        });
      }
      if (s.spellType === "symbol" && Array.isArray(s.active))
        s.active
          .filter((a) => a?.how === "self" && a.name === "symbol_protection" && SYMBOL_TYPES[a.choice])
          .forEach((a) => out.push({ id: `rs:symbol-${a.id}`, from: "Símbolo da Proteção", rs: [SYMBOL_TYPES[a.choice]] }));
      const seed = s.spellType === "magiseed" && s.showInPlayerSheet !== false && s.currentMagiseed?.name;
      if (SEEDS[seed]) out.push({ id: `rs:${seed}`, from: "Magissemente plantada", rs: SEEDS[seed] });
    })
  );
  return out;
}
