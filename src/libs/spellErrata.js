// Feitiços prontos são copiados para a ficha (nome, texto e custo). Esta lista
// reconhece as cópias feitas antes da revisão pelo Livro Básico da Jambô, para
// oferecer a troca. `oldHash` identifica o texto antigo: se a pessoa editou o
// feitiço, o texto não bate e nada é trocado.
import { spellList } from "./classes";

const OLD = [
  { key: "Flare", oldName: "Labareda", oldHash: 1275325264, oldMp: 20 },
  { key: "Soaring Strike", oldName: "Ataque Crescente", oldHash: 2697167303, oldMp: 10, rule: true },
  { key: "Vortex", oldName: "Vortex", oldHash: 756784846, oldMp: 10, rule: true },
  { key: "Dark Weapon", oldName: "Arma Sombria", oldHash: 2259174830, oldMp: 10, rule: true },
  { key: "Divination", oldName: "Adivinhação", oldHash: 389775036, oldMp: 10 },
  { key: "Mirror", oldName: "Espelho", oldHash: 2181452913, oldMp: 10 },
  { key: "Omega", oldName: "Omega", oldHash: 2377441984, oldMp: 20, rule: true },
  { key: "Cleanse", oldName: "Limpar", oldHash: 464683724, oldMp: 5 },
  { key: "Heal", oldName: "Cura", oldHash: 3194349507, oldMp: 10 },
  { key: "Mercy", oldName: "Piedade", oldHash: 3050678502, oldMp: 20 },
  { key: "Acceleration", oldName: "Aceleração", oldHash: 3716580591, oldMp: 20, rule: true },
  { key: "Drain Spirit", oldName: "Drenar Espírito", oldHash: 162654819, oldMp: 5, rule: true },
  { key: "Aura", oldName: "Aura", oldHash: 2080530519, oldMp: 5, rule: true },
  { key: "Barrier", oldName: "Barreira", oldHash: 83185106, oldMp: 5, rule: true },
  { key: "Soul Weapon", oldName: "Arma Espiritual", oldHash: 2525617949, oldMp: 10, rule: true },
];

const clean = (s) => String(s || "").replace(/\s+/g, " ").trim();
const same = (a, b) => clean(a).toLowerCase() === clean(b).toLowerCase();
export function textHash(s) {
  let n = 2166136261;
  for (const ch of clean(s)) n = Math.imul(n ^ ch.codePointAt(0), 16777619) >>> 0;
  return n;
}

/** Nome antigo de um feitiço do livro (para saber se a ficha já o tem). */
export const oldSpellName = (key) => OLD.find((o) => o.key === key)?.oldName;

/** "update" (cópia antiga intacta), "edited" (regra mudou, texto editado) ou null. */
function check(spell, t) {
  if (spell?.spellType !== "default") return null;
  const o = OLD.find((x) => same(x.oldName, spell.name) || same(t(x.key), spell.name));
  if (!o) return null;
  const book = spellList.find((s) => s.name === o.key);
  const name = t(o.key);
  const description = t(book.description);
  if (textHash(spell.description) === o.oldHash) {
    const next = { ...spell, name, description };
    if (Number(spell.mp) === o.oldMp) next.mp = book.mp;
    if (o.key === "Vortex") Object.assign(next, { isOffensive: true, maxTargets: 1, targetDesc: t(book.targetDesc), duration: t(book.duration), attr1: book.attr1, attr2: book.attr2 });
    return same(spell.name, name) && clean(spell.description) === clean(description) && next.mp === spell.mp ? null : { status: "update", next, rule: !!o.rule, from: spell.name };
  }
  return o.rule && clean(spell.description) !== clean(description) ? { status: "edited", from: spell.name } : null;
}

/** Feitiços da ficha feitos na versão antiga. */
export function outdatedSpells(player, t) {
  const out = { update: [], edited: [] };
  (player?.classes || []).forEach((c) =>
    (c.spells || []).forEach((s) => {
      const r = check(s, t);
      if (r) out[r.status].push(r);
    })
  );
  return out;
}

export const updateOldSpells = (player, t) => ({
  ...player,
  classes: (player.classes || []).map((c) => ({
    ...c,
    spells: (c.spells || []).map((s) => {
      const r = check(s, t);
      return r?.status === "update" ? r.next : s;
    }),
  })),
});
