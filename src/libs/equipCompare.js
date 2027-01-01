// O que muda na ficha entre dois jeitos de se equipar.
import { derivePlayer, withMaxStats } from "./playerDerived";
import { getEquipment } from "./playerEquipment";

const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0");
function numbers(p) {
  const d = derivePlayer(p);
  const m = withMaxStats(p).stats;
  return [
    ["DEF", d.def.value],
    ["DEF M", d.mdef.value],
    ["Iniciativa", d.init.value, signed],
    ["PV máx.", m.hp.max],
    ["PM máx.", m.mp.max],
    ["PI máx.", m.ip.max],
  ];
}
function attacks(p) {
  const { weapons, mods } = getEquipment(p);
  return weapons.filter((w) => !w.bare).map((w) => ({
    name: w.name,
    prec: w.prec + (w.melee ? mods.precMelee : mods.precRanged),
    damage: w.damage + (w.melee ? mods.dmgMelee : mods.dmgRanged),
  }));
}

/** [{ label, weapon?, from, to, up }]: só o que muda. `weapon` é o nome da arma que continua na mão. */
export function equipDiff(before, after) {
  const now = numbers(after);
  const rows = numbers(before).flatMap(([label, a, show = String], i) => {
    const b = now[i][1];
    return a === b ? [] : [{ label, from: show(a), to: show(b), up: b > a }];
  });
  const old = attacks(before);
  const next = attacks(after);
  const kept = (x, list) => list.find((y) => y.name === x.name);
  const compare = (a, b, weapon) => {
    if (a.prec !== b.prec) rows.push({ label: "Precisão", weapon, from: signed(a.prec), to: signed(b.prec), up: b.prec > a.prec });
    if (a.damage !== b.damage) rows.push({ label: "Dano", weapon, from: `RA + ${a.damage}`, to: `RA + ${b.damage}`, up: b.damage > a.damage });
  };
  next.forEach((b) => kept(b, old) && compare(kept(b, old), b, b.name));
  // Uma arma no lugar de outra: compara as duas.
  const lost = old.filter((x) => !kept(x, next));
  const gained = next.filter((x) => !kept(x, old));
  if (lost.length === 1 && gained.length === 1) compare(lost[0], gained[0]);
  return rows;
}
