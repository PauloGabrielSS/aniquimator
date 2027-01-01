# Grupos (mesas)

Grupos só existem no modo nuvem. O servidor está em [`server/src/groups.js`](../server/src/groups.js) e nas rotas `/api/groups` de [`app.js`](../server/src/app.js). No site, as chamadas ficam em [`src/local-db/groups.js`](../src/local-db/groups.js) e as telas em [`src/routes/groups/`](../src/routes/groups).

**Nome:** na interface, grupo se chama **mesa** (a página é "Mesas"). No código, na API e nesta documentação continua "grupo" (`groups`). Nos textos, "grupo" fica só para o conjunto dos personagens jogadores, como nos livros.

**Imagens:** `avatar` é a de perfil, quadrada (512 × 512), servida em `/api/img/groupicon/…`; `image` é o banner, 5:1 (1500 × 300). Os tamanhos ficam em `PRESETS` de [`compressImage.js`](../src/lib/compressImage.js). Onde não há perfil, os ícones pequenos usam o banner.

## Papéis

- Quem cria o grupo é o **mestre** (`groups.owner_uid` e `group_members.role = 'master'`). Os outros são **jogadores** (`player`).
- O mestre pode passar o posto a outro membro (`/transfer`). Ele não pode sair do próprio grupo: para encerrar, exclui o grupo.
- O mestre nunca é limitado pelas funções do grupo. Cada pessoa sempre vê os próprios personagens por inteiro.

## Entrar no grupo

| Forma | Como funciona |
|---|---|
| Código / link | `invite_code` de 8 caracteres (mostrado como `ABCD-EF23`). O link é `/#/join/<código>`. O mestre pode gerar um código novo, o que invalida o antigo. Quem abre o link sem login (ou no modo sem conta) vê o botão **Entrar ou criar conta**; o código fica guardado por um dia em `aniq:pendingInvite` ([`pendingInvite.js`](../src/lib/pendingInvite.js)) e, com o login feito, o `LoginGate` volta para o convite |
| O que o link exige | O mestre escolhe em Membros (`groups.join_mode`): `link` (entra na hora), `password` (senha, guardada só como resumo scrypt em `join_pass`; 5 erros bloqueiam a pessoa por 10 min, em memória) ou `approval` (pedido em `group_requests`, que o mestre aprova ou recusa). A recusa vale até ele gerar um código novo. Código em [`join.js`](../server/src/join.js) |
| E-mail | Sempre direto, sem senha nem pedido. Se já existe conta com o e-mail, a pessoa entra direto. Senão, fica um convite em `group_invites`, aceito automaticamente no primeiro login com aquele e-mail |

Limites: 30 grupos criados por pessoa, 40 membros e 40 convites pendentes por grupo.

## Colocar personagens no grupo

Uma ficha entra no grupo quando o dono põe o id do grupo no campo `groups` da ficha (diálogo em [`GroupPage.tsx`](../src/routes/groups/GroupPage.tsx)). A API:

- aceita só grupos de que o dono participa (`withValidGroups`);
- tira o grupo das fichas quando a pessoa sai ou o grupo é excluído (`unshareGroup`);
- deixa o dono ou o mestre tirarem uma ficha (`/characters/:id/remove`), o que também apaga os efeitos sobre ela.

`groupHidden: true` mantém a ficha no grupo, mas escondida dos outros jogadores. O dono e o mestre continuam vendo, e os dois podem mudar: o dono pela ficha ou pelo diálogo, o mestre pelo olho no card da mesa ou, no combate, pelo menu do cartão e arrastando para "Esconder dos jogadores". O campo é um só por ficha: vale em todas as mesas dela. No combate aberto, quem não vê a ficha também não a recebe na ordem, na vez (`turn: { hidden: true }`), nas zonas nem no mapa (`withoutHidden` em `server/src/app.js`).

## Quem vê o quê

| Dado | Dono da ficha | Mestre | Outros jogadores |
|---|---|---|---|
| Ficha completa | Sim | Sim (abre em leitura e pode editar) | Não |
| Resumo no grupo (nome, retrato) | Sim | Sim | Sim, se a ficha não estiver oculta |
| Nível, classes, perfil físico | Sim | Sim | Conforme `showLevels`, `showClasses`, `showProfile` |
| Nível de cada classe | Sim | Sim | Não |
| Ícones de condição e efeitos em si | Sim | Sim | Sim, salvo se `hideStatuses` |
| PV, PM e PI | Sim | Sim | Só com `showVitals` |
| Efeitos aplicados no grupo | Sim | Sim | Todos com `showEffects`; senão, só os que envolvem a pessoa |
| Presença e "visto por último" | — | Sim | Com `showPresence` |
| Código de convite, e-mails, webhook | — | Sim | Não |

O filtro dos jogadores é `limitForPlayer` em [`features.js`](../server/src/features.js). O resumo de estado (ícones e PV/PM/PI) sai de `statesOf` em `app.js`, a partir de `charstate.js`.

## Ajuda do mestre

O (i) ao lado das abas explica a aba aberta e abre o guia de configuração ([`MasterGuide.tsx`](../src/routes/groups/MasterGuide.tsx)). Em Ajustes, cada parte e cada função têm o seu ([`InfoTip.tsx`](../src/components/shell/InfoTip.tsx)). Os textos ficam em [`libs/groupHelp.js`](../src/libs/groupHelp.js): função nova ou alterada, mude lá também.

## Funções que o mestre liga e desliga

`FEATURE_DEFAULTS` em [`server/src/features.js`](../server/src/features.js). A tela é [`GroupFeatures.tsx`](../src/routes/groups/GroupFeatures.tsx), que usa as mesmas chaves.

| Chave | Padrão | Efeito |
|---|---|---|
| `showLevels` | ligado | Nível dos personagens dos outros |
| `showClasses` | ligado | Classes dos outros |
| `showProfile` | ligado | Identidade, idade, altura e peso |
| `showVitals` | **desligado** | PV, PM e PI dos outros |
| `showEffects` | ligado | "Efeitos ativos na mesa", em lista ou galeria ([`TableEffects.tsx`](../src/routes/groups/TableEffects.tsx)) |
| `showPresence` | ligado | Quem está online, e quem está com uma ficha aberta |
| `tableChat` | ligado | Chat da mesa |
| `privateChat` | ligado | Conversas particulares entre jogadores (com o mestre sempre pode) |
| `applyEffects` | ligado | Aplicar efeitos em personagens dos outros |
| `giveItems` / `giveZenit` | ligado | Ofertas de itens / zênites |
| `discordRolls` | ligado | Mandar rolagens para o Discord do grupo |
| `groupChecks` | ligado | Jogadores chamam teste em grupo |
| `journal` | ligado | Jogadores veem o diário (sem os segredos) |
| `journalWrite` | ligado | Jogadores escrevem no diário e mudam o que é deles |
| `bondsShared` | **desligado** | Céu de Laços (aba Mundo › Laços): ligado, os jogadores veem os Laços de todos; desligado, cada um vê só os da própria ficha e o mestre vê todos |
| `partyChest` | **desligado** | Baú do grupo (aba Mundo › Baú). Desligado, some para todos, o mestre inclusive; o conteúdo fica guardado |

O grupo guarda só as chaves alteradas. Para criar uma função nova: acrescente a chave em `FEATURE_DEFAULTS`, aplique a regra na rota ou em `limitForPlayer` e inclua a opção em `GroupFeatures.tsx`. No site, `groupAllows(group, key)` verifica uma função.

## Regras opcionais da mesa

O mestre liga em Ajustes as regras opcionais dos livros. O servidor só guarda a escolha (`groups.rules`, chaves e padrões em [`server/src/rules.js`](../server/src/rules.js)); quem aplica cada uma é o site. O catálogo, com resumo, página e efeito no site, é [`src/libs/tableRules.js`](../src/libs/tableRules.js), e as telas são [`GroupRules.tsx`](../src/routes/groups/GroupRules.tsx). Toda a mesa vê a lista na página do grupo.

- Tudo começa desligado, menos os sistemas da ficha (`quirks`, `zeroPower`, `camp`). Desligar um deles não apaga nada: [`RuleGate`](../src/components/player/RuleGate.jsx) esconde de quem não usa e avisa quem usa.
- **Tecnosferas** (`technospheres`) começam desligadas numa mesa: sem a liberação do mestre, o card da ficha aparece bloqueado (não liga nem edita; quem já usava só pode desligar). Ficha sem mesa usa à vontade.
- Na ficha vale a soma dos grupos dela: ligada em um, vale (`useTableRules`). No combate, vale o grupo da mesa aberta ou o dos personagens do encontro.
- **Livros da mesa:** `bookHigh`, `bookNatural`, `bookTechno`, `bookCodex` e `bookPlaytest` (ligados por padrão; o Livro Básico vale sempre). [`libs/tableBooks.jsx`](../src/libs/tableBooks.jsx) põe a escolha em volta da ficha, e os seletores (classes, poderes heroicos, Arcanos, peculiaridades, itens raros, mnemosferas) perguntam a `useBooks()`. Seletor novo com `book` deve fazer o mesmo. Nada sai da ficha; nos Ajustes o mestre vê quem já usa um livro desligado. Um sistema da ficha sai junto com o livro dele (`noBookFor`).
- `rules.last` guarda quem ganhou a última Personificação e o último Destaque, para não ganhar duas vezes seguidas.
- Combate: `encounters.surprise` (lado que age sozinho na rodada), `encounters.superiority` (-5 a 5, positivo para os jogadores) e `encounters.blitzLog` (`{ at, n, ids }`, somado no Fim da sessão). Os dois primeiros saem no retrato da mesa.

## Efeitos entre personagens

Um membro aplica um efeito (título, texto, duração) num personagem do grupo. Os efeitos ficam na lista `groups.effects` (até 60) e aparecem na ficha do alvo ([`ReceivedEffects`](../src/components/player/playerSheet/ReceivedEffects.jsx)) e no cartão do grupo. Podem remover: quem aplicou, o dono do alvo ou o mestre.

As playlists do personagem (`spotify` e `youtube` da ficha) vão no resumo como `music`, conferidas por `musicOf` em `groups.js`. Quem não pode abrir a ficha de outro jogador, ao tocar no personagem na mesa, vê o resumo com os botões de música ([`CharacterPeek.tsx`](../src/routes/groups/CharacterPeek.tsx)).

A emoção do personagem (`mood`) também vai pelo `charstate` (campo `m` do resumo) e aparece mesmo com os status escondidos. A dos NPCs da mesa vem da ficha do NPC na lista da mesa; quando muda, a API troca a chave dos grupos e as mesas se atualizam.

### Cura automática

Quando um feitiço, poção, mistura, iguaria, arcano, carta ou habilidade **imediata** cura um valor certo, os PV/PM entram sozinhos: em quem usou, na hora; nos aliados com ficha, como uma oferta `heal` (`{ name, hp, mp, crisisHp?, conds? }`) que o site do dono aceita e aplica pelos avisos ([`Alerts.tsx`](../src/components/shell/Alerts.tsx)), com a ficha aberta ou não. Nos dois casos há **Desfazer**. Cura com mais de 6 h não é aplicada. NPCs continuam recebendo só o efeito.

A leitura do texto está em [`src/libs/healing.js`](../src/libs/healing.js): gatilhos ("quando", "no fim do turno"), "em crise", "metade" e escolhas ("PV ou PM") ficam manuais. Condições que o texto tira sem escolha ("todas", "envenenado") saem junto. Os bônus dos itens equipados (pelo texto da qualidade), do Arcano do Carvalho e do Touro e da terioforma anfíbia já entram na conta; Tecnoesferas e outros bônus de habilidades são manuais. A API exige a função `applyEffects` do grupo.

Os efeitos que o personagem aplica em si mesmo são outra coisa. Eles ficam na própria ficha (`selfEffects`, e símbolos, danças e terioformas ativos em `classes[].spells`) e viram ícones pelo `charstate`.

## Momentos

O mestre marca **fim da cena**, **descanso** ou **fim da sessão** (`POST /api/groups/:id/moment`):

1. A API grava a hora em `groups.moments[kind]` e tira da lista do grupo os efeitos cuja duração acaba nesse momento (`endsAt` em [`server/src/moments.js`](../server/src/moments.js)).
2. Cada ficha se ajusta **no aparelho do dono**. `useGroupMoments` ([`MomentBar.jsx`](../src/components/player/playerSheet/MomentBar.jsx)) compara `groups.moments` com `ficha.momentsDone[grupo]` e **pergunta ao dono** antes de aplicar o que é novo com `applyMoment` ([`src/libs/moments.js`](../src/libs/moments.js)): libera usos limitados (`uses`), encerra danças, formas e outros estados de cena, e limpa efeitos em si que acabaram. Em "Agora não", fica pendente até ele abrir a ficha de novo; o que foi usado depois da marcação não é mexido.

No grupo, encerrar cena, descanso, sessão ou combate passa por `askMoment` ([`MomentAsk.jsx`](../src/components/shell/MomentAsk.jsx)), porque muda as fichas de todos. Na ficha, esses momentos vão direto e deixam um resumo com Desfazer (`MomentBar`); o descanso dos Controles e da janela de PV/PM/PI mostra um aviso com Desfazer. A ficha só pergunta antes quando o momento vai encerrar efeitos que a mesa pôs nela, porque esses não voltam com Desfazer. O "i" da janela lista o que muda em cada ficha, com os nomes, por `momentDetails` ([`libs/momentDetails.js`](../src/libs/momentDetails.js)), que compara a ficha antes e depois. O "novo turno" não pergunta: tem Desfazer.

A regra de duração existe em dois lugares (`server/src/moments.js` e `src/libs/moments.js`). Mudou uma, mude a outra. A versão do site também trata o "novo turno", que é só local.

**EXP do fim da sessão:** o mestre encerra por [`EndSession.jsx`](../src/routes/groups/EndSession.jsx), que soma 5 + Pontos de Ultima gastos + Fabula da mesa ÷ personagens (`sessionExp` em [`libs/fabula.js`](../src/libs/fabula.js)). Os gastos vêm das horas guardadas em `ficha.fabulaLog` e `encounters.ultimaLog`, contando só as posteriores à última sessão. A entrega vai para `groups.moments.awards` (as 8 mais recentes, `{ at, exp: { ficha: n } }`), e cada ficha soma as dela uma vez só, pela marca `momentsDone[grupo].award`.

**Resumo automático:** o texto do diário já vem com cenas concluídas do roteiro, combates e derrotados, recompensas entregues e quem sobe de nível desde a última sessão ([`libs/sessionSummary.js`](../src/libs/sessionSummary.js)). Adversário escondido não aparece. Depois que o mestre digita, o rascunho não mexe mais no texto.

## Abas da página

Na aba Mesa, os personagens se dividem em **Online** (dono online ou ausente) e **Offline**, quando a presença está liberada; sem ela, ficam numa lista só. Os personagens de quem está vendo vêm sempre primeiro, e os outros seguem em ordem de nome. Ao fundo de cada card aparecem, de leve, a paleta, o tema e um pedaço da capa (no lado direito) que a pessoa escolheu para a ficha (`themeStyle`, `palette` e `info.banner`, que o roster manda; a capa em data URL vira `/api/img/charcover/...`). O humor e a música somem para os outros quando a ficha pede (`sheetPrefs.hideMood`/`hideMusic`). Temas animados aparecem parados, num quadro só (`Scene` com `still`). Os cards mostram só o primeiro nome do dono (o completo aparece ao passar o mouse), e a linha de status some quando não há nenhum. O nome do personagem quebra em até duas linhas antes de cortar, e o roster o corta em 80 caracteres no servidor (o formulário limita a 50, mas uma ficha importada pode passar disso).

Sem `?aba=` no endereço, todos caem na Mesa (`?aba=painel`, o antigo Painel do mestre, também leva a ela). As seções ficam em [`groupTabs.ts`](../src/routes/groups/groupTabs.ts), com subabas quando há mais de uma tela. As subabas ficam num balão de fala que sai da própria aba ([`SubTabs.tsx`](../src/routes/groups/SubTabs.tsx)), no PC e no celular: a aba mostra o nome da página atual ("Mundo · Locais"), e um clique nela abre ou fecha o balão. Membros e ajustes, que não tem aba na barra, usa o mesmo painel fixo, sem ponta. Subaba nova precisa de um ícone em `ICON`:

- **Mesa:** de cima para baixo, o que está acontecendo ([`TableHero.tsx`](../src/routes/groups/TableHero.tsx)), as ferramentas do mestre ([`MasterTools.tsx`](../src/routes/groups/MasterTools.tsx)), links e música, e os personagens.
  - O cartão do topo mostra o cenário da mesa, ou o combate em andamento, com a prévia do mapa (`map`, `faces` e `turn` de `GET /battles`, com as mesmas regras de personagem oculto) e o botão de entrar. Com vários, os outros vêm numa lista curta. Sem nenhum, o mestre vê "Criar cenário" (ou "Abrir cenário") e o jogador não vê o cartão.
  - Os botões do mestre são Pedir teste, Relógio, Mostrar à mesa e Encerrar… (cena, descanso, sessão). Abaixo deles só aparece o que está em uso.
- **Preparar** (só mestre): **Roteiro** (próxima sessão, cenas e o que mostrar à mesa) e **Combates** ([`GroupBattles.tsx`](../src/routes/groups/GroupBattles.tsx)), com as abas **Ativos** (os abertos e, abaixo, os encontros do mestre preparados para esta mesa, pelo `party` ou `liveDefaults.groupId`) e **Encerrados** (o histórico deste aparelho, `lib/combatHistory.js`). O mestre cria e configura combates dali. O jogador chega aos Encerrados por um link na Mesa.
- **Mundo** e **Chat**, para todos.
- **Membros e ajustes** (`grupo`: Membros, Informações, Ajustes) abre pelo botão do alto, fora da barra de abas; a página mostra "Voltar à mesa". O número de pedidos para entrar fica nesse botão. O botão **Telas** (só mestre) reúne Tela da mesa, Espectadores e Ver como jogador.

A aba fica no endereço (`?aba=npcs`): avisos e links usam `groupTab(id, aba)`. O que a pessoa não pode abrir não aparece, e uma seção vazia some. Acima das abas ficam só o nome e a próxima sessão: conteúdo novo entra em uma aba.

## NPCs do grupo

O mestre põe NPCs na subaba NPCs ([`GroupNpcs.jsx`](../src/routes/groups/GroupNpcs.jsx)): das fichas dele ou só com um nome, até 80, com situação `alive`, `dead` ou `missing`. Regras em [`group-npcs.js`](../server/src/group-npcs.js).

- Entram **ocultos**. Mostrar pede confirmação com a prévia do que a mesa vai ver; ocultar, não.
- O jogador recebe só os mostrados, com nome para os jogadores (`alias`), nota, situação, retrato e música tema (`music`, da ficha do NPC: botão "Tema" no card e no retrato ampliado). Nome real e id da ficha não saem da API.
- **Categorias** (`cat` no NPC, `groups.npc_cats` com a ordem e quais estão ocultas): visíveis para a mesa por padrão. O mestre cria em "Nova categoria" (ou em "Mover para" no card) e, no menu de cada uma, muda nome e NPCs, oculta, ordena arrastando e exclui (os NPCs ficam sem categoria). A categoria continua existindo vazia até ser excluída.
  - O jogador só recebe as visíveis que tenham algum NPC mostrado (`viewCats`). NPC mostrado de uma categoria oculta chega sem `cat` e aparece em "Outros".
  - Na tela, as categorias são abas e a situação (vivo, morto, desaparecido, oculto) é um menu ao lado; os dois filtros valem juntos.
- **Lista ou galeria:** cada pessoa escolhe, e o aparelho guarda (`aniq.groupNpcs.view`). A galeria ([`focus-cards.tsx`](../src/components/ui/focus-cards.tsx)) põe a foto em destaque: o NPC sob o mouse fica nítido e mostra o nome, e os outros desfocam. No toque, o nome fica sempre à vista. Tocar abre a carta, com os controles do mestre.
- Podem receber efeitos como os personagens (`targetId` = id do NPC no grupo, `npc: true`). No seletor de aliados ([`AllyPicker.jsx`](../src/components/player/playerSheet/AllyPicker.jsx)) ficam numa janela com busca. Efeito em NPC oculto só aparece para o mestre.

## Ferramentas do mestre fora do combate

O que existe fora do combate. Na página do grupo, fica na aba **Mesa**: para o mestre, pelos botões do `MasterTools`; para os jogadores, só quando há algo.

- **Roteiro da sessão** (só mestre): as cenas do grupo, com o que preparar e mostrar em cada uma (veja [Frontend](frontend.md#roteiro-da-sessão)).
- **Números no card do personagem** (só mestre, [`CharacterNumbers.tsx`](../src/routes/groups/CharacterNumbers.tsx)): Defesas, Iniciativa, Pontos de Fabula, atributos atuais e afinidades e, se ligado em "Exibir", Traços e Laços (`aniq.mesa.cards`, só neste aparelho). Usa as fichas completas que o mestre já recebe e `derivePlayer`; não há rota própria.
- **Relógios** (até 12): cada um é público ou só do mestre. Quando um público anda, os jogadores recebem um aviso.
- **Habilidade ou feitiço mostrado à mesa:** na janela de uma habilidade e na linha de cada feitiço da ficha, "Mostrar à mesa" (depois de confirmar, [`ShowToTable.jsx`](../src/components/table/ShowToTable.jsx)) manda um cartão para os outros membros. Nos feitiços, o cartão leva PM, alvo, duração e teste (`facts`). Cada um recebe um aviso por ~9 s; "Ver" abre o cartão no meio da tela, e ao fechar ele some. Fica só na memória da API ([`flashes.js`](../server/src/flashes.js)) e não vai para o banco ([`SkillFlash.jsx`](../src/components/table/SkillFlash.jsx), [`local-db/flashes.js`](../src/local-db/flashes.js)).
- **Mostrar à mesa** (até 30 itens): imagem, texto ou os dois. O item pode ficar guardado; ao mostrar (`shown_at`), abre sozinho na tela dos jogadores uma vez por aparelho, se foi mostrado há menos de 15 min. Recolher tira da tela deles.
- **Pedir teste:** o mestre escolhe dois atributos, a dificuldade (que pode ficar só com ele) e quem rola, até 12. Abre sozinho na tela de quem rola ([`RollCall.jsx`](../src/components/table/RollCall.jsx)). Fica só na memória da API e some em 30 min; enquanto falta alguém rolar, o site consulta a mesa a cada 4 s. É diferente do teste em grupo, que tem líder e apoio.
- **Lojas** (até 12, com 40 itens cada), na aba Lojas e na janela Mesa ([`Shop.jsx`](../src/components/table/Shop.jsx)): cada uma abre e fecha sozinha. Vendem equipamento básico, itens raros, criações do mestre ou item livre, com preço e estoque (nulo = sem limite). Os jogadores só recebem as lojas abertas. Na compra, a API confere o preço e baixa o estoque, e o site de quem comprou desconta os zênites e guarda o item na ficha (`purchasePatch` em [`libs/shop.js`](../src/libs/shop.js)). As últimas 40 vendas de cada loja ficam só para o mestre.
- **Próxima sessão:** data, recado e presença (`yes`, `maybe`, `no`), no alto da página do grupo ([`NextSession.jsx`](../src/components/table/NextSession.jsx)). Mudar a data apaga as respostas; mudar só o recado, não.
- **Em qualquer tela:** [`TableLive.tsx`](../src/components/table/TableLive.tsx) abre o item, avisa dos relógios e põe um botão no topo enquanto houver algo na mesa.
- **Baú do grupo** (função `partyChest`, aba Mundo › Baú, [`PartyChest.jsx`](../src/routes/groups/PartyChest.jsx)): itens (até 100 diferentes) e zênites comuns. Quem está na mesa guarda e pega com um personagem seu: o site tira da ficha (ou põe nela, com `purchasePatch`) e a API confere a quantidade e o saldo. O mestre põe saque direto e tira itens sem dar a ninguém. Itens comuns iguais viram pilha. As últimas 60 ações ficam no registro (quem, o quê, quando), visível para todos.
- **Céu de Laços** (aba Mundo › Laços, [`BondsSky.tsx`](../src/routes/groups/BondsSky.tsx), contas em [`bondsGraph.js`](../src/libs/bondsGraph.js)): personagens (estrela redonda) e NPCs (quadrada) ligados pelos Laços das fichas (`info.bonds`), um fio por sentimento (cor do par; tracejado é o sombrio). Cada Laço guarda só o nome digitado: o site liga sozinho quando ele bate com um personagem ou NPC da mesa (sem maiúsculas nem acentos) e, se não bater, vira uma estrela solta. **Privado por padrão:** o roster manda `bonds` (`cleanBonds`, até 6, só nome e sentimentos) e `limitForPlayer` só o entrega aos outros jogadores com `bondsShared` ligado; o dono vê os seus e o mestre vê todos. A aba só aparece quando há Laços visíveis, e mudar um Laço muda a versão do roster (`rosterSig`). O céu se move (arrastar, pinça, roda do mouse e botões de zoom de 0,6x a 3x). A ficha tem o atalho "Ver no céu da mesa" no card de Laços e, ao escrever o nome de um Laço, sugere o que existe nas mesas da ficha ([`BondNameInput.jsx`](../src/components/player/informations/BondNameInput.jsx)): Personagens, NPCs e Locais da Wiki (só os revelados, para quem não é mestre). Personagem ou NPC não oculto leva a imagem para o Laço sozinho; NPC oculto (só o mestre o vê) e Locais não levam.
- **Wiki da campanha** (aba Mundo › Wiki, [`Wiki.jsx`](../src/routes/groups/Wiki.jsx)): até 150 páginas (lugar, facção, personagem, item, outro), com texto (8000 caracteres, `**negrito**` e `[[Título]]` para link), imagem opcional e "revelada". Jogadores recebem só as reveladas; link para página que não existe ou não foi revelada vira texto (para o mestre, clicar cria a página). Mostra em quais mapas a página aparece e quais páginas a citam. A página aberta fica no endereço (`&pagina=`).
- **Locais** (aba Mundo › Locais, [`WorldMaps.jsx`](../src/routes/groups/WorldMaps.jsx) e [`MapViewer.jsx`](../src/routes/groups/MapViewer.jsx)): até 30, cada um com nome, descrição (1000 caracteres), "revelado" e mapa opcional (até ~420 KB depois de reduzido). A lista ([`PlaceCard.jsx`](../src/routes/groups/PlaceCard.jsx)) mostra um recorte do mapa de cada um: no PC, uma folha de atlas (moldura em régua e o nome escrito no mapa); abaixo de 768 px, uma luneta redonda ao lado do texto. O recorte centra na posição do grupo, usa a mesma imagem do mapa e só carrega perto da tela; o escondido ganha uma névoa riscada. O cartão inteiro abre o local, e o mapa completo só aparece ali. No visor: arrastar move, roda ou pinça dá zoom (100% a 800%), teclado (setas, +, −, 0), ir até o grupo, esconder nomes e o painel de marcadores (busca por nome ou anotação, e cada tipo à vista ou escondido, só nesta tela). O mestre desfaz e refaz o que fez em marcadores e no grupo (botões, Ctrl+Z, Ctrl+Shift+Z ou Ctrl+Y), enquanto o mapa está aberto. Até 80 marcadores por mapa (lugar, perigo, tesouro, personagem, outro; nome, anotação de 300 caracteres, página da wiki, revelado). O mestre põe marcadores com um clique, arrasta para mover, marca "Grupo aqui" num marcador ou posiciona o grupo à mão. Jogadores recebem só os locais e marcadores revelados; o link para a wiki só sai se a página também estiver revelada.
- **Na API:** [`table.js`](../server/src/table.js), com os relógios em `groups.table_clocks` e os itens em `group_handouts`; a loja e a próxima sessão dividem `groups.table_extra`; o baú fica em `groups.table_chest`; wiki e mapas dividem `groups.table_world`, e as imagens deles ficam em `group_pics` (servidas por `/api/img/tablepic`). O banco é lido uma vez, quando a API sobe. `/api/changes` e `/api/chat/summary` levam só a versão de cada mesa (`tables`), e o site busca o conteúdo quando ela muda ([`local-db/table.js`](../src/local-db/table.js)). O que não é público nunca sai para jogadores.

## Ferramentas da mesa: segurança, enquete e rolagens

Ficam no alto da Mesa ([`TableTools.tsx`](../src/components/table/TableTools.tsx)), para o mestre e para os jogadores. **Carta X**: qualquer um toca; todos veem o aviso, e o mestre recebe um alerta (e a notificação do Windows no app). Quem tocou fica em segredo, a não ser que o mestre ligue "Saber quem tocou a carta X" em Linhas e véus; mesmo assim, só ele vê. **Linhas e véus**: lista combinada na sessão zero, guardada em `table_safety`; quem sugere não aparece. **Enquete**: uma por mesa, só na memória (some em 3 h), votos secretos por padrão. **Rolagens**: `shareRoll` também manda cada rolagem da ficha para as mesas do personagem (`postTableRoll`), só memória. As funções `polls`, `safetyTools` e `tableRolls` vêm desligadas e o mestre liga em Funções: desligada, a ferramenta some para todos, o mestre inclusive, e a API recusa (rolagens: nada é guardado). Link de espectador: o mestre cria em "Espectadores", no alto da página do grupo; a rota `/assistir/:código` ([`WatchTable.tsx`](../src/routes/public/WatchTable.tsx)) usa o mesmo `TvView` da Tela da mesa, sem login.

## Classes da mesa

O mestre cria classes que só existem neste grupo, na aba Classes ([`GroupClasses.jsx`](../src/routes/groups/GroupClasses.jsx), [`ClassEditor.jsx`](../src/routes/groups/ClassEditor.jsx)): em branco, a partir de uma classe dos livros ou de uma que está numa ficha do grupo. Ficam em `group_classes` (até 20), como rascunho ou publicadas; os jogadores só recebem as publicadas.

- `/api/groups` leva só `classesRev`; a lista vem de `/api/groups/:id/classes` quando alguma tela precisa ([`local-db/classes.js`](../src/local-db/classes.js)).
- Na ficha, a classe entra como **cópia** (`isHomebrew: true`, com `look` e `groupClass: { groupId, id, rev }`). Se o mestre muda o conteúdo, a ficha oferece atualizar, mantendo níveis, feitiços, poder heroico e a escolha de PV ou PM (`refreshSheetClass` em [`libs/groupClasses.js`](../src/libs/groupClasses.js)). Recolher ou excluir não mexe em quem já tem.
- Os poderes heroicos da classe aparecem na escolha da Habilidade Heroica enquanto ela estiver publicada.

## Teste em grupo

Um líder e quem apoia, cada um no próprio aparelho ([`GroupCheck.jsx`](../src/components/battle/GroupCheck.jsx), [`local-db/checks.js`](../src/local-db/checks.js)). Na API, [`checks.js`](../server/src/checks.js) guarda só em memória: um teste por grupo, 30 min aberto ou 5 min depois do resultado. `/api/changes` e `/api/chat/summary` levam o resumo (`checks`), e só com um teste aberto o site pergunta o andamento a cada 3 s. A conta final (`groupCheckResult` em `libs/combat.js`) é a mesma da Iniciativa.

## Diário da campanha

Tabela `group_journal` ([`journal.js`](../server/src/journal.js)), lista em [`Journal.jsx`](../src/routes/groups/Journal.jsx). Criar e editar é uma página própria, `/groups/:groupId/diario/:entryId` (`nova` cria; `?tipo=` e `?titulo=` preenchem o começo), em [`JournalEntryPage.jsx`](../src/routes/groups/JournalEntryPage.jsx): com o mesmo `MarkdownField` das fichas (barra de ferramentas, Ctrl+Z, pré-visualização); Ctrl+S salva. A leitura usa o `Markdown` de `components/shell/MarkdownField.jsx`, com `[[Nome]]` virando link. Tipos: mundo, lugar, personagem, vilão, mistério e sessão. O que tem `secret` nunca sai da API para jogadores, e só o mestre marca. Cada gravação leva `base` (a versão aberta): se outra pessoa gravou antes, 409. Gravar toca o grupo, e é por isso que os outros aparelhos recarregam a lista.

## Chat

- Conversa da mesa (`to_uid` NULL) e conversas particulares entre dois membros.
- A tela cheia fica em [`GroupChat.tsx`](../src/routes/groups/GroupChat.tsx). Os mini chats no rodapé ([`ChatDock.tsx`](../src/components/shell/ChatDock.tsx)) aparecem em qualquer página, e o sino ([`NotificationBell.tsx`](../src/components/shell/NotificationBell.tsx)) mostra as não lidas de todos os grupos.
- **Avisos em pop-up:** [`Alerts.tsx`](../src/components/shell/Alerts.tsx) e [`alertStore.ts`](../src/components/shell/alertStore.ts) mostram até 3 avisos temporários (mensagens, pedidos, efeitos, presentes, links, membros novos). Tocar abre o assunto.
- "Lido até" fica só no aparelho (`chatLastRead`/`markChatRead`).
- Com o chat desligado pelo mestre, a API devolve listas vazias e recusa envios. O mestre e as conversas com o mestre nunca são bloqueados.

## Ofertas de itens e zênites

```mermaid
sequenceDiagram
  participant A as Ficha de quem dá
  participant API
  participant B as Ficha de quem recebe

  A->>A: tira o item (ou os zênites) da ficha
  A->>API: POST /api/groups/:id/offers
  Note over API: item_offers.status = pending
  B->>API: GET /api/offers?charId= (a cada 30 s)
  alt zênites
    B->>API: accept (automático)
    B->>B: soma os zênites
  else item aceito
    B->>API: accept
    B->>B: põe o item na ficha
  else item recusado
    B->>API: decline
    A->>API: GET /api/offers (vê "declined")
    A->>API: returned
    A->>A: o item volta para a ficha
  end
```

O mestre também pode entregar uma **recompensa** (oferta sem personagem de origem), por exemplo pelo resumo do combate. Presentes pendentes viram aviso em pop-up.

A API só guarda o registro e o estado da oferta. **As fichas são alteradas pelos donos, no próprio aparelho**, porque só o dono grava a própria ficha. A transição de estado é atômica (`UPDATE … WHERE status = <esperado>`), então uma oferta não é aceita duas vezes. Código no site: [`Transfers.jsx`](../src/components/player/equipment/Transfers.jsx) (`useAutoOffers`, `OffersPanel`) e [`local-db/offers.js`](../src/local-db/offers.js).

## Rolagens no Discord

`shareRoll` no site manda a rolagem para `POST /api/groups/:id/roll`. A API:

- se o grupo tem o bot vinculado, põe a rolagem na fila do bot (`bot.enqueue`), que a entrega no próximo `/api/bot/poll`;
- se tem webhook, publica direto no Discord como embed (crítico em âmbar, falha crítica em vermelho).

Na ficha e na tela de combate, [`DiscordRolls.jsx`](../src/components/player/playerSheet/DiscordRolls.jsx) mostra se as rolagens estão indo (`ficha.discordRolls`) e liga ou desliga. Vão testes, ataques, feitiços e rituais.

A rolagem leva o nome e a foto do perfil e, se a conta do Discord estiver vinculada e a conexão com o DRolling ligada, o `discordId`. Também leva `drollingCharacter` (o personagem do DRolling escolhido, ou nada para o ativo) e `show` (`picture`, `mention`, `dice`, `text`); o texto da ação e o detalhe dos dados saem da rolagem quando a pessoa os desligou. O webhook segue as mesmas escolhas.

## Servidor do Discord

O mestre cola um convite (`discord.gg/…`) em Ajustes, e os membros veem o nome, o ícone e o botão para entrar ([`DiscordServer.tsx`](../src/routes/groups/DiscordServer.tsx)). É só um link: não usa o bot nem muda quem entra no grupo. Fica em `groups.discord_server`; convite vencido some para os jogadores.

## Campanha no Roll20

Funciona como o servidor do Discord: o mestre cola o *Player Join Link* (`app.roll20.net/join/<id>/<código>`) em Ajustes, e os membros veem o botão para entrar em Informações e na linha de links da Mesa ([`Roll20.tsx`](../src/routes/groups/Roll20.tsx), [`roll20.js`](../server/src/roll20.js)). Fica em `groups.roll20`. O Roll20 não tem consulta pública do convite, então o nome é escrito pelo mestre e o site não sabe se o link ainda vale. O desenho é um d20 comum: o logotipo deles exige autorização.

## Playlist no Spotify

O mestre cola em Ajustes o link de uma música, de uma playlist ou de um álbum. O servidor guarda só `{ type, id }` ([`server/src/spotify.js`](../server/src/spotify.js)), e o endereço do player é sempre montado pelo site. O jogador faz o mesmo na ficha (Informações → Música do personagem, campo `spotify`), com o botão **Música** no alto dela. O cartão do grupo fica na aba Mesa, e **Ouvir aqui** abre o player oficial ([`SpotifyPlayer.tsx`](../src/components/shell/SpotifyPlayer.tsx)), montado fora das rotas para a música continuar ao trocar de página.

Regras deles, que o código precisa manter ([termos dos widgets](https://developer.spotify.com/documentation/embeds/terms), [marca](https://developer.spotify.com/documentation/design)):

- O player aparece como é entregue: nada por cima, sem esconder e sem mudar a forma. Por isso ele só abre ou fecha, sem um modo "tocando escondido", e os botões ficam ao lado. A largura é 372 (o mínimo deles é 280), e a altura vai de 80 para 352 pelo botão.
- Não há volume: nem o iframe nem a iFrame API oferecem. O Web Playback SDK teria, mas exige Premium e um app aprovado; em modo de desenvolvimento, só 5 pessoas podem usar.
- A conta é a do navegador. Quem pede acesso aos cookies é o próprio player, no play.
- Nada do Spotify é carregado antes do clique, menos a capa da música tema no editor de NPC, só para o dono (`GET /api/music/…`). A capa fica inteira, sem nada por cima, e leva à página da música. Os cookies deles estão na Política de Privacidade.
- O símbolo fica em preto ou branco, com 21 px ou mais. Verde, só sobre preto ou branco puro.
- Não sincronizar a música com cenas ou efeitos do site, nem tocar por ação do mestre.

## Playlist no YouTube

Igual ao Spotify, em `groups.youtube` e no campo `youtube` da ficha: o servidor guarda só `{ type: "playlist" | "video", id }` ([`server/src/youtube.js`](../server/src/youtube.js), cópia em `src/libs/youtube.js`, conferida por `server/test/youtube.test.js`). Aceita links de playlist (`list=`), de vídeo (`watch?v=`, `youtu.be`, `shorts`) e o código de incorporar. O mesmo player do canto (`SpotifyPlayer.tsx`, item com `provider: "youtube"`) mostra o player do `youtube-nocookie.com`, que toca também no app para Windows.

Regras deles ([termos da API](https://developers.google.com/youtube/terms/developer-policies), [marca](https://developers.google.com/youtube/terms/branding-guidelines)): o player fica como é entregue, com pelo menos 200 × 200 px e nada por cima; o ícone (`YoutubeIcon`) vai nas cores oficiais, vermelho com o triângulo branco, sem mudar a forma; nada carrega antes do clique (menos a imagem do tema no editor de NPC, só para o dono); e nada sugere parceria. A Política de Privacidade cita o Google.

## Ver como jogador

O botão na página do grupo abre `?ver=jogador`: a mesma tela, com os dados que a API daria a um jogador **sem personagens** na mesa (`?as=player`, com o id `~jogador`). Quem filtra é o servidor, pelas mesmas funções usadas para os jogadores de verdade.

- [`playerView.js`](../src/local-db/playerView.js) busca os dados e os entrega por contexto: dentro dele, `useGroup`, `useTable`, `useGroupClasses`, `useGroupPresence` e `useAuthState` respondem como jogador. Tela nova do grupo que busque dados próprios deve olhar `usePlayerView()`.
- Enquanto está aberto, `api()` recusa qualquer gravação no grupo (`blockWrites`).
- O chat fica de fora, e a barra do topo continua sendo do mestre.

## Combate da mesa

O mestre abre um encontro do simulador para os jogadores de um grupo acompanharem ao vivo e mandarem ações.

```mermaid
sequenceDiagram
  participant M as Mestre (combatSimulator)
  participant API
  participant J as Jogador (PlayerCombat / BattleInbox)

  M->>API: PUT /battle { encounterId, battle, open: true }
  Note over M,API: battleSnapshot: só NPCs visíveis, relógios públicos,<br/>PV só com showHp, sem PM/notas/Pontos Ultima
  loop a cada 3 s
    J->>API: GET /battle?v=<versão>
    API-->>J: { battle, v } ou { same: true }
  end
  J->>API: POST /battle/actions { kind: attack, targets, total, damage, type, vs }
  M->>API: POST /battle/actions/:id { status: done, results }
  API-->>J: só "acertou"/"errou" por alvo
  M->>API: POST /battle/hits { charIds, mode: damage, amount, type, conds }
  J->>API: POST /battle/hits/:id { status: accepted, taken }
  J->>J: aplica na ficha (só o dono grava)
  M->>API: DELETE /battle?encounter=<id>
```

- **O que os jogadores veem** é montado no aparelho do mestre por `battleSnapshot` ([`src/libs/liveBattle.js`](../src/libs/liveBattle.js)) e conferido campo a campo pela API (`cleanBattle` em [`server/src/battles.js`](../server/src/battles.js)). NPC escondido não sai do aparelho do mestre. O estado de saúde aparece como Ileso, Ferido, Em crise ou Caído. PV exatos só com `showHp`.
- **Cor e ícone:** `battleSnapshot` manda `styles` (cor e ícone dos dois grupos) e `icon` (o ícone do combate, quando não é imagem); `cleanBattle` só aceita nomes curtos de letras. O plano de fundo vai como `bgSig` (sinal curto de que mudou) ou `bgUrl` (link https): com o sinal, a API lê a imagem do encontro só quando ele muda, guarda o resumo e manda `bg` como `/api/img/encbg/<encontro>/<resumo>` (tipo `encbg` em `store.getImage`). A tela do jogador aplica o mesmo `.combat-bg`.
- **Vários combates por grupo**, até 6 (`MAX_OPEN`). Cada encontro aberto é um combate, guardado por `encounterId` (`groups.battle` vira `{ [encounterId]: combate }`; o formato antigo, um combate só, ainda é lido). Abrir outro não fecha o primeiro. Um `PUT` sem `open` de um combate que não está aberto é recusado (409). As rotas `/battle`, `/battle/actions` e `/battle/hits` levam `?encounter=<id>`; sem ele vale o mexido por último (TV e telas antigas). `GET /battles` lista os abertos para a aba **Combates**. Votos em quem age: `POST /battle/vote?encounter=` `{ target }` (quem tem personagem na luta, só com o lado dos jogadores, sem vez nem Iniciativa); os votos ficam no combate (`votes`, por uid) e zeram quando a vez, o lado ou a rodada mudam. O `GET` manda `votes: { count, mine, voters, cast }`. Quando todos votaram e há um mais votado (sem empate), o aparelho do mestre dá a vez a ele; os cartões do mestre mostram os votos. Relógio visível: o mestre liga pelo olho na aba Relógios, com confirmação ao mostrar, escolhendo "Com as seções" (`public: true`) ou "Sem as seções" (`public: "vague"`: os jogadores recebem só `{ vague: true }`, sem o nome nem o progresso, e veem "Relógio" com um ícone: sabem apenas que existe um relógio). Pedido `join`: um jogador pede para entrar com um personagem da mesa que não está na luta (a API confere que é dele e da mesa). O combate guarda quem abriu (`by`): só essa pessoa conduz (`own`); o id do encontro sai para todos porque endereça o combate, mas o encontro continua só do mestre. No site, cada combate é a chave `"<mesa>~<encontro>"` (`battleKey` em `local-db/battles.js`), e a tela do jogador fica em `/battle/<mesa>/<encontro>`.
- **Ações dos jogadores** (`attack`, `spell`, `note`, `turn`): até 8 pendentes por pessoa. Um `ref` igual substitui o pedido anterior que ainda espera (re-rolagem). O jogador só fica sabendo se acertou: o dano final revelaria as afinidades do NPC.
- **Golpes do mestre** (`damage`, `heal`, `mploss`, `mpgain`, mais condições): cada dono aceita ou recusa no próprio aparelho. Ao aceitar, a ficha muda ali ([`BattleInbox.jsx`](../src/components/battle/BattleInbox.jsx)).
- **Vez e fim de turno:** o mestre marca de quem é a vez. O jogador recebe aviso quando chega a vez de um personagem seu, e "fim de turno" marca o personagem como já agiu. Pular é um fim de turno com o título `SKIP_TITLE`.
- **Avançar e voltar:** `encounters.turnLog` guarda quem agiu na rodada, em ordem, e `lastRound` guarda a rodada anterior. Ambos são mantidos por `trackTurns`, `advanceTurn` e `backTurn` ([`libs/combat.js`](../src/libs/combat.js)), qualquer que seja o botão usado.
- **Companheiro do Andarilho:** não tem turno próprio, então não entra na conta da rodada. Os ataques dele chegam ao mestre como ações do dono. Os outros jogadores veem o nome e, com `showVitals`, os PV (`state.p` em `charstate.js`).
  - Ele age uma vez por rodada: `companionCombat.acted` guarda `abertura:rodada`. A guarda dura até começar a vez do dono.
  - O golpe do mestre nele não passa por `sendHit`: o `HitPlayersDialog` grava direto em `companionCombat`, com afinidades, guarda e imunidades já na conta (`companionHit`). O alvo tem o id `<ficha>:pet`, também usado no sorteio de alvo.
- **Na tela do jogador:** a mira (ícone de alvo no cartão de um adversário) marca o alvo só naquela aba (`src/lib/aim.js`), e ataques, feitiços, estudo e "Outra ação" já abrem com ele. "Guarda" escolhe quem proteger e vai como pedido `note` ("Guarda, protegendo X"). Fora da vez, "Outra ação" pode ficar para "Na minha vez" (guardada no `localStorage`, `aniq.plan.<openedAt>.<id>`) e é enviada sozinha quando a vez chega. Pedido `fabula`: o jogador pede para gastar um Ponto de Fabula; o mestre confirma em Pedidos e o site tira 1 de `info.fabulapoints` da ficha (gravação de mestre). Quando vira a vez dos jogadores e um personagem seu não agiu, o aparelho vibra de leve e mostra um aviso.
- **Rolagem, reações, ordem e resumo:** o mestre (resultado de uma rolagem do NPC) e o jogador (teste do combate) podem "Mostrar à mesa": os outros veem um cartão no alto com os dados girando (~600 ms, com mola leve; com movimento reduzido, o número direto), crítico em verde e falha crítica em vermelho, que some em 4 s ([`TableFx.jsx`](../src/components/table/TableFx.jsx), `rollCard` em `libs/tableFlash.js`). No resumo de um cartão (tela do jogador), seis reações sobem por ~900 ms em cima do cartão em todas as telas que o mostram (`data-react` nos cartões do mestre e do jogador; quem reagiu vê na hora, por `echoFlash`). "Nesta rodada" ([`RoundTimeline.jsx`](../src/components/battle/RoundTimeline.jsx)) lista quem já agiu, na ordem (`enc.turnLog` no mestre, `battle.log` no jogador), sem animação; dá para esconder em Configurações do painel. No resumo da luta, "Salvar no diário" cria uma anotação de sessão "Luta: …" e "Mostrar aos jogadores" manda o resumo como cartão `summary`.
- **O que os jogadores veem dos NPCs:** sem "Mostrar PV e PM dos NPCs", só o estado (Ileso, Ferido, Em crise, Caído), sem barra. Um Estudo bem-sucedido guarda os PV e PM daquele momento (`combatStats.seen`, só no NPC estudado), que vão no perfil (`known.seen` com a rodada) e aparecem como barra "no Estudo", sem acompanhar o combate. Com "Mostrar as condições e mudanças de atributo", vão as 6 condições padrão e o dado de atributo mudado (`dice`); efeitos próprios do NPC ficam com o mestre. "Esconder só o nome" (menu do NPC) faz os jogadores verem um apelido (`combatStats.anon`, "???" por padrão) em vez do nome, inclusive em golpes, rolagens e revelação. Relógio "sem as seções" vai sem o nome e sem progresso: os jogadores sabem apenas que existe um relógio. Quando um jogador encerra o turno e só NPCs (ou ninguém do lado dos jogadores esperando) podem agir em seguida, a lista "Quem age agora?" já abre na barra do mestre. Pedido negado: aviso na hora para o jogador e a lista "Negados pelo mestre" em Pedidos, que ele dispensa. Botão direito nos cartões abre o menu do cartão (mestre: o mesmo do ⋯; jogador: resumo, retrato, mirar, votar).
- **Mapa de zonas:** na aba Zonas (mestre e jogadores), "Mapa" (padrão) ou "Lista", escolha de cada pessoa (`aniq.zonesView`, vai para a conta). No mapa ([`ZoneMap.jsx`](../src/components/combatSim/ZoneMap.jsx)) cada zona é uma área com posição e tamanho em % (`zone.box = { x, y, w, h }`; sem `box`, a posição é automática, até 4 por linha), com os retratos de quem está nela. O mestre arrasta a zona para mover, o canto para mudar o tamanho e os retratos entre as zonas (soltar fora do mapa tira da zona; tocar no retrato e depois na zona também funciona). A zona segue o ponteiro sem animação; o retrato que muda de zona desliza com mola. O `box` vai para os jogadores no retrato do combate (`cleanBattle` limita os valores).
- **Rolar no Discord:** com a conta do Discord vinculada (Contas conectadas), cada ataque em Minhas ações tem "No Discord". O pedido vai ao mestre com `discord: true`, a `base` do dano (arma e bônus) e o que digitar (`roll`, ex.: `1d10+1d8+1`); o jogador vê "Role no Discord: …" e o mestre, "Esperando a rolagem". Quando a pessoa rola no DRolling, o bot manda o resultado para `POST /api/bot/roll` e ele entra no pedido; o card vira o pedido de ataque de sempre, com resultado e dano.
- **Persistência:** o combate fica em memória e em `groups.battle`, para sobreviver a um reinício da API. Fica guardado o histórico das 60 ações e 60 golpes mais recentes, sem nunca descartar pendentes. Some sozinho depois de 12 h sem uso.
- **Aviso em qualquer tela:** os combates abertos chegam na resposta de `/api/presence`, e [`LiveBattleNotice.jsx`](../src/components/shell/LiveBattleNotice.jsx) avisa o jogador. Com `chars`, o [`CharacterCard`](../src/components/shell/CharacterCard.tsx) mostra as espadas no retrato de quem está na luta, em Personagens e no grupo.

Arquivos do lado do mestre: [`combatSimulator.jsx`](../src/routes/combat/combatSimulator.jsx), [`LiveBattleDialog.jsx`](../src/components/combatSim/LiveBattleDialog.jsx), [`ActionInbox.jsx`](../src/components/combatSim/ActionInbox.jsx), [`HitPlayersDialog.jsx`](../src/components/combatSim/HitPlayersDialog.jsx). Do lado do jogador: [`routes/battle/PlayerCombat.jsx`](../src/routes/battle/PlayerCombat.jsx), [`components/battle/`](../src/components/battle). Chamadas à API: [`local-db/battles.js`](../src/local-db/battles.js).


### Painel da rodada

Na tela de combate dos jogadores ([`PlayerCombat.jsx`](../src/routes/battle/PlayerCombat.jsx)), a ordem segue a do mestre: em cada grupo, quem age, quem vai agir, depois "Já agiram" e "Caídos", com as marcas dos turnos. A situação de cada um (Agindo, Vai agir, Já agiu, Pulou, Caído) sai de `roundState` em [`RoundPanel.jsx`](../src/components/battle/RoundPanel.jsx), que também mostra o painel da rodada na Tela da mesa.

- **Grupos do combate:** os dois lados que se alternam têm nome e membros definidos pelo mestre (`encounters.groups: { pc, npc }` e `encounters.groupOf: { "pc:<id>" | combatId: "pc" | "npc" }`, só quem está fora do grupo de sempre). `battleSnapshot` manda `groups` (só se renomeados) e `g` nos NPCs aliados (`g: "pc"`) e nos personagens do outro grupo (`g: "npc"`); `cleanBattle` corta os nomes em 30 letras. O painel da rodada dos jogadores agrupa por isso e usa os nomes.
- A ordem vem de `encounters.turnLog`: `battleSnapshot` manda `log` só com personagens da mesa e NPCs visíveis, `cleanBattle` confere de novo, e o `GET` tira personagens que a pessoa não vê.
- `roundAt` (quando a rodada atual começou) é marcado pela API ao ver a rodada mudar no `PUT`, sem ida extra ao banco.

### Zonas do combate

Fabula Ultima usa zonas, não quadradinhos. No combate do mestre, a aba **Zonas** da lateral ([`ZonesBoard.jsx`](../src/components/combatSim/ZonesBoard.jsx)) cria até 8 zonas com nome e põe cada personagem e NPC numa delas: arrastando a ficha, ou tocando na ficha e depois na zona. Fica no encontro (`zones: [{ id, name, tokens: ["pc:<id>" | chave do NPC] }]`). Com o combate aberto para a mesa, `battleSnapshot` manda só as fichas que os jogadores veem (sem NPC escondido nem personagem de outra mesa), `cleanBattle` confere de novo, e as zonas aparecem na tela de combate dos jogadores e na tela da mesa. Só o mestre move as fichas.

### Mapa do combate

Um quadro à parte das zonas, com as fichas em posição livre ([`BattleBoard.jsx`](../src/components/combatSim/BattleBoard.jsx), painel do mestre em [`BoardPanel.jsx`](../src/components/combatSim/BoardPanel.jsx)). No combate do mestre, a aba **Mapa** da lateral guarda `enc.board = { shown, bg: "none" | "combat" | "url", url, pins: [{ k, x, y }] }` (`k` é a chave da ficha, `x` e `y` em % do quadro). O mestre arrasta as fichas da bandeja "Fora do mapa" para o quadro e entre pontos do quadro (ou toca na ficha e depois no ponto); soltar fora tira a ficha do mapa. O fundo é nenhum, o plano de fundo do combate ou um link https. É **temporário**: vive no encontro e some com "Limpar o mapa". Começa só para o mestre: com "Mostrar à mesa", `boardFor` ([`liveBattle.js`](../src/libs/liveBattle.js)) manda `board` só com as fichas que os jogadores veem (sem NPC escondido nem personagem de outra mesa) e `cleanBattle` confere de novo (posições limitadas a 0 a 100, sem chave repetida, link só https). Os jogadores veem a aba Mapa na tela de combate e a TV da mesa mostra o quadro; só o mestre move as fichas.

**Zonas ou mapa.** O mestre escolhe uma só forma de mostrar o campo: a aba **Campo** do combate tem um seletor Zonas / Mapa (`enc.fieldMode`, `fieldMode()` em [`liveBattle.js`](../src/libs/liveBattle.js); sem escolha, quem já tem mapa e nenhuma zona abre no Mapa). Só o modo escolhido vai para a mesa (`zones` ou `board` no resumo); trocar não apaga o outro. O modelo de layout **Foco no mapa** (bloco `map` em [`combatLayout.js`](../src/lib/combatLayout.js)) põe o mapa grande ao lado da ordem e liga o modo Mapa.

**Câmera e tela cheia.** Em `BattleBoard`, cada pessoa tem a sua câmera (não é salva nem enviada): roda do mouse ou pinça dão zoom (1x a 4x), arrastar o fundo move, os botões aproximam, afastam, voltam ao mapa inteiro e abrem a tela cheia (Esc sai). As fichas mantêm o tamanho ao dar zoom.

**Donos movem as próprias fichas.** O jogador arrasta a sua ficha (`canMove`, vinda de `mine`) e o app manda um pedido `move` (`ref: "move:pc:<ficha>"`, com `pos` em % do quadro) para `POST /api/groups/:id/battle/actions`. O servidor confere o dono, guarda a posição no combate aberto na hora (todos veem no próximo sondar de 3 s; quem moveu vê a posição provisória na hora) e, quando o mestre publica de novo, reaplica os movimentos que ainda esperam resposta (`upsertPin` em `battles.js`). A tela do mestre guarda a posição no encontro e responde o pedido sozinha; pedidos `move` não aparecem na caixa de pedidos. Sem mapa aberto para a mesa, o pedido volta 409.

**Outra janela (app).** Em Campo > Mapa, "Abrir o mapa em outra janela" usa `aniqDesktop.openWindow("/mapa/<mesa>")` ([`BoardWindow.tsx`](../src/routes/desktop/BoardWindow.tsx), rota de painel como `/tv/`): só o mapa, em tela cheia, com a visão da mesa. Nenhuma mudança no app instalado: sem `openWindow` (navegador ou app antigo) o botão não aparece.

**Cenas** ([`scenes.js`](../src/libs/scenes.js), [`SceneBar.jsx`](../src/components/combatSim/SceneBar.jsx)). O mestre pode ter até 12 mapas por combate ou cenário. `enc.board` (`{ id, name, n, bg, url, img, pins, tok, shown }`) é a cena que **ele está vendo e editando**; as outras esperam em `enc.scenes`. `enc.focus` é a **cena em foco**, a única que vai para a mesa (`focusScene`), sem o nome.

- Clicar numa cena só abre para o mestre preparar; o seletor avisa "só você vê". **Pôr em foco** é o que muda a tela da mesa. Quem move a própria ficha mexe na cena em foco (`moveOnFocus`), mesmo com o mestre em outra.
- Uma cena nova começa vazia e fora de foco, e inserir uma imagem não põe ninguém no mapa. Quem está fora espera na bandeja ([`MapTray.jsx`](../src/components/combatSim/MapTray.jsx)): arrastar solta no ponto, tocar põe no meio, e "Pôr todos" faz duas fileiras.
- Personagens e NPCs da lateral também podem ser arrastados direto para o ponto do mapa (`NpcDrag`, alvo `data-map-drop`), mesmo os que já estão no combate.
- O `SceneBar` manda a mudança como função do encontro, para não gravar por cima do que mudou enquanto a janela estava aberta.

**Tokens.** O tamanho é fixo em relação ao mapa: `board.tok` (3, 4 ou 6) é a % da largura com 100% de zoom, e o token cresce e encolhe com o zoom, sem ficar menor que 26 px (`tokenPx`). `pins[].s` multiplica um token só (1 a 3). `cleanBattle` limita os dois, e `upsertPin`/`movePin` mantêm o tamanho ao mover. O toque abre um menu curto; botão direito ou toque longo, o completo ([`TokenMenu.jsx`](../src/components/combatSim/TokenMenu.jsx)). O arraste e a câmera mexem direto no elemento, e o estado só muda ao soltar (`settle` guarda no quadro seguinte): não volte a pôr estado do React em `pointermove`.

**Desfazer no mapa** ([`listHistory.js`](../src/libs/listHistory.js)). Pôr, mover, mudar o tamanho e tirar tokens têm história própria (até 40 passos, só nesta tela), separada da do combate. Cada passo guarda a cena e só os tokens que mudaram, então desfazer não volta um token que outra pessoa moveu depois. `act` em `combatSimulator.jsx` reconhece sozinho a mudança que é só de `pins`. Ctrl+Z desfaz o mais recente entre mapa e combate; refazer existe só no mapa. Imagem, fundo e cenas continuam no Desfazer do combate. Os Locais usam as mesmas funções.

### HUD no mapa

Com mapa, a tela do combate é a HUD ([`BattleHud.jsx`](../src/components/battle/BattleHud.jsx)), para o mestre e para os jogadores: o mapa é o fundo e o combate fica por cima. `hudMode` em `aniq.combatView` escolhe "Com mapa" (padrão), "Sempre" ou "Nunca" (`hudWanted`), em Configurações do painel > HUD, onde também fica a barra lateral (padrão: ao passar o mouse). A engrenagem da lateral abre essas configurações direto. Para o mestre, conta como mapa ter imagem em qualquer cena e ele não estar escondido (`mapOn`); para o jogador, o mestre estar mostrando um mapa com imagem ou uma cena ainda vazia de um combate que tem outras com imagem (`board.hud`). Sem nenhuma imagem, ou com "Mostrar à mesa" desligado, os dois voltam aos blocos. Inserir uma imagem liga "Mostrar à mesa".

- **O que mostra:** o adversário em destaque no alto (o mirado, quem age ou o primeiro de pé), com barra só se o mestre liberou os PV; o grupo em cartas embaixo, com PV e PM dentro da carta, até 2 ou 3 condições e "+N", e a de quem está na vez maior; e as ações do jogador em ícones. O anel azul num feitiço mostra quanto falta de PM. "Todas", "Guarda" e "Estudar" abrem o `MyActions` numa janela; atacar e lançar usam a ilha de preparo da ficha.
- **Só o mapa:** o botão ao lado do de tela cheia esconde a HUD e a barra de turnos; o mesmo botão traz de volta. Não fica salvo.
- **Rodada:** fica no cabeçalho; em tela cheia e no celular, na barra de turnos. No celular o jogador não tem cabeçalho: a engrenagem e o botão Mesa ficam ao lado das abas de baixo.
- **Zoom:** a régua ([`ZoomRuler.jsx`](../src/components/combatSim/ZoomRuler.jsx)) mostra a % ao aproximar ou afastar e some 1,6 s depois; o mouse em cima traz de volta, e arrastar muda o zoom.
- **Quem começa:** na HUD, a barra de turnos mostra "Quem começa?" enquanto ninguém escolheu, e abre a mesma `InitiativeBar` dos blocos numa janela.
- **Tela cheia:** a HUD fica acima da barra do site (z 1110) e abaixo da barra de turnos (1120), da ficha em janela (1130), do chat e dos avisos. Esc sai, e a página não rola por trás. As duas coisas são da própria HUD.
- **Mestre:** `masterBattle` ([`masterHud.js`](../src/libs/masterHud.js)) monta o combate sem esconder nada. A HUD entra no lugar dos blocos, com a ficha aberta ao lado. "N fora do mapa" põe quem falta. Sem mapa (modo "Sempre"), todos aparecem em posições automáticas (`autoPins`), guardadas ao arrastar o primeiro.
- **Ficha do jogador:** abre numa janela no meio da tela ([`SheetWindow.jsx`](../src/components/battle/SheetWindow.jsx)): arrasta pelo título, muda de tamanho pelas bordas e cantos (`aniq.battleSheetSize`), minimiza (continua montada), maximiza, fecha ou vai para o lado do mapa (`aniq.battleSheetBeside`). Ao lado, o puxador entre o mapa e a ficha escolhe quanto ela ocupa, de 24% a 60% (`aniq.battleSheetWidth`). "Completa" troca a ficha compacta pela inteira (`aniq.battleSheet`).
- O `BattleBoard` entra com `fill`: o mapa fica sempre em 16:9 (os tokens caem no mesmo ponto da imagem em qualquer tela) e a câmera começa enquadrando todos os tokens na área livre entre os painéis (`frameAll` em [`scenes.js`](../src/libs/scenes.js)); se não couberem, fica na ficha da pessoa. Ela se ajusta quando a tela muda de tamanho, até a pessoa mover o mapa; "Enquadrar todos os tokens" volta. No toque não há botões de zoom (é com dois dedos).

### Cenário da mesa

A mesa pode ter um **cenário** sempre aberto ([`Scenario.tsx`](../src/routes/groups/Scenario.tsx)): um encontro com `enc.scenario`, um por mesa. O mestre cria no cartão do topo da Mesa (nome e, se quiser, o link da imagem); o mapa começa vazio, com os personagens da mesa na bandeja, e ele abre para todos na hora. É a mesma tela do combate com `enc.calm`: só o mapa, o grupo e a ficha, sem rodada, vez nem ações, e os jogadores movem os próprios tokens. No cenário a tela é sempre a HUD, mesmo sem imagem.

- **Iniciar confronto** tira o `calm`: a tela de todos vira o painel de combate, no mesmo mapa, na cena em foco. Antes, uma janela ([`StartFightDialog.jsx`](../src/components/combatSim/StartFightDialog.jsx)) reúne adversários (e quais começam escondidos), quem luta, quem começa (ou o teste de Iniciativa), o que a mesa vê e as configurações do combate; nada muda até confirmar. Quem fica de fora (`out` no `party`) continua no mapa e conta como quem já agiu em toda rodada.
- **Encerrar combate** ([`FightDialogs.jsx`](../src/components/combatSim/FightDialogs.jsx)) zera rodada, vez, Iniciativa e efeitos com prazo (PV, PM e condições ficam) e volta ao cenário. Pode tirar os adversários caídos, que no cenário saem também da lista. Um combate separado também pode acabar assim, com o mapa aberto (`calm` sem `scenario`).
- **Fechar para a mesa** deixa o cenário guardado; o cartão do topo passa a oferecer "Abrir cenário" (`reopenScenario`). O botão Sair leva à página da mesa sem fechar nada.
- **Na API:** `calm` e `scenario` vão no retrato do combate e em `/battles` e (`calm`) `/presence`. Um combate esquecido fecha em 12 h, um mapa aberto sem combate em 21 dias, e o cenário não fecha sozinho. Quando o combate começa dentro dele, `openedAt` recomeça, para o aviso de combate aparecer de novo.
- **No site:** `useOpenBattles` traz tudo que está aberto e `useLiveBattles`, só os combates: por isso o cenário não acende "em combate" nas fichas, nos cards nem no app, e o combate entra no histórico quando a tela volta ao cenário. O aviso de cenário aberto só aparece nos primeiros 15 min.

**Sem a HUD**, o jogador escolhe o modelo do painel na mesma categoria ([`playerLayout.js`](../src/lib/playerLayout.js), só neste aparelho): Clássico, Uma coluna, Mapa em cima ou Mapa ao lado.

### Onde se cria um combate

Em **Preparar › Combates**, na página da mesa ([`GroupBattles.tsx`](../src/routes/groups/GroupBattles.tsx)), que também tem o botão Configurações do combate. A aba Combate do site só cria **simulações** (`enc.simulation`): um combate só da pessoa, que não abre para uma mesa; as configurações aparecem na janela de criação (`NewEncounterDialog` com `simulation`).

**Imagem do mapa.** Em Campo > Mapa, "Inserir imagem do mapa" abre uma janela (`MapImageDialog` em [`BoardPanel.jsx`](../src/components/combatSim/BoardPanel.jsx)): o mestre cola o link (por enquanto só link https), aperta Enviar (o site confere se a imagem abre) e passa à edição: preencher ou caber inteira, zoom e posição (corte), girar de 90 em 90 graus e inverter. Nada muda antes de Confirmar; aí o mapa fica com o link e o enquadramento (`enc.board.img`). "Editar o mapa" reabre a edição, também para o fundo do combate. A mesa vê o mesmo enquadramento.


## Presença e quem está na ficha

No alto da página do grupo, ao lado de "N de M online", ficam as fotos de quem está na mesa ([`OnlineAvatars.tsx`](../src/routes/groups/OnlineAvatars.tsx)): até 5 lugares, com "+N" no último, e os ausentes no fim, apagados. O nome aparece ao passar o mouse, no foco ou no toque. Some junto com `showPresence`.

- O aparelho bate em `/api/presence` a cada 25 s (2 min com a aba oculta) com `online` ou `away` (aba oculta ou 5 min sem mexer), e com `offline` ao fechar a aba (`keepalive`). Sem batida por 100 s (5 min para quem está ausente), a API considera offline.
- `GET /api/groups/:id/presence` (a cada 12 s na página do grupo) devolve presença, "visto por último" e o estado dos personagens.
- Com uma ficha que está em grupo aberta, o aparelho bate em `/api/views/:ficha` a cada 10 s. A resposta lista quem mais está vendo, só entre pessoas de um grupo em comum e respeitando `showPresence`.
