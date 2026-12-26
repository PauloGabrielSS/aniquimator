// Cartões rápidos para a mesa (rolagem e reações), no formato de server/src/flashes.js.

/** Rolagem do mestre ({ d1, d2, bonus, total, crit, fumble }) ou do jogador ({ dice, total, critSuccess, critFail }). */
export function rollCard(roll, by, name) {
  const d = roll.dice ? roll.dice.map((x) => x.value) : [roll.d1, roll.d2].filter((x) => x != null);
  const sum = d.reduce((a, b) => a + (Number(b) || 0), 0);
  return {
    kind: "roll",
    by: by || "",
    name: name || roll.name || (roll.dice ? roll.dice.map((x) => x.attr).filter(Boolean).join(" + ") : ""),
    d,
    mod: (Number(roll.total) || 0) - sum,
    total: Number(roll.total) || 0,
    crit: !!(roll.crit || roll.critSuccess),
    fumble: !!(roll.fumble || roll.critFail),
  };
}

export const REACTIONS = [
  ["fire", "Que fogo"],
  ["clap", "Aplausos"],
  ["wow", "Uau"],
  ["laugh", "Risada"],
  ["heart", "Coração"],
  ["skull", "Sinistro"],
];
