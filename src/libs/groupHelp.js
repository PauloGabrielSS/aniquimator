// Textos de ajuda do mestre na página do grupo: os ícones (i) e o guia.
// Mudou uma função? Confira o texto dela aqui.

/** Cada aba: { title, text, tips }. */
export const TAB_HELP = {
  mesa: {
    title: "Mesa",
    text: "A primeira tela de todos: o cenário, suas ferramentas durante o jogo e os personagens.",
    tips: [
      "O cenário da mesa fica no alto, sempre aberto. Dentro dele, “Iniciar confronto” transforma a tela em painel de combate, e encerrar volta ao cenário.",
      "Os quatro botões são só seus: pedir teste, criar relógio, mostrar algo à mesa e encerrar cena, descanso ou sessão.",
      "Encerrar pede uma confirmação a cada jogador e mostra o que muda na ficha dele.",
      "Em “Exibir” você escolhe o que ver em cada personagem: Defesas, atributos, afinidades, Traços e Laços.",
      "Personagem oculto aparece só para você e o dono. Em “Telas”, no alto, dá para ver a página como jogador.",
    ],
  },
  roteiro: {
    title: "Roteiro",
    text: "O que você prepara antes da sessão. Só você vê esta aba.",
    tips: ["Monte a sessão em cenas, com anotações, NPCs, combates, relógios e tesouro.", "O que você guarda em “Mostrar à mesa” só abre para os jogadores quando você mandar.", "No fim da sessão você entrega a EXP e guarda o resumo no diário."],
  },
  combates: {
    title: "Combates",
    text: "Os combates abertos, os preparados para esta mesa e os encerrados. A mesa pode ter até 6 abertos ao mesmo tempo.",
    tips: [
      "Você abre um combate na tela de combate, com “Abrir para a mesa”. Abrir outro não fecha o primeiro.",
      "Os jogadores entram pelo cartão no alto da aba Mesa.",
    ],
  },
  npcs: {
    title: "NPCs",
    text: "Quem a mesa conheceu: vivo, morto ou desaparecido. Começa oculto, e só aparece quando você toca em Mostrar.",
    tips: ["Dá para mostrar com outro nome, como “Homem encapuzado”.", "Os jogadores veem retrato, nome, situação e o que você escrever. A ficha do NPC nunca vai junto.", "NPC mostrado pode receber efeitos e feitiços dos jogadores."],
  },
  lojas: {
    title: "Lojas",
    text: "Até 12 lojas, cada uma com os itens, preços e estoque dela. Os jogadores só veem as abertas.",
    tips: ["Na compra, os zênites saem da ficha e o item entra nela, sem você precisar fazer nada.", "Estoque vazio quer dizer sem limite.", "Só você vê as últimas vendas."],
  },
  classes: {
    title: "Classes",
    text: "Classes que só existem nesta mesa. Comece do zero ou a partir de uma que já existe.",
    tips: ["Rascunho só você vê. Publicada, aparece em “Adicionar classe” na ficha dos jogadores.", "Se você mudar a classe depois, a ficha oferece a atualização ao jogador."],
  },
  diario: {
    title: "Diário",
    text: "Mundo, lugares, personagens, mistérios e o que aconteceu em cada sessão.",
    tips: ["O que você marcar como segredo nunca aparece para os jogadores.", "Escreva [[Nome]] para ligar uma anotação a outra.", "Em Ajustes, Jogadores, você decide se eles leem e se escrevem."],
  },
  chat: {
    title: "Chat",
    text: "A conversa da mesa e as particulares.",
    tips: ["Você pode desligar o chat da mesa e as conversas entre jogadores em Ajustes.", "Falar com você continua sempre permitido."],
  },
  membros: {
    title: "Membros",
    text: "Quem está na mesa e como as pessoas entram.",
    tips: [
      "O link pode deixar entrar na hora, pedir uma senha ou esperar a sua autorização.",
      "Quem você adiciona por e-mail entra direto.",
      "Novo código invalida o link antigo. Use se ele vazou.",
      "Tornar mestre passa o posto: você vira jogador, e só o novo mestre pode devolver.",
    ],
  },
  info: {
    title: "Informações",
    text: "Links, servidor do Discord, campanha do Roll20 e as regras da mesa. Todos veem, só você edita.",
    tips: ["Os links também aparecem no alto da aba Mesa."],
  },
  ajustes: {
    title: "Ajustes",
    text: "Tudo o que muda o funcionamento da mesa. Só você vê esta aba.",
    tips: ["Cada opção tem um (i) com o que acontece ligada e desligada.", "As chaves salvam na hora. Só “Dados da mesa” tem botão Salvar.", "Desligar algo não apaga nada: ao ligar de novo, tudo volta."],
  },
};

/** Cada função de Ajustes → Jogadores (chaves de server/src/features.js). */
export const FEATURE_HELP = {
  showVitals: { on: "cada jogador vê as barras de PV, PM e PI dos outros, e os PV dos companheiros.", off: "só você e o dono veem.", tips: ["Vem desligado. Ligue se a mesa gosta de combinar curas."] },
  statuses: { on: "condições e efeitos aparecem como ícones no card de cada personagem.", off: "os ícones dos outros somem. Cada um continua vendo os seus.", tips: ["Ajuda quem cura condições ou aplica feitiços nos aliados."] },
  showLevels: { on: "o nível do personagem aparece no card.", off: "o nível dos outros some.", tips: ["O nível de cada classe nunca aparece para os outros."] },
  showClasses: { on: "os nomes das classes aparecem no card.", off: "as classes dos outros somem.", tips: ["Desligue se alguém guarda a classe como surpresa."] },
  showProfile: { on: "identidade, idade, altura e peso aparecem.", off: "ficam só o nome e o retrato." },
  showEffects: { on: "todos veem o quadro com os efeitos ativos na mesa.", off: "cada um vê só os efeitos que fez ou recebeu." },
  showPresence: { on: "todos veem quem está online, o “visto por último” e quem está com a ficha aberta.", off: "só você vê isso." },
  tableChat: { on: "a mesa toda conversa na aba Chat.", off: "a conversa da mesa some para os jogadores. Eles ainda falam com você." },
  privateChat: { on: "um jogador pode mandar mensagem só para outro.", off: "os jogadores só têm conversa particular com você.", tips: ["Você não lê as conversas particulares entre jogadores."] },
  applyEffects: { on: "um jogador aplica feitiços, habilidades, danças e símbolos na ficha de um aliado ou em um NPC mostrado.", off: "só você aplica efeitos nos outros." },
  giveItems: { on: "um jogador oferece um item, e quem recebe aceita na própria ficha.", off: "só você entrega itens." },
  giveZenit: { on: "um jogador manda zênites da ficha dele para a de outro.", off: "só você entrega zênites." },
  discordRolls: { on: "as rolagens feitas nas fichas aparecem no canal do Discord ligado à mesa.", off: "as rolagens dos jogadores ficam só no site.", tips: ["Precisa de um canal ligado em Ajustes, Discord.", "Cada jogador também pode desligar na própria ficha."] },
  groupChecks: { on: "qualquer jogador com personagem na mesa chama um teste em grupo e lidera.", off: "só você chama.", tips: ["É diferente de Pedir teste, na aba Mesa, em que cada um rola o seu."] },
  journal: { on: "os jogadores leem o diário, menos os segredos.", off: "a aba Diário some para eles. Você continua escrevendo." },
  journalWrite: { on: "cada jogador cria anotações e muda as dele.", off: "os jogadores só leem.", tips: ["Só faz diferença com “Ver o diário” ligado."] },
  polls: { on: "qualquer um põe uma enquete na mesa; quem criou ou você encerra.", off: "o botão Enquete some para todos, você inclusive." },
  safetyTools: { on: "todos veem os botões Carta X e Linhas e véus na Mesa.", off: "as ferramentas somem para todos, você inclusive. A lista de linhas e véus fica guardada.", tips: ["Em Linhas e véus você escolhe se quer saber quem tocou a carta X. Combine isso com a mesa."] },
  tableRolls: { on: "as rolagens das fichas aparecem na Mesa para todos (personagem oculto só para o dono e você).", off: "nenhuma rolagem é guardada na Mesa." },
  bondsShared: { on: "a aba Laços, em Mundo, mostra para todos os fios de todos os personagens: quem sente o quê por quem.", off: "cada jogador vê só os Laços da própria ficha; você vê os de todos.", tips: ["Um Laço sombrio (Desconfiança, Ódio, Inferioridade) também aparece. Combine com a mesa antes de ligar."] },
  partyChest: { on: "a aba Mundo ganha o Baú: cada um guarda e pega itens e zênites com o próprio personagem, e fica anotado quem fez o quê.", off: "o baú some para todos, você inclusive. O que estava lá continua guardado para quando ligar de novo.", tips: ["Você pode guardar saque direto no baú e tirar itens sem dar a ninguém."] },
};

/** Cada parte dos Ajustes. */
export const FOLD_HELP = {
  dados: { text: "O nome, a descrição e a imagem aparecem no alto da mesa e na lista de mesas.", tips: ["O tema muda as cores de quem abre a mesa. Cada pessoa pode desligar isso em Aparência."] },
  jogadores: { text: "O que cada jogador vê dos outros e o que pode fazer. Você nunca é limitado por estas chaves.", tips: ["Toque no (i) de cada uma para saber o que muda.", "Confira o resultado em “Ver como jogador”."] },
  livros: { text: "Escolha de quais livros a mesa usa classes, poderes heroicos, Arcanos, itens e outras opções.", tips: ["O conteúdo de um livro desligado deixa de aparecer para escolher.", "Nada sai de quem já usa, e aqui você vê quem é.", "O Livro Básico vale sempre."] },
  regras: { text: "Regras opcionais dos livros. Cada uma diz a página e o que ela muda no site.", tips: ["Combine com a mesa antes de ligar.", "Quem tem um personagem em duas mesas usa as regras dos dois."] },
  discord: { text: "São duas coisas separadas: o convite do servidor, que vira um botão para todos, e o canal que recebe as rolagens.", tips: ["Para as rolagens, gere o código e use o comando no canal onde está o bot DRolling. O código vale 15 minutos.", "Sem o bot, dá para usar um webhook do canal."] },
  spotify: { text: "A playlist vira um player na aba Mesa, e a música continua quando a pessoa abre a ficha.", tips: ["Cada um aperta o play no próprio aparelho: não dá para tocar para todos ao mesmo tempo.", "Quem não entrou na conta do Spotify pode ouvir só trechos.", "A playlist precisa ser pública."] },
  youtube: { text: "A playlist do YouTube vira um player na aba Mesa, e continua tocando quando a pessoa abre a ficha.", tips: ["Cada um aperta o play no próprio aparelho.", "Funciona no site e no app para Windows, sem precisar de conta.", "A playlist precisa ser pública ou não listada. Um vídeo só também serve."] },
  roll20: { text: "O convite da campanha vira um botão para todos os membros.", tips: ["Use o Player Join Link. O link de GM daria os seus poderes a quem clicar.", "Ao expulsar alguém no Roll20, o convite muda: cole o novo aqui."] },
};

/**
 * Passos para deixar a mesa pronta: { tab, title, text, done }. `done` recebe o grupo e
 * os personagens; sem ele, o passo é opcional e não ganha marca.
 */
export const GUIDE = [
  { tab: "ajustes", title: "Apresente a mesa", text: "Ponha uma descrição, uma imagem e, se quiser, um tema de cores.", done: (g) => !!(g.description || g.image || g.avatar) },
  { tab: "membros", title: "Chame os jogadores", text: "Escolha o que o link exige (nada, senha ou a sua autorização) e copie o convite.", done: (g) => g.members.length > 1 },
  { tab: "ajustes", title: "Combine livros e regras", text: "Desligue os livros que a mesa não usa e ligue as regras opcionais. Os jogadores veem a lista em Informações." },
  { tab: "ajustes", title: "Decida o que os jogadores veem", text: "PV dos outros, níveis, efeitos, chat, troca de itens. O padrão já serve para a maioria das mesas." },
  { tab: "mesa", title: "Espere os personagens", text: "Cada jogador toca em “Adicionar personagem”. Você vê todos na aba Mesa, com Defesas e atributos.", done: (g, chars) => chars.length > 0 },
  { tab: "info", title: "Reúna os links", text: "Mapa, anotações, pasta da campanha. O Discord, o Roll20 e a playlist do Spotify têm lugar próprio em Ajustes.", done: (g) => !!(g.links?.length || g.discordServer || g.roll20 || g.spotify) },
  { tab: "npcs", title: "Prepare o mundo", text: "NPCs, lojas, classes da mesa e diário. NPCs, lojas fechadas, rascunhos e segredos ficam só com você até mostrar." },
  { tab: "roteiro", title: "Prepare a sessão", text: "Marque a data, monte o roteiro e deixe os combates prontos na aba Combates." },
  { tab: "mesa", title: "Jogue", text: "Peça testes, mostre imagens, mova relógios e encerre cena, descanso e sessão. O combate aberto aparece no alto para todos." },
];
