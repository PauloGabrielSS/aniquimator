export function diceList(list, modifier) {
  const dice = [...list];
  
  if (modifier > 0) {
    dice.push(modifier);
    return dice.join("+")
  }
  
  if (modifier < 0) {
    return dice.join("+") + modifier;
  }
  
  return dice.join("+")
}

export function random(size) {
  const randomValues = window.crypto.getRandomValues(new Uint32Array(1));
  
  const sizeN = parseInt (size.slice(1));
  
  return (randomValues[0] % sizeN) + 1;
}

/** Resultado de uma rolagem da sala. `values` é a tentativa; o padrão é a última. */
export function evalRoll(roll, values = roll.attempts?.[roll.attempts.length - 1]?.attempt || []) {
  const test = values.length === 2; // dois dados = teste do sistema (RA, crítico e falha crítica)
  const mod = Number(roll.modifier) || 0;
  const total = values.reduce((a, b) => a + b, 0) + mod;
  const crit = test && values[0] === values[1] && values[0] >= 6;
  const fumble = test && values[0] === 1 && values[1] === 1;
  const dl = Number(roll.dl) || 0;
  return { values, test, mod, total, high: values.length ? Math.max(...values) : 0, crit, fumble, dl, success: dl ? !fumble && (crit || total >= dl) : null };
}

/** Nome da sala no endereço: minúsculas, sem acento, só letras, números e traço. */
export const roomSlug = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
