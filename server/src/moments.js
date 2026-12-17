// Momentos que o mestre marca para a mesa. A mesma regra de src/libs/moments.js.
export const MOMENT_KINDS = ["scene", "rest", "session"];

/** O efeito com esta duração acaba neste momento? Sem duração escrita, nunca acaba sozinho. */
export function endsAt(duration, kind) {
  const d = String(duration || "").toLowerCase();
  if (/descans/.test(d)) return kind === "rest";
  if (/sess[ãa]o|sess[õo]es/.test(d)) return kind === "session";
  return /cena|conflito|turno|rodada|instant|scene|turn\b/.test(d);
}
