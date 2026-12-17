// Ferramentas do mestre. Textos são RESUMOS próprios do Livro Básico
// (p. 106-111, 260-264), do Guia do Mestre (p. 22-35) e do Atlas: Techno Fantasia (p. 78-79).
import { tierValue } from "./projects";

export const pick = (l) => l[Math.floor(Math.random() * l.length)];
export const rollDie = (n) => Math.floor(Math.random() * n) + 1;

// ---------- Viagem ----------
export const THREATS = [
  { key: "min", name: "Mínima", die: 6, ex: "aldeias, cidades, áreas protegidas" },
  { key: "low", name: "Baixa", die: 8, ex: "pradarias, estradas patrulhadas" },
  { key: "mid", name: "Média", die: 10, ex: "bosques, colinas, rios" },
  { key: "high", name: "Alta", die: 12, ex: "florestas, montanhas, pântanos, mar aberto" },
  { key: "max", name: "Muito alta", die: 20, ex: "desertos, selvas, vulcões, ermos gelados" },
];
export const travelResult = (n) => (n === 1 ? "discovery" : n >= 6 ? "danger" : "calm");

export const DANGERS = [
  "Um fenômeno mágico distorce o lugar. O grupo faz um teste em grupo para passar sem sofrer dano fraco do tipo do fenômeno; Resistência ajuda. Pode haver elementais hostis.",
  "O transporte do grupo quebra. É preciso improvisar um conserto, projeto ou ritual, ou buscar peças numa aldeia que também tem problemas.",
  "Longe dali, o vilão avança. Narre uma cena de mestre ou preencha 2 seções de um relógio dele.",
  "Alguém furta um item essencial do grupo: fera, ladrão ou espião do vilão. Quem sabe ele vire um aliado.",
  "Feras ou plantas da região atacam. Dá para lutar ou para acalmá-las.",
  "Uma barreira fecha a estrada. Para passar: dinheiro, permissão ou laços com uma ordem local.",
  "A lenda era verdade: uma aparição surge na névoa. Como dar paz a essas almas?",
  "Uma praga estranha invade as bagagens. Sem uma solução, como um teste em grupo, cada personagem perde 3 PI.",
  "Uma patrulha inimiga vê o grupo e parte em perseguição.",
  "Um PJ aleatório é envenenado e só se cura com um projeto, um ritual ou alguém que saiba tratar o veneno.",
  "Alguém entregou a posição do grupo. Um vilão menor chega para dar uma lição.",
  "As montarias empacam de medo. O que elas sentiram?",
  "Alguém em fuga pede socorro. Quem o persegue é perigoso, e ajudar rende recompensa ou aliado.",
  "Caçadores de recompensas, fortes e teimosos, estão no rastro do grupo.",
  "O grupo acaba no campo de testes de um vilão, bem na hora de estrear a nova arma.",
  "Um velho campo de batalha: construtos e mortos-vivos ainda cumprem a última ordem.",
  "Uma criatura mágica poderosa prende o grupo e só o solta depois de um favor \"simples\".",
  "Um povoado próximo está sob ataque. Socorrer ou seguir viagem: as duas escolhas custam caro.",
  "Uma criatura gigantesca domina a região corrompida. Enfrentá-la é loucura; é hora de fugir.",
  "Uma força que se diz aliada do grupo maltrata os moradores.",
];
export const DISCOVERIES = [
  "Uma mina abandonada, com materiais para projetos e rituais e o protótipo de uma arma rara.",
  "Uma fonte onde o rio das almas corre livre. Rituais ali revelam memórias antigas.",
  "Um mercador com a montaria carregada oferece 20% de desconto.",
  "Um túnel antigo liga dois pontos do mapa separados por um obstáculo. Numa parede caída, vê-se uma cidade soterrada.",
  "Um admirador do grupo insiste em ajudar ou dar um item raro.",
  "Um monstro sábio e entediado troca informações por uma boa história. Quimeristas podem aprender feitiços.",
  "Uma estalagem segura e confortável. A dona, ex-combatente, aposta que ninguém do grupo a vence.",
  "Uma montaria perdida ou um veículo largado, que volta à ativa com cuidado.",
  "Rebeldes novatos liderados pela filha de um nobre. Ajudá-los rende aliança ou itens raros.",
  "Ruínas entre as árvores ou a névoa: perigosas, mas com a resposta de um mistério e um tesouro, talvez um Arcano.",
  "Numa aldeia isolada, um ferreiro aplica qualquer característica em armas, armaduras e escudos. As de 1.000 z ou mais pedem ingredientes raros.",
  "Uma caravana de artistas segue para uma cidade dominada por um vilão e pode levar o grupo escondido.",
  "Uma bruxa reclusa, alheia à política, recebe bem as visitas e tem ingredientes e informações.",
  "A carcaça de uma aeronave guarda materiais misteriosos e equipamento raro, e tem morador.",
  "Fadas elementais guardam a região. Tratadas com respeito, escoltam o grupo: sem teste de Viagem no dia seguinte.",
  "Uma cartógrafa viajante vende boas informações sobre a região e pode reaparecer.",
  "Uma comunidade pacífica de construtos vende itens raros que não usa.",
  "O espírito rabugento de um guerreiro dá um item raro, ou parte do seu poder, a quem se mostrar digno.",
  "Um velho conhecido de um PJ aparece com informações e ajuda por um tempo.",
  "Viajantes de uma cidade submersa ou voadora contam como chegaram até ali.",
];

/** Transportes: multiplicador de distância por dia. [terra, entre planetas, entre estrelas] */
export const TRANSPORTS = [
  { name: "A pé", mult: [1, 0, 0] },
  { name: "Montaria terrestre", mult: [2, 0, 0], cost: 200, seats: 2 },
  { name: "Montaria aquática", mult: [2, 0, 0], cost: 500, seats: 6 },
  { name: "Montaria submarina", mult: [2, 0, 0], cost: 1000, seats: 6 },
  { name: "Montaria voadora", mult: [3, 0, 0], cost: 2000, seats: 6 },
  { name: "Veículo terrestre", mult: [2, 0, 0], cost: 600, seats: 6 },
  { name: "Veículo aquático", mult: [2, 0, 0], cost: 2000, seats: 10 },
  { name: "Veículo submarino", mult: [2, 0, 0], cost: 4000, seats: 10 },
  { name: "Veículo voador", mult: [3, 0, 0], cost: 8000, seats: 20 },
  { name: "Montaria interplanetária", mult: [3, 1, 0], cost: 3000, seats: 6 },
  { name: "Montaria interestelar", mult: [3, 2, 1], cost: 6000, seats: 10 },
  { name: "Nave interplanetária", mult: [3, 1, 0], cost: 15000, seats: 20 },
  { name: "Nave interestelar", mult: [4, 2, 1], cost: 20000, seats: 50 },
];
export const DAMAGE_TIERS = [["weak", "Fraco"], ["strong", "Forte"], ["intense", "Intenso"]];
export { tierValue };

// ---------- Masmorras ----------
export const DUNGEON = {
  concept: { name: "Lugar", list: ["Pirâmide coberta de areia", "Torre de um feiticeiro", "Cavernas interligadas", "Navio ou aeronave encalhada", "Entranhas de um colosso tecnomágico", "Cidade que sumiu dos mapas", "Catedral imensa", "Castelo fortificado", "Fábrica a vapor", "Mansão de luxo", "Ninho de monstros", "Floresta transformada em pedra", "Labirinto que ninguém lembra", "Ilha das lendas", "Poço que não acaba", "Templo debaixo d'água", "Barriga de uma criatura gigante", "Outro planeta ou dimensão", "Rede de esgotos", "Prisão"] },
  focus: { name: "No centro de tudo", list: ["Arma sagrada", "Máquina do fim do mundo", "Monstro de lenda", "Meio de conversar com um Arcano", "Ovo de um ser divino", "Passagem para uma cidade oculta", "Algo que pode mudar o mundo", "Coração ainda vivo de um vilão", "Pessoa raptada", "Mago ou bruxa de grande poder", "Informação que os heróis precisam", "Feitiço ou ritual proibido", "Chefe de uma facção inimiga", "Criatura antiga e sábia", "Alma que não descansa", "Saber que o mundo esqueceu", "Protótipo de arma tecnomágica", "Cristal elemental", "Deus ou demônio cruel", "Portal para outro mundo"] },
  dwellers: { name: "Quem vive ali", list: ["Experimentos mágicos que deram errado", "Bandidos", "Sonhos e pesadelos", "Estudiosos", "Energia elemental viva", "Bestas famintas", "Sacerdotes e fiéis", "Seres de outro mundo", "Dragonetes e lagartos", "Feras tocadas pela magia", "Seres angelicais", "Construtos tecnomágicos", "Plantas monstruosas", "Soldados treinados", "Insetos mortais em enxame", "Golens e gárgulas", "Mortos-vivos", "Cultistas de um deus antigo", "Demônios", "Guardiões leais"] },
  feature: { name: "O que marca o lugar", list: ["Partes desmoronando", "Descargas elementais", "Fornalhas e tubulações", "Escadas e corredores que se movem", "Decoração belíssima", "Tempo e espaço dobrados", "Runas e círculos mágicos", "Passagens secretas", "Uma música que nunca para", "Catacumbas", "Gravidade instável", "Vigilância por toda parte", "Espelhos mágicos", "Rios e cascatas", "Névoa tóxica ou esporos", "Calor ou frio extremo", "Ventanias repentinas", "Trechos alagados", "Poços de ácido ou lava", "Mato fechado"] },
};
export const randomDungeon = () => Object.fromEntries(Object.entries(DUNGEON).map(([k, d]) => [k, pick(d.list)]));
export const DANGER_CLOCKS = [
  { n: 4, hint: "urgente e muito provável", ex: ["Alerta geral", "Guardas a caminho", "O selo se rompe"] },
  { n: 6, hint: "provável, mas não agora", ex: ["Monstros errantes", "Névoa venenosa", "A maré sobe"] },
  { n: 8, hint: "lenta e pouco evidente", ex: ["O templo desaba", "Falha tecnomágica", "O ritual termina"] },
];

// ---------- Recompensas (Livro Básico, p. 264) ----------
const REWARDS = [[40, Infinity, [2000, 3000, 4000]], [30, 2000, [1600, 2400, 3200]], [20, 1500, [1000, 1500, 2000]], [10, 1000, [800, 1200, 1800]], [0, 500, [500, 750, 1000]]];
export function reward(lvl, pcs) {
  const [, max, avg] = REWARDS.find(([l]) => lvl >= l);
  return { max, budget: avg[Math.max(0, Math.min(2, pcs - 2))] };
}
/** Sugere itens raros dentro do orçamento; o resto vira zênites. */
export function suggestTreasure(items, { max, budget }, count = 2) {
  const out = [];
  let left = budget;
  for (let i = 0; i < count; i++) {
    const ok = items.filter((x) => x.cost <= Math.min(max, left) && x.cost >= 300 && !out.includes(x));
    if (!ok.length) break;
    const it = pick(ok);
    out.push(it);
    left -= it.cost;
  }
  return { items: out, zenit: left };
}

// ---------- Truques e poderes de inimigos (Guia do Mestre, p. 22-25) ----------
export const TRICK_WHEN = ["Sofre dano de um tipo específico", "Entra em crise pela primeira vez na cena", "Um aliado dele perde PV ou é derrotado", "Sofre uma condição específica pela primeira vez", "Começa o primeiro (ou o último) turno da rodada", "Um PJ recupera PV (ou PM)", "Um PJ recebe um feitiço de duração \"Cena\"", "Um PJ usa poção, fragmento elemental ou magisfera"];
export const TRICK_THEN = [
  "Muda de postura: cada uma dá um ataque básico próprio e uma Vulnerabilidade temporária.",
  "Inverte as Afinidades: o que resistia vira Vulnerabilidade, e o contrário também.",
  "Copia em si mesmo o que o ativou, bom ou ruim. Os PJs podem virar isso contra ele.",
  "Gasta a próxima ação carregando um golpe: dano forte em todos os inimigos no fim da rodada. Enquanto carrega, ganha uma Vulnerabilidade que, explorada, interrompe tudo.",
  "Tira um pouco de PV ou PM de todos na cena, inclusive dele.",
  "Devolve um pouco de PV ou PM a todos na cena, inclusive a ele.",
  "Sofre dano fraco (ou forte). Em troca, crie-o com 2 (ou 3) poderes a mais, de preferência defensivos.",
  "Baixa as Defesas e ganha bônus de Precisão, Magia ou dano. Outro gatilho pode desfazer.",
  "No fim da rodada, chama um soldado frágil. Derrotá-lo fere o chefe ou causa uma condição nele.",
  "Aumenta o dado de um Atributo e diminui o de outro na mesma medida.",
];
export const ENEMY_POWERS = {
  combat: { name: "Combate", list: [
    "Ao ser atingido corpo a corpo (ou ao não ser), gasta PM e lança um feitiço ofensivo no atacante.",
    "Ao ser atingido por um feitiço ofensivo (ou ao não ser), faz um ataque básico em quem o lançou.",
    "Aura: feitiços na cena causam +5 de dano. Em crise, a aura muda: curas de PV e PM dão +5.",
    "O equipamento dele não pode ser destruído nem tirado, e ele troca de equipamento de graça uma vez por turno.",
    "O dano dele ignora as Resistências de quem tem uma condição específica.",
    "É Resistente ao dano de quem tem uma condição específica.",
    "Um ataque básico não causa dano: rouba para ele os feitiços de duração \"Cena\" do alvo.",
    "No primeiro turno da rodada, proíbe uma ação. Quem a fizer até o fim da rodada perde um pouco de PV ou PM.",
    "Ao lançar um feitiço elemental, fica Resistente àquele tipo e Vulnerável a outro, até usar de novo. Dê pistas claras.",
    "Enquanto estiver na cena, um aliado dele é Imune a um tipo ao qual seria Vulnerável."] },
  intrigue: { name: "Intriga", list: [
    "Persuadir alguém perto dele preenche 1 seção a menos no relógio (mínimo 1).",
    "Usa um ataque básico ou feitiço sem ninguém notar, além do alvo.",
    "Com uma ação, mexe 1 seção em todos os relógios da cena. Use com moderação.",
    "No fim de cada rodada, preenche ou apaga 1 seção.",
    "Com uma ação e 10 PM, difama um PJ em teste oposto de AST + VON. Se vencer, bloqueia um Traço dele até o fim da cena.",
    "Vilão: gasta Pontos de Ultima para rolar de novo evocando os Traços dos PJs. O dono do Traço fica abalado ou atordoado."] },
  chase: { name: "Disputa ou perseguição", list: [
    "Criaturas lentas nunca têm sucesso crítico em testes opostos contra ele.",
    "Quando perde um teste oposto, o PJ vencedor sofre dano fraco.",
    "Depois do primeiro turno dele na rodada, um aliado que ainda não agiu joga em seguida.",
    "Ao passar com Objetivo, pode mexer 1 seção a menos para dar −2 no próximo teste de um PJ.",
    "Até metade do relógio dos PJs estar cheia, ele não pode ser visto nem escolhido como alvo.",
    "Conhece o terreno: no fim de cada rodada, preenche ou apaga 1 seção."] },
};

// ---------- Características por origem (Guia do Mestre, p. 31-35) ----------
// [custo, efeito, só arma?]
export const QUALITY_ORIGINS = {
  air: { name: "Aérea", ex: "vento, nuvens, ruínas flutuantes", list: [
    [600, "Na mão secundária, você luta com duas armas junto com a da mão principal, mesmo de categorias diferentes. Só em armas não marciais.", 1],
    [600, "+5 de dano na primeira rodada de cada conflito.", 1],
    [800, "Depois de atingir com esta arma, faça a ação Equipamento de graça.", 1],
    [900, "Você é Resistente ao dano causado por criaturas voadoras."],
    [1000, "Feitiços com uma criatura lenta entre os alvos custam metade dos PM (exceto alvo \"Especial\")."],
    [1200, "Em conflito, fora do seu turno, você causa +5 de dano."]] },
  water: { name: "Aquática", ex: "mares, rios, peixes", list: [
    [600, "Ao reduzir um inimigo a 0 PV, sua Destreza sobe um passo até o fim do seu próximo turno (máximo d12)."],
    [800, "A Defesa do alvo conta como o dado de Vigor atual dele.", 1],
    [1000, "Depois de lançar um feitiço ofensivo, recupere PV iguais à RA do teste."],
    [1000, "Ataques com esta arma não provocam contra-ataques nem reações parecidas.", 1],
    [1200, "Quando você curar aliados, quem ficar com os PV completos recupera 5 PM."],
    [1500, "Ao atingir, anote a RA da Precisão (troca a anterior). Ao sofrer dano, reduza-o nesse valor. Zera no fim da cena.", 1]] },
  fire: { name: "Ardente", ex: "desertos, vulcões, fornalhas", list: [
    [500, "Chuva de Lâminas custa metade dos PM com esta arma.", 1],
    [600, "Golpe das Sombras com esta arma pode causar dano de fogo (fixo) em vez de trevas.", 1],
    [600, "+1 de dano para cada condição que você tiver.", 1],
    [800, "Ao evocar um Laço em um teste, recupere 5 PM."],
    [1300, "Quem for atingido não pode fazer a ação Feitiço no próximo turno.", 1],
    [1800, "Seus ataques com arcos e espadas causam +5 de dano."]] },
  corrupt: { name: "Corrupta", ex: "maldições, caos, mortos-vivos", list: [
    [600, "Com Lâmina Mágica e esta arma, o dano de trevas do feitiço ignora Imunidades e Resistências.", 1],
    [1000, "Para seus feitiços ofensivos, a Defesa Mágica do alvo conta como o dado de Vontade atual dele."],
    [1000, "Seu dano de trevas e veneno ignora Imunidades e Resistências."],
    [1000, "Feitiços com um alvo que você odeia (Laço de ódio) custam metade dos PM (exceto alvo \"Especial\")."],
    [1200, "+1 de Defesa e Defesa Mágica contra criaturas abaladas."],
    [1500, "Quem for atingido por Contra-ataque com esta arma fica envenenado.", 1]] },
  ice: { name: "Glacial", ex: "neve, geleiras, montanhas", list: [
    [600, "Ao entrar em crise pela primeira vez no conflito, cause 5 de dano de gelo a cada inimigo."],
    [1000, "Seu dano de gelo ignora Imunidades e Resistências."],
    [1000, "No início dos seus turnos em conflito, toda criatura fraca na cena perde 5 PV."],
    [1000, "+1 de Defesa e Defesa Mágica contra criaturas enfurecidas."],
    [1800, "Seu dano de gelo deixa os alvos lentos. Quem já estava lento perde 10 PM."],
    [1800, "+5 de dano contra criaturas fracas."]] },
  machine: { name: "Mecânica", ex: "construtos, fábricas, veículos", list: [
    [300, "Você pode gastar uma oportunidade para ganhar 100 z."],
    [600, "+2 de Precisão ao usar Trespassar com esta arma.", 1],
    [800, "Em Alquimia, se dois ou mais d20 saírem iguais, escolha livremente a área e o efeito."],
    [1000, "+5 de dano contra quem tem partes ou equipamento de metal.", 1],
    [1200, "Ao usar Papo de Taverna, ganhe 200 z × seu NP nele."],
    [1500, "No seu turno, atingir dois ou mais alvos carrega a arma. Se já estava carregada, ela descarrega com +10 de dano em cada um; você não a usa nem troca de equipamento até o fim do próximo turno.", 1]] },
  paradox: { name: "Paradoxal", ex: "anomalias, realidades paralelas", list: [
    [600, "+5 de dano com outra arma equipada de categoria diferente.", 1],
    [800, "Você começa cada conflito sob o feitiço Espelhar, de graça, mesmo sem conhecê-lo."],
    [1000, "Ao atingir exatamente dois inimigos, ligue-os até usar de novo: se um perder PV para um tipo a que é Vulnerável, o outro perde 5 PV.", 1],
    [1200, "Feitiços ofensivos com sucesso crítico causam +5 de dano."],
    [1500, "Quando inimigos se curarem de condições, role 1d8 e eles sofrem outra: 1–2 atordoado, 3–4 abalado, 5–6 lento, 7–8 fraco."],
    [1800, "Quem for atingido fica marcado: a próxima recuperação de PV dele falha e gasta a marca.", 1]] },
  spirit: { name: "Espiritual", ex: "almas, luz, lugares sagrados", list: [
    [600, "Fundido a um Arcano no fim do seu turno, cure-se de uma condição."],
    [800, "+1 de dano para cada Laço de afeto seu.", 1],
    [1000, "Sob um feitiço de duração \"Cena\", seu dano ignora Resistências."],
    [1000, "Com Lâmina Mágica e esta arma, o teste de Magia recebe os bônus de Precisão dela.", 1],
    [1000, "Ao dar cobertura com Guarda, o aliado recupera 5 PV."],
    [1500, "Você é Resistente a luz, trevas e veneno."]] },
  earth: { name: "Terrestre", ex: "cavernas, florestas, fósseis", list: [
    [600, "Você é Resistente ao dano de perigos do ambiente, como lava e espinhos."],
    [800, "Em crise, recupere +5 PV sempre que recuperar PV."],
    [1000, "Ao atingir com esta arma, recupere PM iguais à RA da Precisão.", 1],
    [1000, "Em conflito, quem você curar fica Resistente ao próximo dano físico até o próximo turno dele (não acumula)."],
    [1200, "+2 em rituais de elementalismo de até 60 PM."],
    [1800, "Seus ataques com armas pesadas e lanças causam +5 de dano."]] },
  thunder: { name: "Trovejante", ex: "tempestades, baterias, eletricidade", list: [
    [600, "Ao causar dano de raio com feitiço ou poder, um aliado que ainda não agiu joga logo depois de você."],
    [800, "Quando esta arma põe um inimigo em crise, todos os inimigos na cena ficam atordoados.", 1],
    [1000, "O dano extra de Cataclismo aumenta em metade do seu nível de Elementalista."],
    [1000, "Encorajar cura PV a mais, iguais à metade do seu nível."],
    [1200, "Quem atingir você corpo a corpo sofre 5 de dano de raio."],
    [1500, "Inimigos abalados feridos por esta arma perdem 20 PM.", 1]] },
};
