// Material de teste oficial de Fabula Ultima (versão de 1º de outubro de 2026).
// São regras ainda em teste: mudam de uma versão para outra.
//
// Os textos são RESUMOS escritos para o Aniquimator, não cópia do documento.
// "page" é a página impressa no PDF.

export const PLAYTEST_LABEL = "Material de teste (out/2026)";

/** Arcanista e a versão revisada contam como a mesma classe para requisitos. */
export const baseClass = (name) => (name === "Arcanist-Rework" ? "Arcanist" : name);

const h = (name, page, classes, requirement, description) => ({ name, book: "playtest", page, classes, requirement, description });

export const playtestHeroics = [
  h("Treino de Categoria", 9, [], "", "Escolha uma categoria de arma: adaga, arcana, arco, arma de fogo, arremesso, espada, lança, luta, malho ou pesada. Você pode equipar armas marciais dela, tem +2 em Precisão com elas e seus ataques com elas causam +5 de dano. Esses ataques não somam o dano de Ataque Poderoso nem de Tiro Poderoso."),
  h("Espinhos Arcanos", 8, ["Arcanist"], "", "Quando um inimigo tirar PV de você com ataque, feitiço ou ação de habilidade e você estiver fundido a um Arcano, cause 5 de dano a ele depois que o efeito se resolver. O dano é físico ou de um tipo ao qual o Arcano lhe dá Resistência."),
  h("Investigador de Batalha", 8, ["Commander", "Loremaster"], "", "Ao fazer um teste para examinar criatura, item ou local em conflito, você pode memorizar o Resultado Alto (uma vez até seu próximo turno). Quando uma fonte causar dano a criaturas que você vê, gaste um valor memorizado: ela causa esse tanto a mais a cada uma, ou esse tanto a menos (antes das Afinidades). Os valores somem no fim da cena."),
  h("Pinceladas Largas", 8, ["Symbolist"], "", "Ao usar Simbolismo em conflito e pôr o símbolo em você ou em um aliado, gaste até 30 PM: a cada 10 PM, uma cópia vai para outro aliado que você veja. Cada cópia conta no seu limite de símbolos. O ataque livre de Simbolismo ganha multi (2)."),
  h("Bênção Sombria", 9, ["Darkblade"], "", "Ao perder PV pelo seu Golpe das Sombras sem cair a 0, cada aliado na cena recupera a quantia perdida + seu NH em Golpe das Sombras. São 10 PV a mais a partir do 30º nível."),
  h("Artista da Detonação", 9, ["Tinkerer"], "ter Engenhocas (alquimia básica)", "Ao criar uma poção por alquimia, os efeitos 3 a 8 da tabela estão sempre disponíveis. O dano de poções avançadas e superiores ignora Resistências. Ao passar em um teste de relógio usando explosivos, pólvora ou pirotecnia, mexa em 1 seção a mais."),
  h("Chef de Masmorra", 10, ["Gourmet"], "", "Você sempre sabe a espécie das criaturas que vê. Ao cozinhar em conflito, inimigos visíveis servem de ingrediente, uma vez por cena cada: planta é amarga, construto é salgado, demônio é azedo, morto-vivo é doce, elemental é umami e monstro tem o gosto que você quiser (feras e humanoides não servem).\n\nAo descansar a um dia ou mais de qualquer povoado, escolha: 3 ingredientes de gosto aleatório; ou uma comida ou bebida consumível com custo de materiais de até 400, pronta e sem gastar nada."),
  h("Aprendiz Veloz", 10, ["Chimerist", "Wayfarer"], "", "Uma vez por cena de conflito, quando outro PJ que você vê usar uma ação para lançar um feitiço ou ativar uma habilidade que você não tem, aprenda-a até o fim da cena (vale para Heroicas). Feitiços ofensivos usam os Atributos da sua Imitação Mágica ou os do dono. Habilidades vêm com NH 1 e sem os benefícios de aquisição, como companheiro, tons ou volumes."),
  h("Boca Suja", 11, ["Fury"], "ter Provocar", "Depois de Provocar um inimigo com sucesso em conflito, use Provocar de novo sem gastar PM contra outro que você ainda não tentou neste turno, e continue enquanto tiver sucesso. Quando um inimigo enfurecido acertar você com ataque ou feitiço ofensivo, recupere 5 PM."),
  h("Fūma Shuriken", 11, ["Sharpshooter"], "ter Barragem", "Suas armas de arremesso de duas mãos também contam como armas de fogo. Uma vez por turno, ao acertar com uma delas, escolha 1 opção (2 se não for ataque livre):\n- +5 de dano;\n- o dano vira ar;\n- o próximo ataque com ela nesta cena ganha multi (2);\n- +2 em Defesa e Defesa Mágica até seu próximo turno, usar isto de novo ou largar a arma;\n- preencha ou apague 1 seção de um relógio."),
  h("Dança em Grupo", 12, ["Chanter", "Dancer"], "", "Me Acompanhe funciona em qualquer aliado que você veja, mesmo sem Laço. Ao usá-la em uma dança que não seja a da Hidra, você pode estender a dança a todos os aliados visíveis no lugar do efeito normal. Quando aliados sofrerem em conflito um dano ao qual sua dança ou seu verso dá Resistência, encerre esse efeito neles para dar Imunidade ao tipo até o fim do turno, já valendo para esse dano."),
  h("Quebra-Armas", 12, [], "ter níveis em Atirador e/ou Mestre de Armas", "Com uma arma personalizada mutável que tenha uma forma corpo a corpo e outra à distância, use Quebra-ossos e Contra-ataque na forma à distância, e Fogo Cruzado e Tiro de Aviso na corpo a corpo. Quebra-ossos e Tiro de Aviso não valem no mesmo ataque.\n\nInimigos atingidos por uma dessas duas com arma corpo a corpo ficam **rompidos** até o fim da cena: o próximo dano que não venha de ataque corpo a corpo causa +5 e encerra o efeito."),
  h("Saber Herbalista", 12, ["Floralist"], "", "Ao usar Jardinagem Marcial, no lugar do ataque livre ou do feitiço você pode: Estudar de graça, com bônus igual ao seu NH em Jardinagem Marcial; ou usar Inventário de graça para criar um elixir, remédio ou tônico."),
  h("Arma Oculta", 13, ["Pilot", "Rogue"], "ter Golpe Baixo ou Veículo Pessoal", "Escolha ao adquirir: abalado, atordoado, fraco ou lento. Quando um aliado tirar PV de inimigos visíveis e ao menos um for Vulnerável ao tipo do dano, escolha um deles: ele perde metade do seu nível + 2 × o maior NH entre Golpe Baixo e Veículo Pessoal em PV e sofre a condição escolhida. Depois de usada em conflito, ninguém do grupo usa de novo até seu próximo turno."),
  h("Força Humilde", 13, [], "", "Escolha dois Atributos diferentes: seus testes de Precisão com armas não marciais podem usá-los. Com um cajado básico como única arma equipada, ele também conta como espada, lança, luta e pesada, e seus ataques com ele causam +10 de dano. Ataques com armas improvisadas causam +5, e a arma pode não ser destruída."),
  h("Alquimia Interior", 13, ["Fury"], "", "Resistir passa a aceitar qualquer Atributo e também recupera PM: 5 + (NH em Resistir × a força do seu Laço mais forte). Na primeira vez que você causar dano até o fim do seu próximo turno, some seu NH em Resistir."),
  h("Presença Inspiradora", 14, ["Orator"], "", "Uma vez por turno, ao usar Confio em Você no teste de ataque ou feitiço ofensivo de um aliado, faça-o causar +5 de dano. Quem for alvo de Aliado Inesperado pode virar **seguidor** do grupo até vocês ganharem outro: é um NPC sem ficha, com um benefício passivo ou uma habilidade de 2 ou 3 usos por conflito, criado pela mesa com a palavra final do mestre."),
  h("Sou Só um Humilde Mercador!", 14, ["Merchant", "Tinkerer"], "", "Depois de ver o resultado de um ataque ou feitiço ofensivo que mira você, gaste 2 PI: +20 em Defesa e Defesa Mágica até o fim do turno. Não pode ser usada de novo até o início do seu próximo turno."),
  h("Sanduíche de Soco", 14, ["Gourmet"], "ter Garfo e Faca", "O ataque livre de Culinária ganha multi (2) se você combinou até 2 ingredientes. Se a iguaria também não tiver efeito que cause dano, o ataque causa +5."),
  h("Miasma", 15, ["Chimerist", "Elementalist"], "", "Você aprende o feitiço proibido **Miasma** (ofensivo, 20 PM, uma criatura, instantâneo). Escolha ao adquirir se ele usa 【AST + VON】 ou 【VIG + VON】. Causa 【RA + 30】 de dano de veneno que ignora Resistências. Se o Resultado Alto for 8 ou mais, ou se você tiver Patogênese, o alvo fica envenenado."),
  h("Repintura", 15, ["Symbolist"], "", "Depois de pôr um símbolo em conflito, escolha um dos alvos que já tinha um símbolo seu. Ele faz um ataque livre; ou recupera 10 PM; ou fica atordoado; ou fica lento."),
  h("Pavonear", 15, ["Dancer"], "", "Sua Dança do Pavão pode ter outro efeito: escolha uma criatura que veja você e esteja com alguma condição. Até seu próximo turno, ela tem de incluir você entre os alvos dos ataques e feitiços ofensivos dela, se puder."),
  h("Feitiçaria Perfurante", 16, ["Elementalist"], "", "Uma vez por turno, ao somar 10 PM ou mais com Cataclismo a um feitiço ofensivo de alvo único, o bônus de dano sobe +5 e o dano ignora Resistências (se já ignorava, ignora também Imunidades). Se acertar, escolha: derrubar um alvo voador; abalado; fraco; sem Guarda no próximo turno dele; ou sem ataques livres até o fim deste turno."),
  h("Defensor Profético", 16, ["Entropist", "Guardian"], "", "Seus PV máximos sobem no valor do seu dado base de Astúcia. Você ganha 1 **Ponto de Profecia** no começo de cada rodada par, e 1 no início do conflito se tiver Divinação. Eles somem no fim da cena.\n\nQuando aliados forem ameaçados por um mesmo perigo, gaste 1 ponto para ficar no lugar de todos, antes ou depois dos testes. Você sofre o efeito uma vez por criatura ameaçada, cada uma resolvida à parte."),
  h("Ascensão Psíquica", 17, ["Esper"], "", "Suas armas equipadas também contam como arcanas. No fim do seu turno, com o Relógio Mental cheio, escolha:\n- você e os aliados na cena se curam de abalado, atordoado e enfurecido;\n- você e os aliados na cena recuperam 5 PV e 5 PM;\n- todo inimigo na cena fica abalado e atordoado;\n- o mestre revela as Afinidades atuais do seu foco cognitivo."),
  h("Postura Punitiva", 17, ["Weaponmaster"], "", "Ao usar Guarda, se não guardou no turno anterior, escolha ataques à distância ou feitiços ofensivos. Até seu próximo turno:\n- Contra-ataque vale para todo ataque corpo a corpo contra você, acerte ou erre, par ou ímpar;\n- vale também para o que você escolheu;\n- causa +5 de dano se o golpe acertou você."),
  h("Titã Estremecedor", 18, ["Guardian", "Pilot"], "", "Seu veículo de chassi montaria pode ter 2 módulos de arma ativos. De armadura marcial, use uma ação e 30 PM: 20 de dano de terra ou físico a todo inimigo visível; quem perder PV fica sem ataques livres até o início do próximo turno dele.\n\n+10 pilotando um mecha, ou com dois escudos e sem montaria (o exoesqueleto pode). Mais +10 a partir do 30º nível."),
  h("Refrão", 18, ["Chanter"], "", "Quando o início do seu turno fosse encerrar seu verso animado, vibrante ou solene, gaste 20 PM: ele dura até o início do seu turno seguinte, ou até você cantar outro verso."),
  h("Invocação em Cascata", 18, ["Invoker"], "NH 2 em Invocação", "No lugar do ataque livre de Cascata contra um inimigo, faça de graça uma invocação que não seja praga, mirando só ele. O dano vira do tipo causado pelo aliado, e depois toda praga no alvo acaba."),
  h("Vejo Você no Inferno", 19, ["Darkblade"], "", "Com PV abaixo do máximo, use uma ação e 20 PM: um inimigo visível sofre dano de trevas igual a 10 + metade dos PV que lhe faltam. O tipo não pode mudar e ignora Resistências, Imunidades e Absorções."),
  h("Sementes do Renascimento", 19, ["Floralist"], "", "Quando aliados visíveis caírem a 0 PV, se houver uma magissemente no jardim e 2 ou mais seções cheias no Relógio de Germinação, retire-a e esvazie o relógio: um deles fica com 1 PV. Sempre que uma magissemente sair do jardim com 3 ou mais seções cheias, recupere 20 PM."),
  h("Salto Celeste", 19, [], "conhecer Golpe de Sobrevoo; só um PJ do grupo pode ter", "Ação e 10 PM para ficar no ar: ninguém vê você, e seus ataques corpo a corpo alcançam alvos que normalmente não alcançariam. No início do seu turno você desce e, até o fim dele, Golpe de Sobrevoo não custa PM. Se atacar com lança por ele nesse turno, ganha multi (2) e causa mais +10."),
  h("Mutação Estabilizada", 20, ["Mutant"], "ter Teriomorfose", "Aprenda duas terioformas. Ao descansar, **estabilize** até duas (nunca polípoda; só uma entre arpátida, dinamotéria e taquitéria). Enquanto não manifestar outra, você tem os benefícios delas o tempo todo, mesmo entre cenas ou usando Guarda.\n\nManifestar também dá Resistência: anfíbia, gelo; eletrófora, raio; placófora, terra; pneumófora, ar; pirófora, fogo; toxicófora, veneno."),
  h("Estoque Excedente", 20, ["Merchant"], "", "Ação e 1 Ponto de Comércio: 25 de dano físico a todo inimigo visível (30 no 20º nível, 35 no 40º). Se destruir uma arma da mochila, o dano vira do tipo dela e causa +5."),
  h("Taumaturgo", 20, ["Spiritist"], "", "Suas armas de luta e adagas equipadas também contam como arcanas. Use uma ação para um ataque livre com arma arcana contra um só inimigo, com Resultado Alto 0 no dano; depois, lance de graça (pagando os PM) Purificar ou Curar em uma criatura, se souber o feitiço. O ataque não precisa acertar."),
  h("Análise Minuciosa", 21, ["Loremaster"], "ter Análise Rápida", "No início do seu turno em conflito, o mestre revela um Traço de uma criatura que você veja, ou a Afinidade dela com um tipo de dano que você disser."),
  h("Mestre das Armadilhas", 21, ["Wayfarer"], "", "No início do seu turno, se houver menos armadilhas na cena que 1 + seu NH em Prático, gaste 2 PI para armar uma. Anote em segredo: um tipo de dano; abalado, atordoado, fraco ou lento; e uma ação entre Ataque, Feitiço, Guarda e Habilidade.\n\nNo fim do turno de cada inimigo que fez essa ação, a armadilha dispara: 10 de dano do tipo e a condição. Elas somem ao disparar ou no fim da cena. Você também pode criar, por Projetos, armadilhas únicas (sempre consumíveis)."),
  h("Dispensa Crepuscular", 21, ["Arcanist"], "", "Ao dispensar por vontade própria, no seu turno, um Arcano que não foi invocado neste mesmo turno, escolha físico, luz ou trevas: você e os aliados visíveis têm Resistência a esse tipo até seu próximo turno."),
  h("Êxtase Vampírico", 22, ["Esper", "Mutant"], "", "Quem recuperar PV pela sua Biofagia ou pelo dom Transferência de Vida recupera mais 10 PV e ganha, até seu próximo turno: imunidade a envenenado, fraco ou lento (à escolha de quem recebe); ou Resistência a físico e veneno."),
  h("Táticas Versáteis", 22, ["Commander"], "", "O aliado de Carga de Cavalaria pode trocar o ataque livre por: Equipamento, Atrapalhar ou Estudo de graça; ou um feitiço de até 20 PM no total, pagando o custo. Se for ofensivo, o teste recebe bônus igual ao seu NH em Carga de Cavalaria e o Resultado Alto vale 0 no dano."),
  h("Ceifador Dimensional", 22, ["Entropist", "Rogue"], "ter Alta Velocidade ou Tempo Roubado", "+5 nos testes de ataques e feitiços ofensivos que incluam um inimigo em crise entre os alvos. Ao derrotar um inimigo, cure-se de todas as condições e escolha: um ataque livre com +5 de dano; ou um feitiço ofensivo de até 10 PM, de graça e sem custo. Só contra um inimigo; depois, só volta no seu próximo turno."),
  h("Roda da Lua e do Sol", 23, ["Invoker"], "ter Invocação", "Em conflito você ganha o manancial da **Lua** nas rodadas ímpares e o do **Sol** nas pares.\n\n**Lua** (trevas): Explosão, 20 de dano de trevas; Praga, o alvo sofre +5 de toda fonte de luz até seu próximo turno; Sussurro, Resistência a gelo, terra, trevas ou veneno; Meia-noite, cura envenenado, fraco e lento.\n\n**Sol** (luz): Explosão, 20 de dano de luz; Praga, o alvo sofre +5 de toda fonte de trevas; Riso, Resistência a ar, fogo, luz ou raio; Meio-dia, cura abalado, atordoado e enfurecido."),
  h("Palavras de Luz", 23, ["Orator", "Spiritist"], "", "Ao fazer aliados recuperarem PV em conflito, escolha um deles e até duas opções, até seu próximo turno: ele fica imune a uma condição à sua escolha; e/ou todo dano que ele causar vira luz (fixo) e ignora Resistências."),
  h("Revelação (Arcanista revisado)", 32, ["Arcanist-Rework"], "", "Você se vincula a um Arcano novo, criado com o grupo, um pouco mais forte que o normal e exclusivo seu. Em crise, ao invocar com as duas opções de Invocação Rápida, o efeito de dispensar continua disponível (você ainda espera seu próximo turno para dispensar)."),
];

/* ---------- Variantes de habilidades de classe ---------- */

/** Ocupam o lugar da habilidade `of` na ficha; `as` mantém o nome do livro, para as contas do site. */
export const SKILL_VARIANTS = [
  { of: "Frenzy", skillName: "Brave Brawler", maxLvl: 3, description: "BraveBrawler_desc", page: 36, hint: "Precisão com armas de briga e soco mais forte" },
  { of: "Frenzy", skillName: "Meteor Slam", maxLvl: 3, description: "MeteorSlam_desc", page: 37, hint: "Golpe certeiro que tira ataques livres e Guarda" },
  { of: "Bodyguard", skillName: "Agile Defender", maxLvl: 4, description: "AgileDefender_desc", page: 37, hint: "Proteger esquivando, sem armadura marcial nem escudo" },
  { of: "Stolen Time", skillName: "Second Slicer", maxLvl: 4, description: "SecondSlicer_desc", page: 37, hint: "Ataque que deixa lento e rouba PM; melhor com adaga" },
  { of: "Spell Mimic", skillName: "Spell Buffet", maxLvl: 6, description: "SpellBuffet_desc", page: 36, hint: "Devora a essência de inimigos feridos" },
  { of: "Gadgets", skillName: "Gadgets", maxLvl: 5, description: "GadgetsBranching_desc", page: 38, label: "Engenhocas com tecnomagia ramificada", hint: "Magisferas e armamento viram ramos separados" },
  { of: "Theriomorphosis", skillName: "Theriomorphosis", maxLvl: 6, description: "TheriomorphosisVariant_desc", page: 40, label: "Teriomorfose de custo fixo", hint: "20 PV e um ataque livre junto da transformação" },
];

/** O que a ficha já usa do material de teste (continua valendo mesmo com `player.playtest` desligado). */
export function playtestInUse(player, t = (x) => x) {
  const out = new Set();
  const heroics = new Set(playtestHeroics.map((x) => x.name));
  (player?.classes || []).forEach((c) => {
    if (c.name === "Arcanist-Rework") out.add(t(c.name));
    (c.skills || []).forEach((s) => {
      const v = SKILL_VARIANTS.find((x) => x.description === s.description);
      if (v) out.add(v.label || t(v.skillName));
    });
    if (heroics.has(c.heroic?.name)) out.add(c.heroic.name);
  });
  if (["weapons", "armor", "shields"].some((k) => (player?.[k] || []).some((x) => x?.rework || isReworkBase(x?.base)))) out.add("equipamento com regras revisadas");
  return [...out];
}

/** Base de equipamento que só existe nas regras revisadas (exemplo: a túnica de combate). */
export const isReworkBase = (base) => /\(rework\)/i.test(base?.name || "");

/**
 * Opções para uma habilidade da ficha: a do livro e as variantes dela. Vazio quando não há escolha.
 * Com o playtest desligado, só quem já usa uma variante vê as opções: a dele e a volta para o livro.
 */
export function variantsOf(skill, bookSkills, playtest = true) {
  const now = SKILL_VARIANTS.find((v) => v.description === skill?.description);
  const of = now?.of || skill?.skillName;
  const list = SKILL_VARIANTS.filter((v) => v.of === of && (playtest || v === now));
  const book = bookSkills?.find((s) => s.skillName === of);
  if (!list.length || !book) return [];
  return [{ ...book, book: true, hint: "Como está no livro" }, ...list].map((v) => ({ ...v, current: v.description === skill.description }));
}

export const THERIO_VARIANT = "TheriomorphosisVariant_desc";

/* ---------- Regras opcionais ---------- */

/** [título, grupo, página, resumo em Markdown] */
export const OPTIONAL_RULES = [
  ["Iniciativa sem teste", "Combate", 34, "Sem vilão na cena, os jogadores começam. Com um ou mais vilões, começa o lado inimigo. Bônus, penalidades e poderes de Iniciativa deixam de existir, e a túnica de combate passa a dar **+2 de Defesa e +0 de Defesa Mágica**.\n\n*No painel de combate, escolha o lado em \"Quem começa?\".*"],
  ["Dano crítico", "Combate", 35, "Um sucesso crítico em ataque ou feitiço ofensivo causa **+5 de dano**, além da oportunidade."],
  ["Linha de frente e retaguarda", "Combate", 41, "No começo de cada rodada, cada PJ e aliado escolhe a linha. A **frente** não muda nada. Na **retaguarda**:\n- você sofre 5 de dano a menos e causa 5 a menos em ataques corpo a corpo (antes das Afinidades; a redução não soma com outras);\n- sua Guarda não cobre ninguém;\n- efeitos como Provocar não obrigam inimigos a mirar você;\n- o mestre pode dificultar Atrapalhar e Objetivo que dependam de estar perto.\n\nSe a retaguarda tiver tanta gente quanto a frente, ou mais, todos vão para a frente. Quem se rendeu não conta."],
  ["Rendição mais leve", "Combate", 43, "Use uma ou as duas:\n- **0 PV só em conflito:** fora de conflitos, os PV de um PJ não caem abaixo de 1.\n- **A esperança é a última que morre:** as consequências só vêm no fim do conflito, e só se todos os PJs da cena se renderam ou se sacrificaram. O mestre aplica uma só, para um PJ ou para todos. Cada rendição ainda rende 2 Pontos de Fabula."],
  ["Precisão de arma rara", "Itens raros", 34, "Por 100 z, some +1 à Precisão da arma, mesmo que ela já tenha bônus, até o máximo de **+2**."],
  ["Dano de arma rara", "Itens raros", 35, "O aumento de +4 de dano por 200 z só fica disponível a partir do **20º nível** do grupo, a não ser que a arma venha de uma Peculiaridade."],
  ["XP de Pontos de Fabula", "Campanha", 35, "Divida os Pontos de Fabula gastos na sessão pelo número de PJs, como sempre, mas **guarde o resto** e some aos gastos da próxima sessão."],
  ["Habilidade Heroica na criação", "Campanha", 5, "Cada PJ começa com uma Habilidade Heroica extra. Em troca, não ganha nenhuma ao dominar a primeira classe.\n- Se ela exige classe dominada, basta ter níveis em uma dessas classes; os outros requisitos continuam.\n- Dois PJs não podem escolher a mesma.\n- Ficam de fora: Ataque Poderoso, Bolsos Fundos, Feitiço Poderoso, PI Extras, PM Extras, PV Extras, Revelação e Tiro Poderoso."],
  ["Cenas de descanso limitadas", "Campanha", 42, "Depois de uma cena de descanso, o grupo só tem outra quando alguém subir de nível, alguém se sacrificar ou um vilão escalar. Descansar ainda recupera PV, PM e condições, e oportunidades ainda criam Laços."],
  ["Pontos de Aplauso", "Campanha", 42, "Cada jogador começa a sessão com 1 ponto para dar a outro que tornou um momento memorável. Os pontos **recebidos** podem ser gastos no lugar de Pontos de Fabula e não geram XP. O mestre não dá nem recebe, e o que sobrar some no fim da sessão. Se alguém não gostar, a mesa para de usar."],
  ["Projetos cinematográficos", "Campanha", 44, "**Rápidos:** fora de conflito, quem tem Projetos monta em segundos um consumível de potência menor ou média, com área individual, pequena ou grande. Pague o custo em zênites ou materiais e use um ingrediente especial.\n\n**Lentos:** uma vez por descanso, o grupo conclui uma invenção de até **1.000 z** em materiais. O limite sobe 1.000 em um lugar que ajude e dobra ao adaptar ou consertar algo que já existe.\n\n**Visionário (até NH 5):** projetos rápidos custam NH × 100 z a menos; nos lentos, o limite sobe NH × 200 z e NH × 100 z dos materiais saem de graça. Não há ajudantes contratados."],
];
