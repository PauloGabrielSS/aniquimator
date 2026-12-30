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

/** Dano do feitiço com o Resultado Alto (RA) do teste. */
export function spellDamageOf(spell, text, high, player) {
  const n = num(spell?.damage);
  const base = n == null ? spellDamage(text, high) : { damage: high + n, type: spellDamageTypes(spell)[0] };
  if (!player || base.damage == null) return base;
  const m = damageMods(player, { range: "spell", type: base.type });
  return { ...base, damage: base.damage + m.bonus, type: m.type || undefined, bonusParts: m.parts };
}
