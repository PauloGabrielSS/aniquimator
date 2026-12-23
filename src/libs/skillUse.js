// Quando cada habilidade do catálogo se usa, para a lista "Por uso" da ficha.
// Classificação própria do Aniquimator, feita a partir dos nossos resumos (não do texto
// dos livros). Habilidades de fora do catálogo passam por guessUse(); a pessoa pode
// mudar o grupo de qualquer habilidade na ficha (campo `use` da habilidade).

export const USE_GROUPS = [
  { id: "action", label: "Ações", hint: "Gastam uma ação sua" },
  { id: "with", label: "Junto com suas ações", hint: "Somam a um ataque, feitiço, dança ou outra ação sua" },
  { id: "reaction", label: "Reações e gatilhos", hint: "Acontecem quando algo acontece, mesmo fora do seu turno" },
  { id: "outside", label: "Fora do combate", hint: "Viagem, descanso, projetos e relógios" },
  { id: "passive", label: "Sempre ativas", hint: "Valem o tempo todo, sem precisar clicar" },
];
export const USE_IDS = USE_GROUPS.map((g) => g.id);

const CATALOG = {
  action: ["Animate Weapon", "Bimagus", "Bind and Summon", "Bishop's Edict", "Bloodbending", "Boitata Constellation", "Boto Constellation", "Breach", "Cabra da Peste", "Charging Cavalry", "Chloromancy", "Cochilo Poderoso", "Cometa", "Compression Tech", "Condemn", "Constelação da Cruz Austral", "Dance", "Descarga de Ondas Mentais", "Emergency Item", "Encourage", "Esperança", "Exploit Weakness", "Faithful Companion", "Forge Quality", "Forge Spell", "Gadgets", "Gambiarra", "Golden Dog Constellation", "Invocation", "King's Castle", "Magic Cards", "Magic Symbols", "Magichant", "Magitransformation", "Manifest Weapon", "Meteor Slam", "Papinho Amigável", "Poder da Amizade", "Previsível!", "Provoke", "Queen's Gambit", "Red Arsenal", "Retórica Desarmante", "Revelação", "Saci Constellation", "Second Slicer", "See You Later", "Shadow Strike", "Soldado Arcano", "Sonho Partido", "Soul Steal", "Spell Buffet", "Stolen Time", "Symbolism", "Tela em Branco", "Teriomorfose Maior", "Theriomorphosis", "Tranquilidade Efêmera", "Unexpected Ally", "Vanguarda das Cartas", "Varredura Rápida", "Vulcão"],
  with: ["Agony", "Alma Quimérica", "Arcane Circle", "Arcane Regeneration", "Barrage", "BattleGardening", "Biophagy", "Bladestorm", "Bloody Frenzy", "Bodyguard", "Bone Crusher", "Bruxa de Aço", "Cargas Radiantes", "Cataclysm", "Cheap Shot", "Cognitive Focus", "Consume", "Crushing Chariot", "Desalmado", "Double or Nothing", "Espetáculo", "Fear Is The Key", "Flash of Insight", "Flexible Configuration", "Floresta de Ferro", "Follow My Lead", "For Whom The Bell Tolls", "Frenetic Footwork", "Gang Leader", "Genoclepsis", "Golpe Pulverizador", "Golpe Tempestuoso", "Golpe Valente", "Grande Invocação", "Guarda Mágica", "Hawkeye", "Healing Power", "Heart in the Engine", "High or Low", "Indomitable Spirit", "Isca Chamariz", "KnifeAndFork", "Knowledge Is Power", "LinkedInvocation", "Lucky Seven", "MadeWithLove", "Magic Artillery", "Matemágica", "Mira Perfeita", "Mulligan", "Música Tema", "Opportunist Strike", "Ou Vai ou Racha", "Pathogenesis", "Pisar no Calo", "Poder dos Cinco Mananciais", "Potion Rain", "Psychokinesis", "Quick Summoning", "Quick-Change", "Raízes Simbióticas", "Repetição", "Resonance", "Rondo Of Nightmare", "SaltAndPepper", "Secret Formula", "Segredo do Grande Caldeirão", "Sincronização Dinâmica", "Sound Barrier", "Spellblade", "Strong Grip", "Sumir", "Support Magic", "Tabula Rasa", "Tiroteio", "TreeOfLife", "Trilha Épica", "Truque do Caçador", "Vibrato", "Vismagus", "Wardancer", "Warning Shot", "Withstand"],
  reaction: ["Absorb MP", "Agile Defender", "Beyond The Realms Of Death", "Cancela do Lampião", "Collect Souls", "Counterattack", "Crossfire", "Ecdysis", "ExpirationDate", "Heart of Darkness", "Hemophagy", "High Speed", "Imbatível", "Lido Como um Livro", "Manipular Magia", "My Trust In You", "Nascimento da Crueldade", "Painful Lessons", "Personal Touch", "Protect", "Quick Assessment", "Redistribute Wealth", "Ripples", "Sacrifício Arcano", "Sobrecarga Explosiva", "Spell Mimic", "Sweet-talk", "Trap Card", "Tática da Asa Quebrada", "Wounded Soul"],
  outside: ["Cooking", "Dedo Verde", "Ecos Arcanos", "Graft", "IveHeardOfIt", "Jeitinho", "Manancial Interior", "Melhoria", "Navigator", "Persuasive", "Por um Futuro Melhor", "PrivateStock", "RealTreasure", "Resourceful", "Selos Rituais", "Symbolic Connection", "Tavern Talk", "TravelingCook", "Treasure Hunter", "Valhacouto", "Visionary", "Well-Traveled", "WindsOfTrade"],
  passive: ["Acromorfose Maior", "Adepto das Lâminas", "Adrenaline", "Adversidade", "Akromorphosis", "Ambidestria", "Anatomista", "Ataque Poderoso", "Batalha Incessante", "Bolsos Fundos", "Brave Brawler", "Burning Heart", "Campo Psíquico", "Caçador Silencioso", "Ceifeiro do Pesar", "Children Of The Grave", "Cloromancia Maior", "Companheiro Heroico", "Conjuração Maromba", "Corte Infernal", "Corte Triplo", "Câmera Lenta", "Dark Blood", "Defensive Mastery", "Dodge", "Domínio Quimérico", "Dosagem Precisa", "Dragão Empalador", "Dual Shieldbearer", "Ecdise Maior", "Elemental Magic", "ElementalHarmony", "Emergency Arcanum", "Enhanced Transformation", "Entropic Magic", "Enxame Rodopiante", "Especialidade da Casa", "Está Vivo!", "Fagomago", "Feitiço Poderoso", "Feitiços Extras", "Feral Speech", "Flecha Dupla", "Fluxo de Yin e Yang", "Focused", "Forja Entrelaçada", "Fortress", "Frenzy", "Heart's Impulse", "Hoplita", "Hypercognition", "Imunidade à Condição", "Instinto Assassino", "Lado a Lado", "Levanta a Cabeça!", "Luar Purificador", "Maestria de Ofuda", "Magicanhão Quântico", "Maré Crescente", "Melee Weapon Mastery", "Mestre de Duelos", "Mimeoclepse", "Mira Arcana", "Mirage", "Momento Fugaz", "Multifunção", "Muralha", "Muralha de Espinhos", "Mão de Gorila", "Nebulização", "PI Extras", "PM Extras", "PV Extras", "Palavras de Sabedoria", "Paso Doble", "Personal Vehicle", "Phantom Strength", "Pilhar", "Preto e Branco", "Psychic Gifts", "Pulso das Larvas", "Ranged Weapon Mastery", "Rasga-mortalha Constellation", "Redistribuição Aprimorada", "Refração Auramante", "Rito Proibido", "Rituais Ágeis", "Ritual Arcanism", "Ritual Chimerism", "Ritual Elementalism", "Ritual Entropism", "Ritual Spiritism", "Rodízio", "Scarlet Shield", "Sertanejo", "Siren's Song", "Spiritual Magic", "Teia de Aranha", "Tiro Poderoso", "Trained Memory", "VerdantSway", "Voz da Bruxaria", "WellspringExpansion"],
};
const BY_NAME = new Map(Object.entries(CATALOG).flatMap(([use, names]) => names.map((n) => [n, use])));
const norm = (s) => String(s || "").replace(/[*_`#]/g, "").toLowerCase().trim();
const ACTION = /\b(us[ae]r?|use|usando|gast\w*|realiz\w+|faça|fazer) (uma|a) ação|\bação (de |livre|inventário|equipamento|estudo|objetivo|guarda|feitiço|habilidade)|\buma ação\b|\bação ?[:+]|feitiço supremo/;
const SELF = /^(ao (lançar|realizar|atacar|acertar|invocar|cantar|executar|criar|usar|gerar|fazer|gastar|preencher|transformar|tirar)|depois de (cantar|executar|realizar|usar|afetar|causar|fazer)|quando você (lança|realiza|atinge|causa|usa|cria|prepara|gera|remove)|após (cantar|acertar|um de seus|uma invocação)|antes de realizar|no (início|começo|fim|final) do (seu )?turno)/;
const TRIGGER = /^(quando|sempre que|depois|após|ao |no início|no começo|no fim|no final|antes de)|em resposta|como reação/;
const OUTSIDE = /descans|viage|projeto|pousada|taverna|assentamento|mapa mundial|comércio/;

/** Palpite pelo texto, para habilidades criadas pelo grupo. */
export function guessUse(text) {
  const s = norm(text);
  const first = s.split(/(?<=[.!?])\s/)[0] || "";
  if (OUTSIDE.test(first) && !/conflito|ataque|feitiço|dano/.test(first)) return "outside";
  if (ACTION.test(first)) return "action";
  if (TRIGGER.test(first)) return SELF.test(first) ? "with" : "reaction";
  if (ACTION.test(s)) return "action";
  return "passive";
}

/** Grupo da habilidade: o que a pessoa escolheu, o do catálogo ou o palpite pelo texto. */
export function useOf(skill, desc) {
  if (USE_IDS.includes(skill?.use)) return skill.use;
  return BY_NAME.get(skill?.skillName) || guessUse(desc);
}
