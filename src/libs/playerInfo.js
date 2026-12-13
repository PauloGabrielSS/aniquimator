/** Resumo físico do personagem: "23 anos · 1,75 m · 70 kg". */
export function physicalSummary(info = {}) {
  const parts = [];
  const age = String(info.age || "").trim();
  const height = String(info.height || "").trim();
  const weight = String(info.weight || "").trim();
  const num = (s) => /^\d+([.,]\d+)?$/.test(s);
  if (age) parts.push(num(age) ? `${age} anos` : age);
  if (height) {
    if (num(height)) {
      const v = parseFloat(height.replace(",", "."));
      parts.push(v < 3 ? `${height.replace(".", ",")} m` : `${height} cm`);
    } else parts.push(height);
  }
  if (weight) parts.push(num(weight) ? `${weight} kg` : weight);
  return parts.join(" · ");
}
