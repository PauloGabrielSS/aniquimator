// Quais disciplinas de ritual o personagem pode usar, e de onde vem cada uma:
// benefício de classe (ritualismo), poderes "Rituais de X", e qualquer poder
// ou poder heroico cuja descrição diga "fazer rituais da disciplina X"
// (ex.: Miragem do Simbolista, Canto da Sereia, Navegador, Influência Verdejante).

export const DISCIPLINES = {
  ritualism: { label: "Ritualismo", attrs: ["insight", "will"], tone: "#a78bfa" },
  arcanism: { label: "Arcanismo", attrs: ["will", "will"], tone: "#f472b6" },
  elementalism: { label: "Elementalismo", attrs: ["insight", "will"], tone: "#fb923c" },
  entropism: { label: "Entropismo", attrs: ["insight", "will"], tone: "#818cf8" },
  spiritism: { label: "Espiritualismo", attrs: ["insight", "will"], tone: "#34d399" },
  chimerism: { label: "Quimerismo", attrs: ["insight", "will"], alt: ["might", "will"], tone: "#facc15" },
};

const SPECIAL = {
  "Ritual Arcanism": "arcanism",
  "Ritual Chimerism": "chimerism",
  "Ritual Elementalism": "elementalism",
  "Ritual Entropism": "entropism",
  "Ritual Spiritism": "spiritism",
};

const WORDS = [
  [/ritualismo|ritualism/i, "ritualism"],
  [/arcanismo|arcanism/i, "arcanism"],
  [/elementalismo|elementalism/i, "elementalism"],
  [/entropismo|entropism/i, "entropism"],
  [/espiritualismo|espiritismo|espirituais|spiritism/i, "spiritism"],
  [/quimerismo|chimerism/i, "chimerism"],
];

/** Disciplinas citadas num texto de poder ("rituais da disciplina X", "Rituais de **X**"). */
export function disciplinesInText(text) {
  const s = String(text || "").replace(/\*\*/g, "");
  const out = [];
  const re = /rituais?\s+(?:da\s+disciplina(?:\s+de)?|de|cujos\s+efeitos[^.]{0,60}?disciplina(?:\s+de|\s+do)?|(?:espirituais))\s*([a-zà-ú]+)?/gi;
  let m;
  while ((m = re.exec(s))) {
    const chunk = s.slice(m.index, m.index + m[0].length + 4);
    for (const [r, k] of WORDS) if (r.test(chunk) && !out.includes(k)) out.push(k);
  }
  const limited = /apenas se|desde que|mas apenas/i.test(s);
  return { list: out, limited };
}

/** [{ key, label, attrs, sources: [{ label, limited }] }] */
export function ritualDisciplines(player, t = (x) => x) {
  const map = {};
  const add = (key, source, limited) => {
    if (!DISCIPLINES[key]) return;
    if (!map[key]) map[key] = { key, ...DISCIPLINES[key], sources: [] };
    if (!map[key].sources.some((x) => x.label === source)) map[key].sources.push({ label: source, limited });
  };
  (player?.classes || []).forEach((c) => {
    const cname = t(c.name);
    if (c.benefits?.rituals?.ritualism) add("ritualism", `Benefício de ${cname}`);
    (c.skills || []).forEach((s) => {
      if (!(Number(s.currentLvl) > 0)) return;
      const name = t(s.skillName);
      if (SPECIAL[s.specialSkill]) return add(SPECIAL[s.specialSkill], `${name} (${cname})`);
      const { list, limited } = disciplinesInText(`${t(s.description || "")} ${s.description || ""}`);
      list.forEach((k) => add(k, `${name} (${cname})`, limited));
    });
    if (c.heroic?.name) {
      const { list, limited } = disciplinesInText(c.heroic.description);
      list.forEach((k) => add(k, `${c.heroic.name} (heroico)`, limited));
    }
  });
  return Object.values(map);
}
