import { spellList } from "./classes";
import { spellDamage } from "./combat";
import { detectDamageTypes } from "./damageTypes";
import { npcSpells } from "./npcSpells";
import { t } from "../translation/translate";

/** De onde vêm os feitiços prontos para NPC (Livro Básico, p. 306: os da lista de NPC ou os de classe). */
export const SPELL_SOURCES = [
  ["npc", "NPC", "310 e 311"],
  ["Elementalist", "Elementalista", "188 e 189"],
  ["Entropist", "Entropista", "192 e 193"],
  ["Spiritist", "Espiritualista", "198 e 199"],
];

export const TYPE_SLOT = "**(escolha o tipo)**";
const STATUS_SLOT = /\*\*\(escolha (um|dois): ([^)]+)\)\*\*/;

const GAMBLE = `Role o dado atual de **Vontade** uma vez para cada 10 PM gastos (até 20) e escolha um dos resultados:

- **1:** você perde metade dos PV e metade dos PM atuais.
- **2 ou 3:** todos na cena, incluindo você, ficam **envenenados**.
- **4 a 6:** todos na cena, incluindo você, ficam **lentos**.
- **7 ou 8:** até três criaturas que você possa ver recuperam 50 PV e se curam de todas as condições.
- **9 ou mais:** as criaturas que você escolher, entre as que possa ver, sofrem 30 de dano. Role um d6 para o tipo: 1 ar, 2 raio, 3 trevas, 4 terra, 5 fogo, 6 veneno.`;

// O número escrito nestes não é dano em PV.
const NOT_DAMAGE = ["Drain Spirit"];

/** "RA + 15" do texto, sem o que não é dano em PV. */
const dealt = (s) => (NOT_DAMAGE.includes(s.key) ? undefined : spellDamage(s.effect, 0).damage);

const fromClass = (s) => {
  const gamble = s.spellType === "gamble";
  const effect = gamble ? GAMBLE : t(s.description, true);
  const x = { itemType: "spell", source: s.class, key: s.name, name: t(s.name, true), attr1: s.isOffensive ? s.attr1 : "insight", attr2: s.isOffensive ? s.attr2 : "will", type: s.isOffensive ? "offensive" : "", mp: s.mp, maxTargets: !gamble && s.maxTargets > 1 ? s.maxTargets : 0, target: t(s.targetDesc, true), duration: t(s.duration, true).replace("Instantâneo", "Instantânea"), effect, ...(gamble && { cost: "10 ou 20 PM" }) };
  const damage = dealt(x);
  return { ...x, damage, damagetype: damage == null ? "nodmg" : detectDamageTypes(effect)[0] || "physical" };
};
const fromNpc = (s) => {
  const x = { ...s, source: "npc", key: s.name, maxTargets: s.maxTargets > 1 ? s.maxTargets : 0 };
  const damage = dealt(x);
  return { ...x, damage, damagetype: damage == null ? "nodmg" : "physical", duration: s.duration.replace("Instantâneo", "Instantânea") };
};

/** Todos os feitiços prontos, em ordem alfabética, no formato da ficha do NPC mais `source`, `key`, `damage` (do texto) e `cost`. */
export const spellbook = [...npcSpells.map(fromNpc), ...spellList.map(fromClass)].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

/** "10 PM por alvo": em alvo especial o custo é um só. */
export const spellCostText = (s) => s.cost || `${s.mp} PM${s.maxTargets > 1 ? " por alvo" : ""}`;

/** O que o mestre escolhe ao pôr o feitiço no NPC: { type: bool, status: { count, list } | null }. */
export function spellChoices(s) {
  const m = String(s.effect).match(STATUS_SLOT);
  return { type: s.effect.includes(TYPE_SLOT), status: m ? { count: m[1] === "dois" ? 2 : 1, list: m[2].split(",").map((x) => x.trim()) } : null };
}

/** O feitiço com as escolhas escritas no texto. O que ficou sem escolher continua como está. */
export function chooseSpell(s, { type, typeName, status = [] }) {
  const { status: ask } = spellChoices(s);
  let effect = s.effect;
  if (type) effect = effect.replace(TYPE_SLOT, type === "physical" ? "**físico**" : `**de ${typeName}**`);
  if (ask && status.length === ask.count) effect = effect.replace(STATUS_SLOT, `**${status.join("** e **")}**`);
  return { ...s, effect, damagetype: type && s.damage != null ? type : s.damagetype };
}
