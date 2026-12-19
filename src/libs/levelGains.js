// O que o personagem ganha em cada nível (Livro Básico, p. 227-228) e o que os
// poderes e feitiços que ele já tem passam a fazer ao alcançar certos níveis.

export const MIN_LVL = 5;
export const MAX_LVL = 50;

// Bônus de nível que a ficha calcula e que não estão no texto salvo.
const BUILT_IN = {
  arcanist: [["Dispensar um Arcano", { 20: "Se o efeito causar dano: +10.", 40: "Se o efeito causar dano: +20 no total." }]],
  "arcanist-rework": [["Arcanos", { 20: "Dano do pulso e ao dispensar: +5.", 40: "Dano do pulso e ao dispensar: +10 no total." }]],
  "tinkerer-alchemy": [["Poções da alquimia", { 20: "As que causam dano passam de 20 para 30.", 40: "As que causam dano passam a 40." }]],
  "tinkerer-magitech": [["Magisferas", { 20: "Crie mais uma magisfera.", 40: "Crie mais uma magisfera." }, (s) => Number(s.rank) >= 3]],
  deck: [["Conjuntos de cartas", { 20: "Conjuntos que causam dano: +10.", 40: "Conjuntos que causam dano: +20 no total." }]],
  invocation: [["Invocações", { 20: "Dano +5; recuperação de PV e PM +10.", 40: "Dano +10; recuperação de PV e PM +20." }]],
  magiseed: [["Magissementes", { 30: "Dano +5; perda e recuperação de PV e PM +10." }]],
  cooking: [["Iguarias", { 30: "Dano e recuperação de PV e PM +10." }]],
};

// "no 20° nível ou acima", "**nível 40** ou superior", "ao alcançar o nível 20"
const LEVEL = /(?:n[íi]vel\s+(\d{2})\b)|(?:\b(\d{2})\s*[°ºo]?\s*n[íi]vel)/gi;
const plain = (s) => String(s).replace(/\*+/g, "").replace(/\s+/g, " ").trim();

/** Frases do texto que citam um nível de 10 a 50: [[20, "frase"], ...] */
export function levelPhrases(text) {
  const out = [];
  for (const phrase of plain(text).split(/(?<=[.!?])\s+/)) {
    const seen = new Set();
    for (const m of phrase.matchAll(LEVEL)) {
      const n = Number(m[1] || m[2]);
      if (n >= 10 && n <= MAX_LVL && n % 10 === 0 && !seen.has(n)) {
        seen.add(n);
        out.push([n, phrase]);
      }
    }
  }
  return out;
}

const nameOf = (x, t) => {
  const n = x?.customName || x?.name || x?.spellName || x?.skillName;
  return n ? t(String(n)) : "";
};

/** { 20: [{ name, from, text }], ... }: o que muda no que o personagem já tem. */
export function levelMilestones(player, t) {
  const found = {};
  const add = (level, name, from, text) => {
    const list = (found[level] = found[level] || []);
    if (!list.some((x) => x.name === name && x.text === text)) list.push({ name, from, text });
  };
  const scan = (value, name, from, depth = 0) => {
    if (typeof value === "string") {
      if (value.length < 4 || value.startsWith("data:")) return;
      levelPhrases(t(value)).forEach(([n, phrase]) => add(n, name || from, from, phrase));
    } else if (value && typeof value === "object" && depth < 5) {
      const own = Array.isArray(value) ? name : nameOf(value, t) || name;
      Object.entries(value).forEach(([k, v]) => k !== "imgurl" && scan(v, own, from, depth + 1));
    }
  };
  [...(player?.classes || []), ...(player?.spellCategories || [])].forEach((c) => {
    const from = t(c.name || "");
    (c.skills || []).filter((s) => Number(s.currentLvl) > 0).forEach((s) => scan(s.description, t(s.skillName || ""), from));
    if (Number(c.lvl) >= 10 && c.heroic?.name) scan(c.heroic.description, t(c.heroic.name), from);
    (c.spells || []).forEach((s) => {
      const fixed = BUILT_IN[s?.spellType];
      if (fixed) fixed.forEach(([name, by, when]) => (!when || when(s)) && Object.entries(by).forEach(([n, text]) => add(Number(n), name, from, text)));
      else scan(s, nameOf(s, t), from);
    });
  });
  return found;
}

/** Situação das classes: o que o próximo nível em cada uma oferece. */
export function classOptions(player, t) {
  const list = (player?.classes || []).map((c) => {
    const lvl = parseInt(c.lvl, 10) || 0;
    return {
      key: c.name,
      name: t(c.name || ""),
      lvl,
      mastered: lvl >= 10,
      masters: lvl === 9,
      skills: (c.skills || [])
        .map((s) => ({ name: s.skillName, cur: Number(s.currentLvl) || 0, max: Number(s.maxLvl) || 1 }))
        .filter((s) => s.cur < s.max),
    };
  });
  const open = list.filter((c) => !c.mastered);
  return {
    open,
    mastered: list.filter((c) => c.mastered),
    canStartNew: open.length < 3,
    left: (Number(player?.lvl) || 0) - list.reduce((n, c) => n + c.lvl, 0),
  };
}
