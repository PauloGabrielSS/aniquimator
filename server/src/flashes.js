// "Mostrar à mesa" de uma habilidade: um cartão que todos da mesa podem abrir por
// alguns segundos. Fica só em memória e sai de carona em /api/changes.

const TTL = 45 * 1000; // quanto tempo o cartão continua chegando para quem consulta
const GAP = 4 * 1000; // um cartão por pessoa a cada 4 s
const str = (v, n) => String(v ?? "").replace(/\r/g, "").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));

/** Só os campos conhecidos, com limites. */
export function cleanCard(b) {
  // Personagem revelado no combate: nome, apelido e o retrato (URL ou imagem pequena).
  if (b?.kind === "reveal") {
    const name = str(b?.name, 80);
    if (!name) throw new Error("O personagem precisa de um nome.");
    const img = String(b?.img || "");
    const okImg = img.length <= 160 * 1024 && (/^https:\/\/\S+$/i.test(img) || /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(img));
    return { kind: "reveal", name, sub: str(b?.sub, 60), by: str(b?.by, 60), img: okImg ? img : "" };
  }
  const name = str(b?.name, 80);
  if (!name) throw new Error("A habilidade precisa de um nome.");
  // Fatos curtos do cartão (feitiços: PM, alvo, duração, teste).
  const facts = (Array.isArray(b?.facts) ? b.facts : [])
    .filter((f) => Array.isArray(f) && f[0] && f[1])
    .slice(0, 6)
    .map((f) => [str(f[0], 20), str(f[1], 60)]);
  return {
    kind: b?.kind === "spell" ? "spell" : "skill",
    offensive: b?.offensive === true,
    facts,
    name,
    icon: str(b?.icon, 80),
    by: str(b?.by, 60),
    cls: str(b?.cls, 40),
    color: /^#[0-9a-f]{6}$/i.test(String(b?.color || "")) ? String(b.color) : "",
    heroic: b?.heroic === true,
    lvl: int(b?.lvl, 0, 10),
    max: int(b?.max, 0, 10),
    limit: str(b?.limit, 40),
    targets: ["self", "ally", "enemy"].filter((k) => Array.isArray(b?.targets) && b.targets.includes(k)),
    text: str(b?.text, 2400),
  };
}

export function createFlashes(now = Date.now) {
  const byGroup = new Map(); // grupo -> [cartão]
  let count = 0;
  const live = (gid) => {
    const list = (byGroup.get(gid) || []).filter((f) => now() - f.at < TTL);
    if (list.length) byGroup.set(gid, list);
    else byGroup.delete(gid);
    return list;
  };
  return {
    add(gid, uid, body) {
      if (live(gid).some((f) => f.uid === uid && now() - f.at < GAP)) {
        const e = new Error("Espere alguns segundos para mostrar outra.");
        e.status = 429;
        throw e;
      }
      const f = { id: `${now().toString(36)}${(++count).toString(36)}`, groupId: gid, uid, at: now(), card: cleanCard(body) };
      byGroup.set(gid, [...live(gid), f].slice(-5));
      return f;
    },
    /** Cartões recentes destes grupos, menos os da própria pessoa. */
    brief: (gids, uid) => (gids || []).flatMap((g) => live(g).filter((f) => f.uid !== uid)),
  };
}
