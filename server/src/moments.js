// Momentos que o mestre marca para a mesa. A mesma regra de src/libs/moments.js.
export const MOMENT_KINDS = ["scene", "rest", "session"];

const AWARDS = 8; // quantos fins de sessão guardar, para quem ficou sem abrir a ficha

/**
 * EXP entregue no fim da sessão: { at, exp: { idDaFicha: quantidade } }. Junta às
 * entregas recentes; cada ficha soma as dela no aparelho do dono (src/libs/moments.js).
 */
export function addAward(moments, exp, at) {
  const list = Object.entries(exp && typeof exp === "object" ? exp : {})
    .map(([id, n]) => [id, Math.max(0, Math.min(99, Math.trunc(Number(n)) || 0))])
    .filter(([id, n]) => /^[A-Za-z0-9_.-]{1,100}$/.test(id) && n > 0)
    .slice(0, 40);
  if (!list.length) return null;
  const old = Array.isArray(moments?.awards) ? moments.awards : [];
  return [...old, { at, exp: Object.fromEntries(list) }].slice(-AWARDS);
}

/** O efeito com esta duração acaba neste momento? Sem duração escrita, nunca acaba sozinho. */
export function endsAt(duration, kind) {
  const d = String(duration || "").toLowerCase();
  if (/descans/.test(d)) return kind === "rest";
  if (/sess[ãa]o|sess[õo]es/.test(d)) return kind === "session";
  return /cena|conflito|turno|rodada|instant|scene|turn\b/.test(d);
}
