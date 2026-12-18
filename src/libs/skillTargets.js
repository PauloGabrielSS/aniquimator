// Em quem cada habilidade, poder heroico ou feitiço age, conferido nos livros:
//   s = o próprio personagem   a = aliados   i = inimigos   n = outro NPC
// Conta quem recebe o efeito: um bônus permanente seu é "s"; algo que você faz
// contra quem acertou é "i".
import { spellList } from "./classes";

const SKILLS = {
  // Livro Básico
  "Arcane Circle": "s", "Arcane Regeneration": "s", "Bind and Summon": "s", "Emergency Arcanum": "s", "Ritual Arcanism": "s",
  // Material de teste
  "Phantom Strength": "s", "Quick Summoning": "s", "Brave Brawler": "s", "Meteor Slam": "i", "Agile Defender": "s", "Second Slicer": "sai", "Spell Buffet": "i",
  Consume: "s", "Feral Speech": "s", Pathogenesis: "i", "Ritual Chimerism": "s", "Spell Mimic": "s",
  Agony: "s", "Dark Blood": "s", "Heart of Darkness": "s", "Painful Lessons": "i", "Shadow Strike": "i",
  Cataclysm: "i", "Elemental Magic": "s", "Magic Artillery": "s", "Ritual Elementalism": "s", Spellblade: "s",
  "Absorb MP": "s", "Entropic Magic": "s", "Lucky Seven": "s", "Ritual Entropism": "s", "Stolen Time": "sai",
  Adrenaline: "s", Frenzy: "s", "Indomitable Spirit": "s", Provoke: "i", Withstand: "s",
  Bodyguard: "a", "Defensive Mastery": "s", "Dual Shieldbearer": "s", Fortress: "s", Protect: "a",
  "Flash of Insight": "s", Focused: "s", "Knowledge Is Power": "s", "Quick Assessment": "i", "Trained Memory": "s",
  Condemn: "i", Encourage: "a", "My Trust In You": "a", Persuasive: "s", "Unexpected Ally": "n",
  "Cheap Shot": "i", Dodge: "s", "High Speed": "si", "See You Later": "s", "Soul Steal": "i",
  Barrage: "i", Crossfire: "i", Hawkeye: "si", "Ranged Weapon Mastery": "s", "Warning Shot": "i",
  "Healing Power": "a", "Ritual Spiritism": "s", "Spiritual Magic": "s", "Support Magic": "a", Vismagus: "s",
  "Emergency Item": "s", Gadgets: "sai", "Potion Rain": "sa", "Secret Formula": "s", Visionary: "s",
  "Faithful Companion": "s", Resourceful: "s", "Tavern Talk": "s", "Treasure Hunter": "s", "Well-Traveled": "s",
  Bladestorm: "i", "Bone Crusher": "i", Breach: "i", Counterattack: "i", "Melee Weapon Mastery": "s",
  // Alta Fantasia
  Magichant: "sai", Resonance: "sa", "Siren's Song": "s", "Sound Barrier": "s", Vibrato: "i",
  "Bishop's Edict": "sai", "Charging Cavalry": "a", "Crushing Chariot": "a", "King's Castle": "sai", "Queen's Gambit": "ai",
  Dance: "sai", "Follow My Lead": "sa", "Frenetic Footwork": "s", "Quick-Change": "s", Wardancer: "s",
  "Magic Symbols": "a", Mirage: "s", "Personal Touch": "sai", "Symbolic Connection": "s", Symbolism: "sai",
  // Techno Fantasia
  "Cognitive Focus": "ai", Hypercognition: "s", Navigator: "sa", "Psychic Gifts": "sai", Psychokinesis: "s",
  Akromorphosis: "s", Biophagy: "s", Ecdysis: "s", Genoclepsis: "s", Theriomorphosis: "s",
  "Compression Tech": "s", "Flexible Configuration": "s", "Heart in the Engine": "s", "Personal Vehicle": "s", "Strong Grip": "s",
  // Fantasia Natural
  BattleGardening: "si", Chloromancy: "sai", Graft: "s", TreeOfLife: "sa", VerdantSway: "s",
  Cooking: "sai", KnifeAndFork: "i", MadeWithLove: "a", SaltAndPepper: "s", TravelingCook: "s",
  ElementalHarmony: "sa", Invocation: "sai", LinkedInvocation: "sai", Ripples: "i", WellspringExpansion: "s",
  ExpirationDate: "i", IveHeardOfIt: "sa", PrivateStock: "sa", RealTreasure: "s", WindsOfTrade: "s",
  // Codex Extra
  "Double or Nothing": "s", "High or Low": "s", "Magic Cards": "sai", Mulligan: "s", "Trap Card": "s",
  "Beyond The Realms Of Death": "s", "Children Of The Grave": "s", "Fear Is The Key": "s", "For Whom The Bell Tolls": "i", "Rondo Of Nightmare": "i",
  "Boitata Constellation": "sai", "Boto Constellation": "a", "Golden Dog Constellation": "i", "Rasga-mortalha Constellation": "s", "Saci Constellation": "a",
  "Cabra da Peste": "s", "Gang Leader": "s", "Redistribute Wealth": "sa", Sertanejo: "s", Valhacouto: "sa",
  "Wounded Soul": "s", "Burning Heart": "s", "Heart's Impulse": "s", Magitransformation: "sai", "Enhanced Transformation": "s",
  "Animate Weapon": "s", "Collect Souls": "i", "Forge Quality": "sa", "Forge Spell": "sa", "Manifest Weapon": "s",
  "Red Arsenal": "s", Bloodbending: "i", "Scarlet Shield": "s", "Bloody Frenzy": "s", Hemophagy: "i",
  "Sweet-talk": "ai", "Exploit Weakness": "i", Gambiarra: "s", "Opportunist Strike": "i", Jeitinho: "a",
};

// Poderes heroicos agrupados por alvo; os que não estão aqui são pessoais.
const HEROIC_GROUPS = {
  i: "Cometa|Desalmado|Golpe Tempestuoso|Mira Perfeita|Pilhar|Previsível!|Retórica Desarmante|Sumir|Vulcão|Corte Triplo|Flecha Dupla|Floresta de Ferro|Golpe Pulverizador|Guarda Mágica|Mira Arcana|Momento Fugaz|Tabula Rasa|Teia de Aranha|Tiroteio|Descarga de Ondas Mentais|Magicanhão Quântico|Ou Vai ou Racha|Pisar no Calo|Soldado Arcano|Sonho Partido|Varredura Rápida|Caçador Silencioso|Golpe Valente|Manipular Magia|Tranquilidade Efêmera|Anatomista|Ceifeiro do Pesar|Instinto Assassino|Lido Como um Livro|Mestre de Duelos|Papinho Amigável|Preto e Branco|Voz da Bruxaria|Espinhos Arcanos|Boca Suja|Arma Oculta|Sanduíche de Soco|Miasma|Pavonear|Feitiçaria Perfurante|Titã Estremecedor|Vejo Você no Inferno|Estoque Excedente|Análise Minuciosa|Mestre das Armadilhas",
  a: "Esperança|Levanta a Cabeça!|Palavras de Sabedoria|Bênção Sombria|Sementes do Renascimento|Táticas Versáteis|Palavras de Luz",
  sa: "Melhoria|Música Tema|Trilha Épica|Campo Psíquico|Isca Chamariz|Sincronização Dinâmica|Dosagem Precisa|Poder dos Cinco Mananciais|Multifunção|Sacrifício Arcano|Tática da Asa Quebrada|Pinceladas Largas|Dança em Grupo|Defensor Profético|Dispensa Crepuscular|Êxtase Vampírico|Presença Inspiradora",
  si: "Sobrecarga Explosiva|Corte Infernal|Rito Proibido|Fūma Shuriken|Quebra-Armas|Invocação em Cascata|Ceifador Dimensional",
  ai: "Repetição|Luar Purificador|Dragão Empalador|Poder da Amizade",
  sai: "Matemágica|Tela em Branco|Especialidade da Casa|Refração Auramante|Rodízio|Constelação da Cruz Austral|Fagomago|Fluxo de Yin e Yang|Maestria de Ofuda|Repintura|Investigador de Batalha|Ascensão Psíquica|Roda da Lua e do Sol|Taumaturgo",
  n: "Nascimento da Crueldade",
};
const HEROICS = Object.fromEntries(Object.entries(HEROIC_GROUPS).flatMap(([code, names]) => names.split("|").map((n) => [n, code])));

// Feitiços que fogem da regra geral (ver spellTargets).
const SPELLS = { Dispel: "sai", Gamble: "sai" };

const toTargets = (code) => ({ self: code.includes("s"), ally: code.includes("a"), enemy: code.includes("i"), npc: code.includes("n") });

/** Textos escritos pela pessoa: procura as palavras, já que não há livro para conferir. */
function guess(text) {
  const t = String(text || "").toLowerCase();
  const ally = /aliad[oa]s?\b|companheir[oa]s?\b|outros? pj|grupo inteiro/.test(t);
  const enemy = /inimig[oa]s?\b|advers[aá]ri[oa]s?\b|oponentes?\b/.test(t);
  const self = /\bvocê (?:recebe|recupera|ganha|fica|causa|torna-se|sofre|tem)\b|\bem si\b|\bvocê e\b|\bvocê ou\b/.test(t) || (!ally && !enemy);
  return { self, ally, enemy, npc: false };
}

/** { self, ally, enemy, npc } de uma habilidade da ficha. */
export function skillTargets(skill, description) {
  if (skill?.heroic) {
    const code = HEROICS[skill.skillName];
    if (code) return toTargets(code);
    return skill.known ? toTargets("s") : guess(description ?? skill.description);
  }
  if (skill?.description === "ArcaneRegenerationRework_desc") return toTargets("sa");
  const code = !skill?.isHomebrew && SKILLS[skill?.skillName];
  return code ? toTargets(code) : guess(description ?? skill?.description);
}

export const hasSkillTarget = (name) => !!SKILLS[name];
export const heroicTargetNames = () => Object.keys(HEROICS);

const clean = (s) => String(s || "").trim().toLowerCase();

/** { self, ally, enemy, npc } de um feitiço da ficha (o nome gravado pode ser o traduzido). */
export function spellTargets(spell, t = (x) => x) {
  const target = clean(t(spell?.targetDesc || ""));
  if (spell?.spellType === "gamble") return toTargets(SPELLS.Gamble);
  const book = spellList.find((s) => clean(s.name) === clean(spell?.name) || clean(t(s.name)) === clean(spell?.name));
  if (book && SPELLS[book.name]) return toTargets(SPELLS[book.name]);
  if (spell?.isOffensive) return toTargets("i");
  if (/^(pessoal|self|você|voce|o conjurador|si mesmo)\b/.test(target)) return toTargets("s");
  if (/inimig/.test(target)) return toTargets("i");
  if (/aliad/.test(target)) return toTargets(/você|voce/.test(target) ? "sa" : "a");
  return toTargets("sa");
}
