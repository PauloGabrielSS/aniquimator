// Forma ativa e bônus de defesa das armas personalizadas (Atlas, "Armas
// personalizadas"). Fica separado para a ficha e o equipamento usarem a mesma
// conta sem importar um ao outro.

const DEF_BOOST = "weapon_customization_defenseboost";
const MDEF_BOOST = "weapon_customization_magicdefenseboost";
const TRANSFORMING = "weapon_customization_transforming";
const has = (list, name) => (list || []).some((c) => c?.name === name);
const num = (v) => parseInt(v || 0, 10) || 0;

/** A arma mutável está na segunda forma? */
export const isSecondaryForm = (w) => w?.activeForm === "secondary" && has(w.customizations, TRANSFORMING);

/**
 * Bônus de defesa da forma ativa: +2 por personalização, mais os modificadores
 * extras. `shield`: Aumento na Defesa conta como escudo para os poderes.
 */
export function customDefense(w) {
  const second = isSecondaryForm(w);
  const list = second ? w.secondCurrentCustomizations : w.customizations;
  const shield = has(list, DEF_BOOST);
  return {
    def: (shield ? 2 : 0) + num(second ? w.secondDefModifier : w.defModifier),
    mdef: (has(list, MDEF_BOOST) ? 2 : 0) + num(second ? w.secondMDefModifier : w.mDefModifier),
    shield,
  };
}

/**
 * Evolução: a arma vira outra (`evolution`, montada no editor) e guarda a anterior em
 * `evolvedFrom` para voltar. O que se editou na forma evoluída não se perde ao voltar.
 */
export function evolveCustom(w) {
  if (!w?.evolution) return w;
  const { evolution, evolvedFrom: _old, ...before } = w;
  return { ...evolution, isEquipped: !!w.isEquipped, evolvedFrom: { ...before, evolution } };
}
export function unevolveCustom(w) {
  if (!w?.evolvedFrom) return w;
  const { evolvedFrom, isEquipped, evolution: next, ...now } = w;
  // A forma atual (com o que foi editado nela) volta a ser a evolução; a evolução dela continua guardada.
  return { ...evolvedFrom, isEquipped: !!isEquipped, evolution: { ...now, ...(next ? { evolution: next } : {}) } };
}

/** Feitiços de uma forma da arma (fichas antigas tinham um só, em `spell` / `secondSpell`). */
export function spellsOf(item, second) {
  const list = second ? item?.secondSpells : item?.spells;
  if (Array.isArray(list)) return list;
  const one = second ? item?.secondSpell : item?.spell;
  return one ? [one] : [];
}

/** Custo para entrar na segunda forma: `formCost` = { amount, kind: "mp" | "hp" | "ip" | "fabula" }. */
export const FORM_COST_LABEL = { mp: "PM", hp: "PV", ip: "PI", fabula: "Ponto(s) de Fabula" };
export function formCostOf(item) {
  const amount = Number(item?.formCost?.amount) || 0;
  return amount > 0 ? { amount, kind: FORM_COST_LABEL[item.formCost.kind] ? item.formCost.kind : "mp" } : null;
}
/** Quanto a ficha tem do recurso. */
export const resourceHave = (player, kind) => (kind === "fabula" ? Number(player?.info?.fabulapoints) || 0 : Number(player?.stats?.[kind]?.current) || 0);
/** Ficha com o custo pago (nunca abaixo de zero). */
export function payResource(player, kind, amount) {
  if (kind === "fabula") return { ...player, info: { ...player.info, fabulapoints: Math.max(0, (Number(player.info?.fabulapoints) || 0) - amount) } };
  const st = player.stats?.[kind];
  if (!st) return player;
  return { ...player, stats: { ...player.stats, [kind]: { ...st, current: Math.max(0, (Number(st.current) || 0) - amount) } } };
}
