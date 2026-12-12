// Catálogo de Arcanos dos livros de Fabula Ultima (edição brasileira).
//
// Os textos são RESUMOS das regras escritos para o Aniquimator, não cópia dos
// livros. Consulte o livro e a página indicados para o texto completo.
//
// Regra geral (Livro Básico, p. 180): se o efeito de dispensar causar dano,
// ele aumenta em +10 no 20º nível e em +20 no 40º nível.

export const arcanaBooks = {
  core: "Livro Básico",
  high: "Atlas: Alta Fantasia",
  codex: "Codex Extra",
};

const DMG_NOTE = " *(+10 de dano no 20º nível; +20 no 40º.)*";

const arcana = [
  // ---------------- Livro Básico (p. 181-183) ----------------
  {
    name: "Arcano da Espada",
    book: "core",
    page: 181,
    description: "A lâmina dos conquistadores e dos líderes heroicos.",
    domain: "conquista, heroísmo, liderança",
    merge: "",
    mergeDesc:
      "Seus ataques causam **+5 de dano**, e o dano deles perde o tipo e não pode receber um (não é afetado por Afinidades) enquanto estiver fundido. " +
      "Ao atacar, você pode dar ao ataque a propriedade **multi (qualquer número de alvos)**; se fizer isso, o Arcano é dispensado automaticamente depois do ataque (não conta como dispensa voluntária).",
    dismiss: "",
    dismissDesc: "Este Arcano não tem efeito de dispensar.",
  },
  {
    name: "Arcano da Forja",
    book: "core",
    page: 181,
    description: "O calor que molda o metal.",
    domain: "calor, fogo, metal",
    merge: "",
    mergeDesc: "Você tem **Resistência a fogo**. Todo dano de fogo que você causa **ignora Resistências**.",
    dismiss: "Forja ou Inferno",
    dismissDesc:
      "Escolha um: **Forja** — crie uma arma, armadura ou escudo básico (o anterior criado assim desaparece); uma arma criada assim causa dano de fogo em vez de físico. " +
      "**Inferno** — cause **30 de dano de fogo** a qualquer número de criaturas que você possa ver, ignorando Resistências." +
      DMG_NOTE,
  },
  {
    name: "Arcano da Geada",
    book: "core",
    page: 181,
    description: "O frio que silencia tudo.",
    domain: "frio, gelo, silêncio",
    merge: "",
    mergeDesc:
      "Você tem **Resistência a gelo** e é **imune a enfurecido**. Todo dano de gelo que você causa **ignora Resistências**.",
    dismiss: "Era do Gelo",
    dismissDesc:
      "Cause **30 de dano de gelo** a qualquer número de criaturas que você possa ver, ignorando Resistências." + DMG_NOTE,
  },
  {
    name: "Arcano da Roda",
    book: "core",
    page: 182,
    description: "O girar do destino e do tempo.",
    domain: "destino, tempo, velocidade",
    merge: "",
    mergeDesc: "Você é **imune a lento** e sua **Defesa aumenta em +1**.",
    dismiss: "Congelar o Tempo",
    dismissDesc:
      "Qualquer número de criaturas que você possa ver fica **lento**. Quem já estava lento faz, em vez disso, **uma ação a menos** no próximo turno (mínimo zero).",
  },
  {
    name: "Arcano da Torre",
    book: "core",
    page: 182,
    description: "A fortaleza que protege e julga.",
    domain: "julgamento, proteção, sacrifício",
    merge: "",
    mergeDesc:
      "Ao invocar, escolha um tipo de dano entre **ar, fogo, gelo, raio, terra ou trevas**: enquanto estiver fundido, cada **aliado** seu na cena tem Resistência a ele (você não recebe).",
    dismiss: "Julgamento",
    dismissDesc:
      "Cause **30 de dano de luz** a qualquer número de criaturas que você possa ver, ignorando Resistências." + DMG_NOTE,
  },
  {
    name: "Arcano do Carvalho",
    book: "core",
    page: 182,
    description: "A raiz antiga que sustenta a vida.",
    domain: "plantas, terra, veneno",
    merge: "",
    mergeDesc:
      "Você tem **Resistência a terra e veneno** e é **imune a envenenado**. Sempre que recuperar PV, recupere **+5 PV**.",
    dismiss: "Florescer",
    dismissDesc:
      "Qualquer número de criaturas que você possa ver (inclusive você) perde a condição envenenada e recupera **40 PV** (**50** no 20º nível; **60** no 40º).",
  },
  {
    name: "Arcano do Céu",
    book: "core",
    page: 183,
    description: "O senhor das nuvens e das tormentas.",
    domain: "chuva, névoa, tempestades",
    merge: "",
    mergeDesc:
      "Você tem **Resistência a ar e raio**. Com uma ação, descubra o clima do dia seguinte numa área de até dois dias de Viagem ao redor; o mestre responde com a verdade.",
    dismiss: "Tempestade",
    dismissDesc:
      "Cause **30 de dano de raio** a qualquer número de criaturas que você possa ver, ignorando Resistências." + DMG_NOTE,
  },
  {
    name: "Arcano do Grimório",
    book: "core",
    page: 183,
    description: "O livro que guarda todo o saber.",
    domain: "compreensão, conhecimento, revelações",
    merge: "",
    mergeDesc:
      "Você lê, escreve, fala e entende **todos os idiomas**. Seu dado de **Astúcia** conta como um passo maior (máximo d12).",
    dismiss: "Oráculo",
    dismissDesc:
      "Faça **uma pergunta** ao mestre, que responde com sinceridade descrevendo a visão do Grimório. Depois de usado, só volta na manhã seguinte, e a mesma pergunta (ou parecida demais, a critério do mestre) não pode ser repetida.",
  },
  {
    name: "Arcano do Portão",
    book: "core",
    page: 183,
    description: "A passagem entre lugares e o vazio entre eles.",
    domain: "espaço, vazio, viagens",
    merge: "",
    mergeDesc: "Você tem **Resistência a trevas** e sua **Defesa Mágica aumenta em +1**.",
    dismiss: "Oblívio ou Translocar",
    dismissDesc:
      "Escolha um: **Oblívio** — cause **30 de dano de trevas** a qualquer número de criaturas que você possa ver, ignorando Resistências" +
      DMG_NOTE +
      " **Translocar** — você e até cinco criaturas voluntárias são teletransportados para um lugar que você já visitou a até 1 dia de Viagem.",
  },

  // ---------------- Atlas: Alta Fantasia (p. 69-70) ----------------
  {
    name: "Arcano do Touro",
    book: "high",
    page: 69,
    description: "Exemplo de Arcano do zodíaco: paciência e teimosia.",
    domain: "paciência, tenacidade, terra",
    merge: "",
    mergeDesc: "Você é **imune a fraco e enfurecido**. Ao recuperar PM, recupere **+5 PM**.",
    dismiss: "Terremoto",
    dismissDesc:
      "Cause **30 de dano de terra** a qualquer número de criaturas que você possa ver, ignorando Resistências." + DMG_NOTE,
  },
  {
    name: "Boudicca, a Lança Rebelde",
    book: "high",
    page: 70,
    description: "Exemplo de Arcano criado por Revelação: a heroína da resistência.",
    domain: "batalha, independência, rebelião",
    merge: "",
    mergeDesc:
      "Seus ataques causam **+5 de dano**, e todo dano que você causa vira **luz** (esse tipo não pode ser mudado).",
    dismiss: "Segunda Chance",
    dismissDesc:
      "Só pode ser usado **em crise**. Qualquer número de criaturas que você possa ver recupera **30 PV** (**40** no 20º nível; **50** no 40º) e se recupera de todas as condições.",
  },

  // ---------------- Codex Extra (p. 8-14) ----------------
  {
    name: "Anhangá",
    book: "codex",
    page: 8,
    description: "Cervo branco de olhos em chamas, protetor da fauna e da flora.",
    domain: "animais, florestas, proteção",
    merge: "Proteção da Mata",
    mergeDesc:
      "Você tem **Resistência a dano de ataques à distância**. Uma vez por rodada, ao sofrer um ataque à distância, gaste **10 PM** e faça um teste de **【DES + AST】** oposto à Precisão do atacante: " +
      "se vencer, não sofre dano; com **sucesso crítico**, pode gastar a oportunidade para devolver o projétil, causando ao atacante metade do dano que você sofreria.",
    dismiss: "Olhos de Fogo",
    dismissDesc:
      "Escolha um: você fica **imune a dano de ataques à distância** por uma rodada; ou um aliado que você possa ver recebe essa imunidade por uma rodada.",
  },
  {
    name: "Airmid",
    book: "codex",
    page: 9,
    description: "Protetora dos boticários e mestra das artes de purificação.",
    domain: "cura, exorcismo, plantas",
    merge: "Favor da Herbalista",
    mergeDesc:
      "Ao invocar, receba **3 Pontos de Remédio** (perdidos ao dispersar). Em um conflito, uma vez por turno, use uma ação e gaste 1 Ponto de Remédio: " +
      "um aliado que você possa ver recupera PV igual ao **seu valor de crise** e se recupera de **uma condição** à sua escolha.",
    dismiss: "Raízes Purificadoras",
    dismissDesc:
      "Cause **20 de dano de terra** a cada inimigo presente (**30** se não tiver mais Pontos de Remédio). Inimigos que perderem PV assim e estiverem sob feitiços com duração \"Cena\" perdem esses efeitos." +
      DMG_NOTE,
  },
  {
    name: "Baihu",
    book: "codex",
    page: 9,
    description: "O tigre branco do oeste, comandante das batalhas e das feras.",
    domain: "feras, metal, vento",
    merge: "Presença do Tigre Branco",
    mergeDesc:
      "Ao causar dano, você pode mudar o tipo para **ar ou físico**. Na primeira vez que causar dano no seu turno em um conflito, se o dano for de ar ou físico e sua **Defesa for 12 ou mais**, cause **+5 de dano** e ignore Resistências.",
    dismiss: "Vento e Aço",
    dismissDesc:
      "Escolha um: cause **30 de dano de ar** a todos os inimigos presentes" +
      DMG_NOTE +
      " Ou, até o fim da cena, você e os aliados presentes podem considerar a própria **Defesa como 12** (13 no 20º nível; 14 no 40º), se o valor atual for menor.",
  },
  {
    name: "Dâmocles",
    book: "codex",
    page: 10,
    description: "Uma espada fantasmagórica suspensa sobre os tiranos.",
    domain: "hesitação, pavor, punição",
    merge: "Julgamento Iminente",
    mergeDesc:
      "Você tem **Resistência a luz e trevas**. Uma vez por turno em um conflito, use uma ação: escolha um inimigo que você possa ver e uma ação entre **Ataque, Feitiço, Guarda e Objetivo**. " +
      "Até o início do seu próximo turno, ele perde **10 PV** (20 PV no 30º nível) cada vez que fizer essa ação (depois de resolvê-la).",
    dismiss: "Chuva de Espadas",
    dismissDesc:
      "Cause **30 de dano de luz** a todos os inimigos presentes; quem perder PV assim fica **abalado**." + DMG_NOTE,
  },
  {
    name: "Fafnir",
    book: "codex",
    page: 10,
    description: "O dragão ctônico invulnerável que guarda tesouros lendários.",
    domain: "fogo, proteção, riqueza",
    merge: "Escamas do Soberano Ardente",
    mergeDesc:
      "Você tem **Resistência a fogo** e, fora de crise, também a **dano físico**. Todo dano que você causa vira **fogo** (fixo) e ignora Resistências; **em crise**, também ignora Imunidades. " +
      "Feitiços que causem dano a uma única criatura causam **+10 de dano**.",
    dismiss: "Ouro Derretido",
    dismissDesc:
      "Cause **20 de dano de fogo** (30 se estiver em crise) a cada inimigo presente, ignorando Imunidades e Resistências. Depois, você e os aliados presentes recuperam **2 PI** por inimigo reduzido a 0 PV por esse dano." +
      DMG_NOTE,
  },
  {
    name: "Huginn e Muninn",
    book: "codex",
    page: 11,
    description: "Os corvos gêmeos, mensageiros e espiões dos deuses.",
    domain: "conhecimento, memória, tempestades",
    merge: "Mensageiros Alados",
    mergeDesc:
      "Você tem **Resistência a ar e raio** e é **imune a atordoado**. No fim do seu turno em um conflito, escolha uma criatura que você possa ver: o mestre revela **um Traço** dela ou a **Afinidade** dela a um tipo de dano que você escolher.",
    dismiss: "Gêmeos Nascidos na Tempestade",
    dismissDesc:
      "Escolha ar ou raio: cause **20 de dano** desse tipo a uma criatura que você possa ver e depois **20 do outro tipo** a uma criatura que você possa ver (a mesma ou outra). " +
      "Ignora Resistências e, contra criaturas das quais você conhece 2 ou mais Traços, também Imunidades." +
      DMG_NOTE,
  },
  {
    name: "Lady Higabana",
    book: "codex",
    page: 11,
    description: "Espírito lacrimoso que chora pelos caídos em batalha.",
    domain: "isolamento, melancolia, morte",
    merge: "Flores Escarlates",
    mergeDesc:
      "Se você tem **Contra-ataque**, ele também vale contra ataques à distância de inimigos. Em conflitos, **fora do seu turno**, seus ataques causam **+5 de dano** (+10 se estiver em crise).",
    dismiss: "Mortalha Sepulcral",
    dismissDesc:
      "Cause **40 de dano de trevas** a uma criatura que você possa ver, ignorando Imunidades e Resistências. Se ela perder PV, não pode recuperar PV até o início do próximo turno dela." +
      DMG_NOTE,
  },
  {
    name: "Maneki-neko",
    book: "codex",
    page: 12,
    description: "O gato da sorte, patrono do sorriso eterno.",
    domain: "coincidências, eventos imprevistos, prosperidade",
    merge: "Patada",
    mergeDesc:
      "Ao fazer um teste de Magia ou de Precisão, escolha o valor de um dos dados: ele vira seu **nyúmero miáugico** (substitui o anterior). " +
      "Depois que uma criatura que você possa ver fizer um teste, gaste o nyúmero para trocar o valor de um dos dados dela por ele (esse teste não gera novo nyúmero). Você perde o nyúmero ao dispensar.",
    dismiss: "Cascata de Moedas",
    dismissDesc:
      "Cause **30 de dano físico** a todos os inimigos presentes. Se perdeu um nyúmero ao dispensar, o tipo muda: 1 e 6 ar; 2 e 7 raio; 3 e 8 fogo; 4 e 9 gelo; 5 e 10 terra; 11 ou mais trevas." +
      DMG_NOTE,
  },
  {
    name: "Marchosias",
    book: "codex",
    page: 12,
    description: "O mais corajoso e leal dos celestiais caídos.",
    domain: "fogo, lealdade, vigor",
    merge: "Glifogarras",
    mergeDesc:
      "Você é **imune a abalado e fraco**. Uma vez por turno em um conflito, use uma ação para causar dano físico igual a **10 + (2 × poderes heroicos que você tem)** a um ou dois inimigos que você possa ver; " +
      "se ao menos um perder PV, receba **1 Ponto de Glifo** (perdidos ao dispersar).",
    dismiss: "Selo de Fogo",
    dismissDesc:
      "Cause **30 de dano de fogo** a um inimigo que você possa ver, ignorando Imunidades e Resistências. Se perdeu **3 ou mais Pontos de Glifo** ao dispensar, escolha: +10 de dano; ou atinge até dois inimigos." +
      DMG_NOTE,
  },
  {
    name: "Rangda",
    book: "codex",
    page: 13,
    description: "A poderosa rainha bruxa, tutora das artes sombrias.",
    domain: "bruxaria, medicina, veneno",
    merge: "Dança Assombrosa",
    mergeDesc:
      "Depois que você e/ou aliados que você possa ver perderem PV, receba **1 Ponto de Feitiçaria** (perdidos ao dispersar). Todo dano que você causa vira **veneno** (fixo) e causa dano adicional igual aos seus Pontos de Feitiçaria.",
    dismiss: "Banquete de Corpo e Alma",
    dismissDesc:
      "Cause dano de veneno igual a **5 × Pontos de Feitiçaria perdidos** a um inimigo que você possa ver. Se ele chegar a 0 PV, você e os aliados que puder ver recuperam PV e PM iguais ao **valor de crise** dele." +
      DMG_NOTE,
  },
  {
    name: "Rondolo",
    book: "codex",
    page: 13,
    description: "Gavião-real gigante que rasga os céus trazendo tempestades.",
    domain: "augúrio, presságios, tempestades",
    merge: "Asas do Trovão",
    mergeDesc:
      "Você tem **Resistência a luz e raio**. Uma vez por cena, no seu turno em um conflito, use uma ação e gaste **10 PM** para lançar o feitiço **Raio** (pagando também o custo do feitiço).",
    dismiss: "Ventania das Tempestades",
    dismissDesc:
      "Escolha um: cause **20 de dano de raio** a todos os inimigos presentes, ignorando Resistências" +
      DMG_NOTE +
      " Ou você e os aliados presentes ficam **imunes a abalado** até o fim da cena.",
  },
  {
    name: "Tiamat",
    book: "codex",
    page: 14,
    description: "Mãe dos Dragões, soberana dos oceanos e das serpentes.",
    domain: "água salgada, caos, serpentes",
    merge: "Serpente Suprema",
    mergeDesc:
      "Você tem **Resistência a gelo**. Seu dano de gelo causa **+5** e ignora Resistências. Uma vez por turno em um conflito, use uma ação para fazer um **ataque livre** com uma arma equipada: " +
      "o dano vira gelo (fixo) e quem perder PV fica **lento**.",
    dismiss: "Marés de um Oceano Infinito",
    dismissDesc:
      "Escolha um: preencha **2 seções** de cada relógio da cena; ou apague 2 seções de cada relógio; ou force cada inimigo de patente **soldado**, em crise e que não seja vilão, a sair da cena. " +
      "Depois de usado, só volta no amanhecer seguinte.",
  },
];

export default arcana;
