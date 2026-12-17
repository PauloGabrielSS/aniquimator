// Com que frequência uma habilidade ou feitiço pode ser usado.
// O texto costuma dizer ("uma vez por cena"); SKILLS e HEROICS cobrem os casos
// em que o limite vale só para uma parte do efeito ou está escrito de outro jeito.

export const LIMITS = {
  session: "Uma vez por sessão",
  rest: "Uma vez por descanso",
  scene: "Uma vez por cena",
  conflict: "Uma vez por conflito",
  round: "Uma vez por rodada",
  turn: "Uma vez por turno",
  target: "Uma vez por alvo",
};

const SKILLS = {
  "Beyond The Realms Of Death": ["scene", "Só na primeira vez que você chega a 0 PV na cena."],
  Dance: ["turn", "Uma dança por turno, antes ou depois de uma ação."],
  "Faithful Companion": ["turn", "O companheiro age uma vez por turno, gastando uma ação sua."],
  "Flash of Insight": ["target", "Uma vez na mesma criatura, item ou local."],
  Magichant: ["turn", "Um verso por turno, mesmo com várias ações."],
  "Manifest Weapon": ["scene", "O limite é para evocar o Traço do Ponto de Alma."],
  "Painful Lessons": ["target", "Cada aspecto da mesma criatura só pode ser estudado uma vez."],
  Protect: ["round", "Em conflito, só de novo no início do seu próximo turno."],
  "Soul Steal": ["target", "Cada criatura só pode ser roubada com sucesso uma vez."],
  "Forge Spell": null,
  "Stolen Time": null,
};
const HEROICS = {
  "Esperança": ["scene", "Cada PJ só pode ser afetado uma vez por cena."],
  "Refração Auramante": ["round", "O limite é para revidar o dano."],
  "Sobrecarga Explosiva": ["scene", "Só na primeira vez que você chega a 0 PV na cena."],
};

const WORDS = [
  ["session", /^sess/], ["rest", /^descans/], ["conflict", /^(cena de )?conflito/], ["scene", /^cena/], ["round", /^rodada/], ["turn", /^turno/],
];

/** Primeiro "uma vez por …" do texto, ou null. */
export function limitFromText(text) {
  const s = String(text || "").replace(/[*_]/g, "").toLowerCase();
  const m = s.match(/\b(?:uma|1) (?:única )?vez (?:por|a cada) (sess\S*|descanso|cena de conflito|conflito|cena|rodada|turno)/);
  if (!m) return null;
  return { key: WORDS.find(([, re]) => re.test(m[1]))[0], note: "" };
}

/** { key, note } do limite de uso da habilidade da ficha, ou null. */
export function skillLimit(skill, text) {
  const map = skill?.heroic ? HEROICS : skill?.isHomebrew ? {} : SKILLS;
  const name = skill?.skillName;
  if (Object.hasOwn(map, name)) return map[name] && { key: map[name][0], note: map[name][1] };
  return limitFromText(text);
}
