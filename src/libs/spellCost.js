// Custo e dano de um feitiço comum, com os campos opcionais do editor (SpellDefaultModal):
// `crisisMp` = custo em PM enquanto o personagem está em Crise (no lugar de `mp`);
// `damage` = N de【RA + N】(sem ele, o dano vem do texto do efeito).
import { spellDamage } from "./combat";
import { spellDamageTypes } from "./damageTypes";
import { damageMods } from "./passives";

const num = (v) => (v === "" || v == null || Number.isNaN(Number(v)) ? null : Number(v));

/** Metade dos PV máximos ou menos. */
export const inCrisis = (player) => {
  const hp = player?.stats?.hp;
  return !!hp && hp.max > 0 && hp.current <= Math.floor(hp.max / 2);
};

/** Custo de um alvo (ou dado) agora, e se o desconto de Crise está valendo. */
export function spellMp(spell, player) {
  const crisis = num(spell?.crisisMp);
  const reduced = crisis != null && inCrisis(player);
  return { mp: reduced ? crisis : Number(spell?.mp) || 0, reduced };
}

const clean = (text) => String(text || "").replace(/[*【】[\]]/g, "");
const DRAIN = /perde\s+(?:RA|MD|HR)\s*\+\s*(\d+)\s*(?:PM|Pontos de (?:Mana|Mente))/i;

/**
 * O que o feitiço faz, em uma linha, antes de lançar: { text, type? } ou nulo.
 * Dano já com os bônus automáticos; cura no valor do nível do personagem.
 */
export function spellPreview(spell, text, player) {
  if (spell?.isOffensive) {
    const d = spellDamageOf(spell, text, 0, player);
    if (d.mpLoss != null) return { text: `tira RA + ${d.mpLoss} PM` };
    return d.damage == null ? null : { text: d.damage ? `RA + ${d.damage}` : "RA", type: d.type };
  }
  const s = clean(text);
  const heal = /recupera\w*\s+(\d+)\s*(PV|PM|Pontos de (?:Vida|Mana|Mente))/i.exec(s);
  if (!heal) return null;
  const level = Number(player?.lvl) || 0;
  const steps = [...s.matchAll(/para\s+(\d+)\s*(?:PV|PM|Pontos de \w+)?\s*se[^.,]*?n[íi]vel\s+(\d+)/gi)].filter((m) => level >= Number(m[2])).map((m) => Number(m[1]));
  return { text: `cura ${Math.max(Number(heal[1]), ...steps)} ${/PV|Vida/i.test(heal[2]) ? "PV" : "PM"}` };
}

/** Dano do feitiço com o Resultado Alto (RA) do teste. */
export function spellDamageOf(spell, text, high, player) {
  const n = num(spell?.damage);
  // "O alvo perde 【RA + 15】 Pontos de Mana" não é dano: quem perde é o PM.
  const drain = n == null && DRAIN.exec(clean(text));
  if (drain) return { damage: undefined, type: undefined, mpLoss: high + Number(drain[1]) };
  const base = n == null ? spellDamage(text, high) : { damage: high + n, type: spellDamageTypes(spell)[0] };
  if (!player || base.damage == null) return base;
  const m = damageMods(player, { range: "spell", type: base.type, magisphere: !!spell?.isMagisphere });
  return { ...base, damage: base.damage + m.bonus, type: m.type || undefined, bonusParts: m.parts };
}
