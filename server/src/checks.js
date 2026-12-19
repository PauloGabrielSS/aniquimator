// Teste em grupo na mesa (Livro Básico, p. 50): um líder e quem apoia, cada um
// rolando no próprio aparelho. Fica só em memória: dura minutos, e um reinício
// da API apenas pede que o líder chame de novo. A conta final é feita no site
// (groupCheckResult em src/libs/combat.js).

const ATTRS = ["DES", "AST", "VIG", "VON"];
const OPEN_MS = 30 * 60 * 1000;
const DONE_MS = 5 * 60 * 1000;
const str = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));

const cleanRoll = (b) => ({ total: int(b?.total, -50, 200), crit: b?.crit === true, fumble: b?.fumble === true });

export function createChecks(now = Date.now) {
  const open = new Map(); // grupo -> teste
  let count = 0;
  const get = (gid) => {
    const c = open.get(gid);
    if (c && now() - c.touched > (c.lead ? DONE_MS : OPEN_MS)) {
      open.delete(gid);
      return null;
    }
    return c || null;
  };
  const touch = (c) => {
    c.touched = now();
    c.v++;
    return c;
  };
  return {
    get,
    /** Resumo dos testes abertos nestes grupos, para as consultas periódicas. */
    brief: (gids) => gids.flatMap((g) => (get(g) ? [{ groupId: g, id: get(g).id, v: get(g).v }] : [])),
    /** null = já há outro teste esperando o líder. */
    start(gid, { uid, leader, attrs, dl, text, force }) {
      const was = get(gid);
      if (was && !was.lead && !force && was.by !== uid && was.leader.uid !== uid) return null;
      const two = (Array.isArray(attrs) ? attrs : []).filter((a) => ATTRS.includes(a)).slice(0, 2);
      if (two.length !== 2) throw new Error("Escolha dois atributos.");
      const c = {
        id: `${now().toString(36)}${(++count).toString(36)}`,
        v: 1,
        by: uid,
        leader: { uid: leader.uid, charId: str(leader.charId, 100), name: str(leader.name, 80) || "Personagem" },
        attrs: two,
        dl: dl == null || dl === "" ? null : int(dl, 1, 60),
        text: str(text, 160),
        supports: {},
        lead: null,
        touched: now(),
      };
      open.set(gid, c);
      return c;
    },
    /** Apoio: um por personagem; o líder não apoia a si mesmo. null = não cabe mais. */
    support(gid, id, { uid, charId, name }, body) {
      const c = get(gid);
      if (!c || c.id !== id || c.lead || charId === c.leader.charId || c.supports[charId] || Object.keys(c.supports).length >= 12) return null;
      c.supports[charId] = { uid, name: str(name, 80) || "Personagem", ...cleanRoll(body), bond: int(body?.bond, 0, 6) };
      return touch(c);
    },
    lead(gid, id, uid, body) {
      const c = get(gid);
      if (!c || c.id !== id || c.lead || c.leader.uid !== uid) return null;
      c.lead = cleanRoll(body);
      return touch(c);
    },
    close: (gid) => open.delete(gid),
  };
}
