// Feitiços prontos são copiados para a ficha (nome, texto e custo). Esta lista
// reconhece as cópias feitas com versões anteriores do site, para oferecer a
// troca. Quando as edições divergem, o site segue a regra do livro em inglês. `oldHash` identifica o texto antigo: se a pessoa editou o
// feitiço, o texto não bate e nada é trocado.
import { spellList } from "./classes";
import heroicSkills, { heroicFullDescription } from "./heroicSkills";

const OLD = [
  { key: "Flare", oldName: "Labareda", oldHash: 1275325264, oldMp: 20 },
  { key: "Soaring Strike", oldName: "Ataque Crescente", oldHash: 2697167303, oldMp: 10 },
  { key: "Vortex", oldName: "Vortex", oldHash: 756784846, oldMp: 10 },
  { key: "Dark Weapon", oldName: "Arma Sombria", oldHash: 2259174830, oldMp: 10 },
  { key: "Divination", oldName: "Adivinhação", oldHash: 389775036, oldMp: 10 },
  { key: "Mirror", oldName: "Espelho", oldHash: 2181452913, oldMp: 10 },
  { key: "Omega", oldName: "Omega", oldHash: 2377441984, oldMp: 20 },
  { key: "Cleanse", oldName: "Limpar", oldHash: 464683724, oldMp: 5 },
  { key: "Heal", oldName: "Cura", oldHash: 3194349507, oldMp: 10 },
  { key: "Mercy", oldName: "Piedade", oldHash: 3050678502, oldMp: 20 },
  { key: "Acceleration", oldName: "Aceleração", oldHash: 3716580591, oldMp: 20 },
  { key: "Drain Spirit", oldName: "Drenar Espírito", oldHash: 162654819, oldMp: 5 },
  { key: "Aura", oldName: "Aura", oldHash: 2080530519, oldMp: 5 },
  { key: "Barrier", oldName: "Barreira", oldHash: 83185106, oldMp: 5 },
  { key: "Soul Weapon", oldName: "Arma Espiritual", oldHash: 2525617949, oldMp: 10 },
  // Regras da edição brasileira que o site usou por um tempo.
  { key: "Soaring Strike", oldName: "Golpe de Sobrevoo", oldHash: 237355976, oldMp: 10, rule: true },
  { key: "Vortex", oldName: "Vórtice", oldHash: 561547197, oldMp: 20, rule: true },
  { key: "Dark Weapon", oldName: "Arma das Trevas", oldHash: 2259174830, oldMp: 5, rule: true },
  { key: "Omega", oldName: "Ômega", oldHash: 2377441984, oldMp: 15, rule: true },
  { key: "Acceleration", oldName: "Aceleração", oldHash: 1129772134, oldMp: 20, rule: true },
  { key: "Drain Spirit", oldName: "Drenar Espírito", oldHash: 3338933043, oldMp: 5, rule: true },
  { key: "Aura", oldName: "Aura", oldHash: 1375958684, oldMp: 5, rule: true },
  { key: "Barrier", oldName: "Barreira", oldHash: 1946367533, oldMp: 5, rule: true },
  { key: "Soul Weapon", oldName: "Arma Espiritual", oldHash: 352411000, oldMp: 5, rule: true },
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
  const versions = OLD.filter((x) => same(x.oldName, spell.name) || same(t(x.key), spell.name));
  if (!versions.length) return null;
  const hash = textHash(spell.description);
  const intact = versions.filter((x) => x.oldHash === hash);
  const o = intact.find((x) => x.oldMp === Number(spell.mp)) || intact[0];
  const { key } = o || versions[0];
  const book = spellList.find((s) => s.name === key);
  const name = t(key);
  const description = t(book.description);
  if (o) {
    const next = { ...spell, name, description };
    if (Number(spell.mp) === o.oldMp) next.mp = book.mp;
    if (key === "Vortex") Object.assign(next, { isOffensive: book.isOffensive, maxTargets: 1, targetDesc: t(book.targetDesc), duration: t(book.duration), attr1: book.attr1, attr2: book.attr2 });
    return same(spell.name, name) && clean(spell.description) === clean(description) && Number(next.mp) === Number(spell.mp) ? null : { status: "update", next, rule: !!o.rule, from: spell.name };
  }
  return versions.some((x) => x.rule) && clean(spell.description) !== clean(description) ? { status: "edited", from: spell.name } : null;
}

// Poderes heroicos também ficam copiados na ficha (resumo + requisitos + fonte).
const OLD_HEROIC = {
  "Ambidestria": 802760131,
  "Cometa": 3801223259,
  "Companheiro Heroico": 3969750740,
  "Desalmado": 182797750,
  "Golpe Tempestuoso": 2501467561,
  "Mão de Gorila": 2639099951,
  "Melhoria": 2179225796,
  "Vulcão": 2408784105,
  "Tela em Branco": 890452282,
  "Floresta de Ferro": 1066422406,
  "Maré Crescente": 1403598077,
  "Trilha Épica": 4062756400,
  "Magicanhão Quântico": 796856330,
  "Teia de Aranha": 119777687,
};
function fixHeroic(heroic, t) {
  const old = OLD_HEROIC[heroic?.name];
  if (old === undefined) return null;
  const [summary, rest] = String(heroic.description || "").split("\n\nRequisitos:");
  if (!rest || textHash(summary) !== old) return null;
  const description = heroicFullDescription(heroicSkills.find((h) => h.name === heroic.name), (c) => t(c));
  return clean(description) === clean(heroic.description) ? null : { ...heroic, description };
}

// Módulos do Piloto também são copiados; estes tinham o valor errado no site.
// nome: [campo, valor antigo, valor do livro, aviso]
const OLD_MODULES = {
  pilot_module_axe: ["damage", 0, 12, "dano 12"],
  pilot_module_flamer: ["damage", 10, 8, "dano 8"],
  pilot_module_esoteric: ["category", "Sword", "Arcane", "arma arcana"],
  pilot_module_machine_gun: ["cumbersome", false, true, "ocupa as duas mãos"],
};
const isOldModule = (m) => {
  const o = OLD_MODULES[m?.name];
  if (!o) return false;
  const now = typeof o[1] === "number" ? Number(m[o[0]]) || 0 : typeof o[1] === "boolean" ? !!m[o[0]] : m[o[0]];
  return now === o[1];
};
const fixModule = (m) => {
  if (!isOldModule(m)) return m;
  const [field, , value] = OLD_MODULES[m.name];
  return { ...m, [field]: value, ...(field === "cumbersome" && m.equipped ? { equippedSlot: "both" } : {}) };
};

/** Feitiços, módulos e poderes heroicos da ficha feitos na versão antiga. */
export function outdatedSpells(player, t) {
  const out = { update: [], edited: [] };
  (player?.classes || []).forEach((c) => {
    if (fixHeroic(c.heroic, t)) out.update.push({ status: "update", from: c.heroic.name, next: { name: c.heroic.name }, rule: true });
    (c.spells || []).forEach((s) => {
      const r = check(s, t);
      if (r) out[r.status].push(r);
      (s?.vehicles || []).forEach((v) =>
        (v.modules || []).filter(isOldModule).forEach((m) => {
          const name = `${t(m.name)} (módulo: ${OLD_MODULES[m.name][3]})`;
          out.update.push({ status: "update", from: name, next: { name } });
        })
      );
    });
  });
  return out;
}

export const updateOldSpells = (player, t) => ({
  ...player,
  classes: (player.classes || []).map((c) => ({
    ...c,
    ...(fixHeroic(c.heroic, t) ? { heroic: fixHeroic(c.heroic, t) } : {}),
    spells: (c.spells || []).map((s) => {
      const r = check(s, t);
      if (r?.status === "update") return r.next;
      return s?.vehicles ? { ...s, vehicles: s.vehicles.map((v) => ({ ...v, modules: (v.modules || []).map(fixModule) })) } : s;
    }),
  })),
});
