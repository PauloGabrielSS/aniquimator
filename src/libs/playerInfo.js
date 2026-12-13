const isNum = (s) => /^\d+([.,]\d+)?$/.test(s);
const toNum = (s) => parseFloat(String(s).replace(",", "."));
const br = (n, digits) => n.toLocaleString("pt-BR", { minimumFractionDigits: digits, maximumFractionDigits: digits });

/** Partes físicas formatadas com unidade: ["23 anos", "1,75 m", "70 kg"]. */
export function physicalParts(info = {}) {
  const parts = [];
  const age = String(info.age ?? "").trim();
  const height = String(info.height ?? "").trim();
  const weight = String(info.weight ?? "").trim();
  if (age) {
    if (isNum(age)) {
      const n = Math.round(toNum(age));
      parts.push(`${n} ${n === 1 ? "ano" : "anos"}`);
    } else parts.push(age);
  }
  if (height) {
    if (isNum(height)) {
      let m = toNum(height);
      if (m >= 3) m = m / 100; // digitado em centímetros
      parts.push(`${br(m, 2)} m`);
    } else parts.push(height);
  }
  if (weight) {
    if (isNum(weight)) {
      const kg = toNum(weight);
      parts.push(`${br(kg, Number.isInteger(kg) ? 0 : 1)} kg`);
    } else parts.push(weight);
  }
  return parts;
}

/** Resumo físico em uma linha: "23 anos · 1,75 m · 70 kg". */
export function physicalSummary(info = {}) {
  return physicalParts(info).join(" · ");
}
