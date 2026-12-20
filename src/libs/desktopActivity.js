// Texto do Discord Rich Presence para cada página do site.
// `name` vem vazio quando a pessoa prefere não mostrar nomes.
const PAGES = [
  [/^\/pc-gallery\/[^/]+|^\/character-sheet\//, (n) => (n ? `Na ficha de ${n}` : "Numa ficha de personagem")],
  [/^\/pc-gallery/, () => "Escolhendo um personagem"],
  [/^\/npc-gallery\/[^/]+/, () => "Criando um NPC"], // sem nome: pode ser surpresa do mestre
  [/^\/(npc-gallery|npc-compedium)/, () => "Vendo NPCs"],
  [/^\/battle/, () => "Em combate com a mesa"],
  [/^\/combat-sim\/[^/]+/, () => "Conduzindo um combate"],
  [/^\/combat-sim/, () => "Preparando combates"],
  [/^\/(groups|join)/, (n) => (n ? `Na mesa: ${n}` : "Na página da mesa")],
  [/^\/gm/, () => "Preparando a sessão"],
  [/^\/generate/, () => "Criando itens"],
  [/^\/roller/, () => "Rolando dados"],
];

export function activityFor(pathname, name = "") {
  const hit = PAGES.find(([re]) => re.test(pathname));
  return { details: hit ? hit[1](name) : "Na tela inicial", state: "Fabula Ultima" };
}
