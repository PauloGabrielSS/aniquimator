// Classes que o mestre cria para o grupo. Só as publicadas saem para os jogadores.
// A ficha recebe uma cópia: mudar ou excluir a classe não mexe em quem já tem.
// `groups.classes_rev` avisa o site de que a lista mudou, sem mandar o conteúdo junto.

import { randomBytes } from "node:crypto";

export const CLASS_LIMITS = { classes: 20, name: 50, about: 600, skills: 8, heroics: 8, custom: 5, text: 1500 };

export const CLASSES_SCHEMA = `
CREATE TABLE IF NOT EXISTS group_classes (
  id TEXT PRIMARY KEY,
  group_id TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  data JSONB NOT NULL,
  published BOOLEAN NOT NULL DEFAULT false,
  created_at BIGINT NOT NULL,
  updated_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS group_classes_group_idx ON group_classes (group_id, created_at);
ALTER TABLE groups ADD COLUMN IF NOT EXISTS classes_rev BIGINT NOT NULL DEFAULT 0;
`;

const line = (v, n) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const text = (v, n) => String(v ?? "").trim().slice(0, n);
const int = (v, min, max) => Math.max(min, Math.min(max, Math.trunc(Number(v)) || 0));
const list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
const flags = (v, keys) => Object.fromEntries(keys.map((k) => [k, v?.[k] === true]));

/** Classe conferida, no formato das classes do site. Lança Error com a mensagem para a tela. */
export function cleanClass(body) {
  const b = body && typeof body === "object" ? body : {};
  const name = line(b.name, CLASS_LIMITS.name);
  if (!name) throw new Error("Dê um nome à classe.");
  const skills = list(b.skills, CLASS_LIMITS.skills).map((s) => ({
    skillName: line(s?.skillName, 50),
    maxLvl: int(s?.maxLvl, 1, 10),
    description: text(s?.description, CLASS_LIMITS.text),
    specialSkill: line(s?.specialSkill, 60),
  }));
  if (skills.some((s) => !s.skillName)) throw new Error("Toda habilidade precisa de um nome.");
  if (new Set(skills.map((s) => s.skillName.toLowerCase())).size < skills.length) throw new Error("Há duas habilidades com o mesmo nome.");
  const heroics = list(b.heroics, CLASS_LIMITS.heroics).map((h) => ({ name: line(h?.name, 50), description: text(h?.description, CLASS_LIMITS.text) }));
  if (heroics.some((h) => !h.name)) throw new Error("Todo poder heroico precisa de um nome.");
  const n = b.benefits && typeof b.benefits === "object" ? b.benefits : {};
  return {
    name,
    about: text(b.about, CLASS_LIMITS.about),
    look: { icon: line(b.look?.icon, 40), color: /^#[0-9a-f]{6}$/i.test(b.look?.color) ? b.look.color : "" },
    benefits: {
      hpplus: int(n.hpplus, 0, 50),
      mpplus: int(n.mpplus, 0, 50),
      ipplus: int(n.ipplus, 0, 20),
      isCustomBenefit: false,
      martials: flags(n.martials, ["armor", "shields", "melee", "ranged"]),
      rituals: flags(n.rituals, ["ritualism", "arcanism", "elementalism"]),
      spellClasses: [...new Set(list(n.spellClasses, 20).map(String).filter((x) => /^[a-z-]{1,40}$/.test(x)))],
      custom: list(n.custom, CLASS_LIMITS.custom).map((x) => text(x, 300)).filter(Boolean),
    },
    skills,
    heroics,
  };
}

const row = (r) => ({ ...r.data, id: r.id, published: !!r.published, createdAt: Number(r.created_at), updatedAt: Number(r.updated_at) });

export function createClasses(pool, now = Date.now) {
  const q = (sql, params) => pool.query(sql, params);
  // Muda também updated_at, que é o que faz os outros aparelhos relerem o grupo.
  const bump = (gid) => q(`UPDATE groups SET classes_rev = GREATEST($2, classes_rev + 1), updated_at = GREATEST($2, updated_at + 1) WHERE id = $1`, [gid, now()]);
  return {
    async ensureSchema() {
      await q(CLASSES_SCHEMA);
    },
    async list(gid, master) {
      const { rows } = await q(`SELECT * FROM group_classes WHERE group_id = $1 AND ($2 OR published) ORDER BY created_at`, [gid, !!master]);
      return rows.map(row);
    },
    /** null = já há classes demais. */
    async create(gid, data, published) {
      const { rows } = await q(
        `INSERT INTO group_classes (id, group_id, data, published, created_at, updated_at)
         SELECT $1, $2, $3::jsonb, $4, $5, $5 WHERE (SELECT count(*) FROM group_classes WHERE group_id = $2) < ${CLASS_LIMITS.classes} RETURNING *`,
        ["k" + randomBytes(9).toString("base64url"), gid, JSON.stringify(data), !!published, now()]
      );
      if (!rows[0]) return null;
      await bump(gid);
      return row(rows[0]);
    },
    /** null = não existe mais. Publicar ou recolher não conta como mudança no conteúdo. */
    async update(gid, id, data, published) {
      const { rows } = await q(
        `UPDATE group_classes SET updated_at = CASE WHEN data = $3::jsonb THEN updated_at ELSE GREATEST($5, updated_at + 1) END, data = $3::jsonb, published = $4
         WHERE group_id = $1 AND id = $2 RETURNING *`,
        [gid, id, JSON.stringify(data), !!published, now()]
      );
      if (!rows[0]) return null;
      await bump(gid);
      return row(rows[0]);
    },
    async remove(gid, id) {
      await q(`DELETE FROM group_classes WHERE group_id = $1 AND id = $2`, [gid, id]);
      await bump(gid);
    },
  };
}
