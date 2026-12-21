// Cópia de sessão de uma ficha: uma cópia comum que leva `tempUntil` (quando some) e
// `tempOf` (de qual ficha veio). Serve para jogar uma sessão avulsa noutra mesa sem
// mexer na original. Quando vence, a galeria de personagens apaga a cópia.

export const SESSION_HOURS = 12;

/** Dados da cópia, prontos para gravar. */
export function sessionCopyOf(c, uid) {
  const { id, ...rest } = c;
  return {
    ...rest,
    uid,
    published: false,
    groups: [],
    name: `${c.name || "Personagem"} (sessão)`,
    tempUntil: Date.now() + SESSION_HOURS * 3600 * 1000,
    tempOf: id,
  };
}

export const isSessionCopy = (c) => Number(c?.tempUntil) > 0;
export const sessionExpired = (c, now = Date.now()) => isSessionCopy(c) && Number(c.tempUntil) <= now;

/** "some em 11 h 20 min" / "some em 40 min". */
export function sessionLeft(c, now = Date.now()) {
  const ms = Math.max(0, Number(c.tempUntil) - now);
  const h = Math.floor(ms / 3600000);
  const m = Math.ceil((ms % 3600000) / 60000);
  if (ms <= 0) return "venceu";
  return h ? `some em ${h} h${m && m < 60 ? ` ${m} min` : ""}` : `some em ${m} min`;
}
