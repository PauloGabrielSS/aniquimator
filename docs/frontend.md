# Frontend (`src/`)

Vite 6 + React 19. A entrada é [`src/index.jsx`](../src/index.jsx).

## Inicialização

```
<AppThemeProvider>                 ThemeContext: paleta, modo escuro, tema visual
  <ThemeProvider theme={muiTheme}> MUI, gerado da paleta
    <TooltipProvider>              Radix (shadcn)
      <LoginGate>                  tela de entrada no modo nuvem
        <HashRouter>
          LocalUploadPrompt        oferece enviar fichas locais para a conta
          DesktopActivity          (só no app) Discord e aviso de atualização
          LiveBattleNotice         aviso de combate aberto pelo mestre
          CommandPalette           busca rápida (Ctrl+K)
          Alerts                   avisos temporários em pop-up
          BattleInbox              golpes do mestre esperando aceite
          <ErrorBoundary><Routes/></ErrorBoundary>
      <Toaster/>
```

Antes de renderizar, `upgradeLegacyUrl()` converte endereços antigos sem `#`, e `startAutoBackup()` liga o backup no Google Drive. Um `vite:preloadError` (aba de um deploy anterior pedindo um arquivo que já não existe) recarrega a página uma vez ([`pwa/staleBuild.js`](../src/pwa/staleBuild.js)).

## Rotas

O app usa `HashRouter` (endereços como `/#/groups`): recarregar qualquer página funciona em qualquer hospedagem. As páginas, menos a Home, são carregadas sob demanda (`React.lazy`).

| Rota | Página | Assunto |
|---|---|---|
| `/` | [`Home.tsx`](../src/routes/Home.tsx) | Atalhos, download do app, créditos |
| `/pc-gallery` | [`player-gallery`](../src/routes/player-gallery/player-gallery.jsx) | Personagens, com pastas (`pc-folders`), filtro por grupo e arrastar para organizar |
| `/pc-gallery/:playerId` | [`player-edit`](../src/routes/player-edit/player-edit.jsx) | Ficha do personagem (edição e jogo) |
| `/character-sheet/:playerId` | [`character-sheet`](../src/routes/character-sheet/character-sheet.jsx) | Ficha para imprimir ou exportar como imagem (html2canvas) |
| `/npc-gallery` | [`npc-gallery`](../src/routes/npc-gallery/npc-gallery.jsx) | NPCs da pessoa |
| `/npc-gallery/:npcId` | [`npc-edit`](../src/routes/npc-edit/npc-edit.jsx) | Editor de NPC |
| `/npc-compedium` | [`npc-compedium`](../src/routes/npc-compedium/npc-compedium.jsx) | NPCs publicados por todos |
| `/combat-sim` | [`combatSimulatorEncounters`](../src/routes/combat/combatSimulatorEncounters.jsx) | Lista de encontros (até 50) |
| `/combat-sim/:id` | [`combatSimulator`](../src/routes/combat/combatSimulator.jsx) | Simulador de combate |
| `/battle/:groupId` | [`BattlePage`](../src/routes/battle/BattlePage.jsx) | Combate da mesa visto pelo jogador |
| `/groups` | [`Groups.tsx`](../src/routes/groups/Groups.tsx) | Seus grupos, criar e entrar por código |
| `/groups/:groupId` | [`GroupPage.tsx`](../src/routes/groups/GroupPage.tsx) | Página do grupo: membros, personagens, efeitos, chat, links úteis ([`GroupLinks.tsx`](../src/routes/groups/GroupLinks.tsx)), funções, Discord |
| `/join/:code` | [`JoinGroup.tsx`](../src/routes/groups/JoinGroup.tsx) | Entrar por link de convite |
| `/gm` | [`gm.jsx`](../src/routes/gm/gm.jsx) | Preparação, as ferramentas do mestre: jornada, masmorras, tabelas, materiais (guardado em `gm-tools`) |
| `/generate` | [`generator.jsx`](../src/routes/generator/generator.jsx) | Gerador e laboratório de itens ([`ItemLab.jsx`](../src/components/generator/ItemLab.jsx)) |
| `/roller` | [`roller.jsx`](../src/routes/roller/roller.jsx) | Volta para a última sala de rolagens ou abre uma nova |
| `/roller/:scope` | [`roller-scoped.jsx`](../src/routes/roller/roller-scoped.jsx) | Sala de rolagens compartilhada (`rolls`, filtrada por `scope`) e rolagens guardadas (`rolls-prepared`) |
| `/books` | [`BooksPage.jsx`](../src/routes/books/BooksPage.jsx) | Livros de referência e material de teste |
| `/download` | [`Download.tsx`](../src/routes/desktop/Download.tsx) | Baixar o app para Windows (consulta os Releases do GitHub) |
| `/desktop-login` | [`DesktopLogin.tsx`](../src/routes/desktop/DesktopLogin.tsx) | Confirma no navegador o login do app (veja [Autenticação](autenticacao.md#login-do-app-para-windows)) |

Duas pastas em `routes/` não são rotas:

- `routes/equip/` tem os editores de armas, armaduras, escudos e acessórios, usados pelos modais de equipamento da ficha.
- `routes/probs/probs.jsx` (calculadora de probabilidades) não está ligada a nenhuma rota.

As telas de ficha, NPC e combate são montadas com `key={id}` (`PlayerEditKeyed` e afins): trocar de aba remonta a página inteira, então nada do item anterior vaza para o novo.

## Dois sistemas visuais

O app está em transição:

| | Antigo | Novo |
|---|---|---|
| Biblioteca | MUI 5 (`@mui/material`, `@mui/base`) + Emotion | Tailwind 4 + componentes shadcn/ui e Animate UI (Radix, `class-variance-authority`, `motion`) |
| Onde | Boa parte das telas de ficha, NPC e equipamento | [`components/ui/`](../src/components/ui) (primitivos), [`components/shell/`](../src/components/shell) (barra, menus, diálogos, chat), Home, grupos, gerador, mestre, combate |
| Ícones | `@mui/icons-material`, `react-icons`, Font Awesome | `lucide-react` e ícones desenhados (game-icons.net) |

Telas novas e reformas usam o visual novo. `cn()` ([`lib/utils.ts`](../src/lib/utils.ts)) junta classes do Tailwind. O alias `@` aponta para `src` (exemplo: `@/components/ui/button`).

### Shell

- [`Layout.tsx`](../src/components/Layout.tsx) envolve as páginas: a barra do topo, as abas abertas ([`CharacterTabs.jsx`](../src/components/shell/CharacterTabs.jsx)) e os mini chats ([`ChatDock.tsx`](../src/components/shell/ChatDock.tsx)).
- [`TopBar.tsx`](../src/components/shell/TopBar.tsx) tem o menu de navegação, o indicador de salvamento, o painel de tema, o sino de avisos e o menu da conta.
- **Modos Jogador e Mestre** ([`lib/role.ts`](../src/lib/role.ts), [`RoleSwitch.tsx`](../src/components/shell/RoleSwitch.tsx)): os itens do menu ficam em [`nav.ts`](../src/components/shell/nav.ts), com os modos em `roles`. O que é do outro modo vai para "Mais"; nada é bloqueado. O modo também ordena a busca e a lista de grupos. Quem é mestre de algum grupo começa em Mestre; depois vale a última escolha, guardada por conta no navegador. Abrir uma página não troca o modo.
- [`MainMenu.tsx`](../src/components/shell/MainMenu.tsx) é a janela lateral do botão Menu. Fica montada uma vez em `index.jsx`, fora das páginas: a barra do topo é refeita a cada troca de página e cortaria a animação de fechar. `openMenu()` abre.
- Perguntas e avisos usam as janelas do app ([`shell/appDialog.tsx`](../src/components/shell/appDialog.tsx): `appConfirm`, `appAlert`, `appPrompt`, `appCopy`, com `<AppDialogHost />` montado uma vez; `globalConfirm` chama `appConfirm`). Nunca use `alert`, `confirm` ou `prompt` do navegador: no app para Windows eles viram a caixa cinza do sistema. A única exceção é sair da página com alterações não salvas (`beforeunload`), em que o navegador só aceita a janela dele.
- [`AccountMenu.tsx`](../src/components/shell/AccountMenu.tsx) é o menu ☰: Meu perfil, Armazenamento (Google Drive, exportar/importar/restaurar backup), Configurações ([`SettingsDialog.tsx`](../src/components/shell/SettingsDialog.tsx): seções numa lista lateral, ou numa grade no celular, com setas do teclado e a última aberta guardada em `aniq.settingsTab`: Aparência (o mesmo `AppearanceContent` do ícone de paleta), Avisos e sons, Acessibilidade com tamanho do texto em `src/lib/textSize.ts`, Ficha e, no app, Aplicativo, com o conteúdo de `DesktopSettingsBody`), Contas conectadas ([`ConnectedAccountsDialog.tsx`](../src/components/shell/ConnectedAccountsDialog.tsx): Discord e DRolling), Baixar para Windows e Sair. As notificações do sistema (`alertStore.ts`) só aparecem com a aba escondida.

### Painéis do combate do mestre

A tela do combate do mestre é feita de **painéis** com a mesma moldura ([`CombatPanel.jsx`](../src/components/combatSim/CombatPanel.jsx)): ícone, título, contagem, ações e, à direita, a **direção** (vertical ou horizontal; a Ordem do combate também tem "automático", que decide pela largura). O título recolhe o painel: sozinho na linha fica só a barra; ao lado de outros vira uma faixa de pé (`PanelRail`), que abre ao tocar. Recolhidos e direções ficam no layout (`collapsed`, `orient` em [`src/lib/combatLayout.js`](../src/lib/combatLayout.js)).

- **Rodada e turnos** (id `initiative`): quem começa e o teste de Iniciativa (`InitiativeBar`, com `bare`/`compact`), e depois o mesmo painel da rodada dos jogadores ([`RoundPanel.jsx`](../src/components/battle/RoundPanel.jsx)) com tudo, até os NPCs escondidos (marcados), Voltar/Pular/Avançar ao lado do turno atual e "Dar a vez" ao tocar em quem falta agir. Na horizontal é uma faixa na ordem da rodada; na vertical, os dois lados em listas.
- **Turno atual** (`turn`, [`TurnFocus.jsx`](../src/components/combatSim/TurnFocus.jsx)): quem está agindo em destaque, com Pular e Encerrar turno. Vez de um NPC: PV, PM, condições, Dano ou cura, o alvo (marcar ou sortear), o resultado da rolagem com "Aplicar em jogadores" e as ações em cards (`RollsTab grid`, rolagem em [`useNpcRolls.js`](../src/components/combatSim/npcDetail/useNpcRolls.js), a mesma da ficha do NPC), com "Sugerir ação". Vez de um jogador: PV, PM e PI, golpe/cura/condição para ele, os pedidos dele (que saem da lista geral enquanto o painel está na tela) e os adversários com Dano ou cura. Ninguém na vez: quem pode agir, para dar a vez com um toque. Começa escondido; aparece no modelo **Foco no turno**.
- **Tela dos jogadores** (`preview`): o que a mesa vê, montado por `battleSnapshot` no próprio aparelho (prévia antes de abrir, ao vivo depois): painel da rodada e os adversários com o estado de saúde (e PV, se liberados). Começa escondido; aparece no modelo "Mesa ao vivo".
- **Ficha do NPC** sem nada aberto mostra o que fazer, em vez de um espaço vazio.
- Painel sozinho numa linha ocupa a largura toda.
- **Cabe na janela** (`fit` em `ArrangeRows`, só fora do celular): a página não rola. O quadro vai do topo dele até o fim da tela; a linha do Turno atual (ou a última de painéis altos) fica com o que sobra, as outras linhas altas dividem o resto, as baixas ocupam o que precisam (até 40%), e cada painel rola por dentro. A altura arrastada no Organizar vira o tamanho preferido da linha, que encolhe se faltar espaço.
- Ao lado do botão do layout, um botão abre e fecha o Histórico na lateral.
- Com a mesa aberta, ao lado de "Na mesa" aparecem os rostos de quem está com o combate aberto agora (até 3 sobrepostos e um "+N"), com os nomes ao passar o mouse (`watchers` do GET do combate, só para o mestre).
- **Aparência do combate**: tocar no ícone ao lado do nome (ou a aba Aparência das Configurações do painel, `CombatLookBody`) abre [`CombatLookDialog.jsx`](../src/components/combatSim/CombatLookDialog.jsx) (`enc.look`): imagem de perfil (preset `avatar`) ou um dos ícones dos grupos, e um plano de fundo (preset `combatBg`, 1920 × 1080, até 320 KB). O fundo aparece dentro de cada bloco grande (`.combat-bg` em `styles/tailwind.css`: `background-attachment: fixed`, então cada bloco mostra o seu pedaço de uma imagem só), com a transparência seguindo "Cards sobre o fundo" (92%, 87% ou 80% da cor do cartão, para a imagem ficar discreta; os cartões de dentro também ficam translúcidos). Em "Vidro", os blocos usam uma cópia desfocada da imagem, feita uma vez num canvas (`useBlurred`; link de outro site sem CORS fica sem desfoque), com brilho na borda. No iPhone o fundo fixo pode rolar junto.
- **Modelos** ao passar o mouse no botão do layout (`LayoutMenu`, com o modelo em uso marcado; fora do Clássico, o botão ganha um ponto âmbar) e na barra flutuante do Organizar (`PRESETS`): Foco no turno, Clássico (o padrão), Mesa ao vivo e Foco na ficha. Trocam linhas, escondidos, larguras e direções; as alturas ficam.

O painel da rodada também está na tela dos jogadores, com a própria troca de direção (lembrada em `aniq.roundOrient`).

### Organizar o combate

**Lateral do combate** ([`CombatDock.jsx`](../src/components/combatSim/CombatDock.jsx)): à esquerda do quadro, uma fileira de abas de pé. A primeira, separada das outras por um traço, é Pedidos (`ActionInbox`): com o combate aberto para a mesa e algum pedido esperando, ela ganha um ponto âmbar que pulsa e a contagem. Depois vêm NPCs (adicionar à luta, clicando ou arrastando), Zonas (também com "Nova zona" embaixo e o nome já aberto para digitar; "Fora das zonas" mostra até 6 fichas e um "+N"), Jogadores (quem da mesa entra no encontro, `PartyPicker` de `order/AddParty.jsx`), Relógios (`ClocksBody`; como nas Anotações, "Novo relógio" embaixo cria um já aberto para nome e seções, com a prévia das fatias e um X que cancela (o novo some; um editado volta como estava). Dentro de cada relógio ficam os ícones ⚡, anotar no histórico e editar, e a alça à esquerda muda a ordem arrastando ou com ↑ ↓ (relógios novos ganham `id`); o botão ⚡ de cada relógio liga o avanço automático, `clock.auto` com `clockAuto` em `libs/combat.js`: pedidos de Objetivo para ele se resolvem sozinhos contra a dificuldade escolhida, pelas seções do Livro Básico p. 53, com a oportunidade do crítico avisada ao mestre; e/ou de 1 a 3 seções a cada nova rodada, com uma linha no histórico), Anotações (`NotesBody` de `GeneralNotesDialog.jsx`) e Histórico (`CombatLog` com `bare`). No pé da lateral ficam o "⋯" (por enquanto com Configurações do painel) e o "^", que recolhe os nomes das abas: só o ícone, com o nome ao passar o mouse ou na aba aberta (`aniq.combatDockCompact`). As **Configurações do painel** ([`CombatPanelSettings.jsx`](../src/components/combatSim/CombatPanelSettings.jsx)) abrem no meio da tela, com duas abas. **Extras**: a barra lateral fixa ou "Ao passar o mouse" (`dockMode`: só os ícones, e com o mouse em cima ela abre por cima do quadro mostrando os nomes, fechando ~0,35 s depois de sair, mas não enquanto o menu "⋯" estiver aberto; o painel aberto continua ao lado), o efeito de turno atual (`turnFx`: brilho, pulso, barra lateral, fundo tingido, só a borda ou nenhum; `TurnFx` em `battle/CardFx.jsx`) e "Mais de dois grupos" (Experimental, `moreGroups`): libera "Novo grupo" na janela de Grupos, até 6 (`enc.extraGroups` com ids `g3`…, `groupIds`/`MAX_GROUPS` em `libs/combat.js`); a alternância de turnos passa pelos grupos em ordem a partir de quem começa e pula quem não tem ninguém para agir. Na tela dos jogadores, os grupos extras aparecem do lado dos adversários, e a barra de superioridade só conta os dois primeiros. **Visibilidade**, separada em Topo da ordem do combate, Grupos, Cartões dos personagens e Barra do topo (`VIEW_GROUPS`), liga e desliga o que aparece (Pontos de Fabula e de Ultima, tempos, faltam agir, Tipos de ações, Iniciativa (tocar nela mostra a Iniciativa de cada NPC, da maior para a menor), dificuldade do encontro, botão da Tela da mesa, PI, apelido, etiqueta NPC/Jogador, nível, espécie) escolhe a barra de saúde (completa, reduzida com no máximo 10 rem por barra ou só números, no `MiniBar`), como aparecem as condições (ícone com nome, só o ícone ou nenhum, `CondTags.jsx`; "nenhum" também tira a Crise) e como o Companheiro do Andarilho aparece (junto, separado ou só o ícone). Fica neste aparelho, em `aniq.combatView` (`useCombatView` em [`src/lib/combatView.js`](../src/lib/combatView.js)). Só uma fica aberta: abrir outra fecha a anterior, e tocar de novo fecha (a aba aberta fica em `aniq.combatDock`). A lateral tem a altura do quadro. O botão "Adicionar da mesa" dos grupos (o cabeçalho da ordem não tem mais Anotações e Relógios: no lugar fica "Tipos de ações", [`ActionTypes.jsx`](../src/components/combatSim/ActionTypes.jsx), com duas abas, Ação e Ação menor (Livro Básico p. 66: pegar ou soltar um item, passar um item, mexer no ambiente), em resumos próprios), e o "ver no registro" das rolagens, abrem a aba certa. No celular as abas ficam deitadas no topo e o conteúdo abre embaixo. Seus NPCs, Zonas e Pedidos saíram das linhas do layout, e o painel Rodada e turnos deixou de existir: quem começa (e o teste de Iniciativa) fica numa faixa no topo da ordem do combate, e o cabeçalho da ordem mostra há quanto tempo a rodada e o combate começaram e quantos faltam agir (`RoundInfo`; sem mesa aberta, o tempo sai de `roundAt` e `fightAt` do encontro). **Grupos** ([`GroupsDialog.jsx`](../src/components/combatSim/GroupsDialog.jsx), regras em `groupOf`/`groupName` de `libs/combat.js`): a ordem do combate não separa por tipo, e sim pelos dois grupos que se alternam. Por padrão são Jogadores (os personagens) e Adversários (os NPCs); o botão Grupos (na barra do topo, ao lado de "Abrir para a mesa") abre a janela para escolher nome, cor e ícone de cada grupo (`enc.groupStyle`, opções em [`groupStyle.js`](../src/components/combatSim/groupStyle.js)) e tocar em alguém para trocar de grupo, com "Padrão: jogadores × adversários" para voltar. Tocar no nome do grupo, no topo dele, abre nome, cor e ícone desse grupo (`GroupLookEditor`), e o menu "…" de cada ficha tem "Mudar para <outro grupo>". `roundState` conta turnos e quem falta por grupo (`leftRefs`), e `nextChoices` dá quem pode ficar com a vez. A faixa de quem começa (e o teste de Iniciativa) só aparece na primeira rodada, ou enquanto ninguém escolheu. O topo de cada grupo mostra os Pontos de Fabula dos jogadores dele (lidos da ficha de cada um pela linha, `PartyRow`) e os Pontos de Ultima dos vilões (`combatStats.ultima`); tocar num deles mostra quanto cada um tem e um resumo de como funcionam e no que se usam, com as páginas do Livro Básico (`POINT_RULES` em `SelectedNpcs.jsx`). Tocar em "Turnos x/y" mostra quem está agindo, quem ainda pode agir, quem já agiu e quem caiu, com bolinhas dos turnos que cada um ainda tem (`TurnsChip`). Os dois grupos têm o ícone de adicionar da mesa (o nome aparece ao passar o mouse); ele abre a aba Jogadores já mirando aquele grupo, que tem a escolha "Entram em". Cada ficha tem a etiqueta "Jogador" ou "NPC" ao lado do nome. O painel de cada NPC tem, ao lado dos Aumentos, um dado livre ([`npcDetail/FreeDie.jsx`](../src/components/combatSim/npcDetail/FreeDie.jsx)): de 1 a 10 dados com as faces que quiser (d4 a d100 ou um número), com o resultado no histórico. Com o combate aberto para a mesa, revelar um NPC escondido pede confirmação (`toggleHidden`), com "Revelar" ou "Revelar e mostrar" (o terceiro botão de `appConfirm`, opção `alt`): o segundo também manda à mesa um cartão `kind: "reveal"` (`showToTable`; nome, apelido e retrato, que a API só aceita como https ou imagem em base64 de até 160 KB), e cada jogador recebe um aviso com "Ver", que abre o retrato no meio da tela; esconder não pergunta. Tocar no retrato de um cartão da ordem abre o mesmo cartão com a imagem do personagem (`showPortrait` e `PortraitHost` em [`table/PortraitCard.jsx`](../src/components/table/PortraitCard.jsx)); jogador sem imagem continua abrindo a ficha. O Companheiro Fiel do Andarilho, quando está na luta, aparece no cartão do dono com o retrato dele; tocar no nome abre a ficha do companheiro (`NpcSheet`) numa janela. **Segurar e arrastar um cartão** (segurar ~0,3 s; `useDraggable` nas linhas e um `DndContext` com `pointerWithin` em `SelectedNpcs`) mostra, no pé da tela, "Ver a ficha", "Tirar do combate" e, para NPCs com a mesa aberta, "Esconder/Mostrar aos jogadores"; soltar no outro grupo muda de time. Aumentos e diminuições de dado de um NPC (ex.: AST +1) aparecem junto das condições e na lista de efeitos da barra de baixo. Com a mesa aberta, os NPCs escondidos ficam no fim do grupo, depois de um traço "escondidos", com o cartão listrado e tracejado e um olho cortado no canto do retrato. No mouse, o arrasto começa ao mover 8 px com o botão apertado; no toque, segurando um instante. Dentro de cada grupo não há números: em cima quem está agindo, depois quem ainda não agiu, depois quem já agiu, e por último quem caiu (a ordem de entrada desempata), com um traço leve antes de quem já agiu. As abas NPCs e Jogadores da lateral funcionam igual: clicar põe na luta, e arrastar até um grupo da ordem põe nele (`NpcDrag`, com `useNpcDrag` e `usePcDrag`; o grupo sob o ponteiro fica tracejado). Na aba Jogadores ([`order/PartyPickList.jsx`](../src/components/combatSim/order/PartyPickList.jsx)), quem já está na luta tem um ✓ que tira ao clicar. **Barra de turnos** (`TurnDock` em `combatSimulator.jsx`): fixa embaixo, no meio, com o retrato e o nome de quem está na vez (tocar abre a ficha dele ao lado), o ✨ dos efeitos (tocar abre a janela com todos os efeitos, e o × de cada um tira o efeito, com confirmação: condições do jogador vão para a ficha dele, `statuses.<chave>`; as do NPC e os aumentos, para o encontro), quantos efeitos (condições) estão ativos nos personagens e NPCs de pé (as dos jogadores vêm da ficha, pela linha deles), quantos relógios estão em aberto (não completos) e quantas anotações existem (cada um só aparece se houver, mostra uma prévia ao passar o mouse ou focar, `Peek`, e abre a aba na lateral; os relógios também aparecem como fatias à esquerda da Rodada, no topo, com a mesma prévia, os completos por último com um visto, `clocksOf`; quando um relógio enche pelo avanço automático, sobe um aviso com "Ver" e a aba Relógios ganha um ping até ser aberta, `clockPing`), Voltar, Pular e Avançar (ou Nova rodada quando todos agiram); antes de escolher quem começa, fica apagada. Avançar calcula quem pode agir em seguida (`planNext`): com mais de um, abre uma lista com retratos para escolher (o primeiro é o próximo da lista); com um só, passa direto. O quadro deixa 64 px embaixo para ela (`bottomGap`). A ficha do NPC só ocupa lugar quando há um NPC ou jogador aberto, e dentro do bloco ela tem a largura toda. Com salvamento automático, o cabeçalho não mostra o botão Salvar.

Na tela de combate do mestre, o botão de layout (ao lado de "Abrir para a mesa") liga o modo **Organizar** ([`ArrangeRows.jsx`](../src/components/combatSim/ArrangeRows.jsx)). A tela é feita de linhas, e blocos na mesma linha ficam lado a lado (colunas). Cada bloco ganha uma alça pequena no meio da borda de cima (pontinhos, nome e o olho cortado para esconder), sem véu por cima do conteúdo. **O arrasto é ao vivo:** enquanto a alça é puxada, os outros blocos já abrem espaço (`moveBlock` monta uma prévia, e o layout de verdade só grava ao soltar; Esc cancela). A posição sai do bloco sob o ponteiro: na faixa de cima ou de baixo dele (até 70 px), o arrastado vira uma linha própria acima ou abaixo; na metade esquerda ou direita, entra ao lado (até 4 por linha; linha cheia manda para uma nova abaixo). Acima do primeiro bloco ou abaixo do último, vira a primeira ou a última linha. Para não tremer, uma mudança de destino espera 140 ms, e a última intenção é aplicada mesmo quando o ponteiro para. Quem acompanha o ponteiro é só uma pílula com o nome (`DragOverlay`); o bloco que está sendo movido fica meio apagado no lugar novo. Sem rolagem automática (`autoScroll={false}`). Pelo teclado, com foco na alça: ← → trocam de lugar na linha, ↑ ↓ levam para a linha vizinha, Shift + ↑ ↓ criam uma linha só para ele. Uma barra flutuante embaixo, no meio (`ArrangeBar`), tem Modelos, Escondidos (para mostrar de novo), Como era e Pronto. Blocos sem nada para mostrar (pedidos sem mesa aberta, superioridade desligada) aparecem como uma faixa baixa tracejada só no Organizar, para ter lugar. As bordas entre blocos da mesma linha arrastam para mudar a largura dos dois, e a borda de baixo de cada linha muda a altura dela (também pelas setas do teclado), gravadas em `sizes` e `heights`. A ordem do combate não pode ser escondida. O layout fica em [`src/lib/combatLayout.js`](../src/lib/combatLayout.js) (`aniq.combatLayout`, `{ v: 2, rows, hidden }`, vai para a conta; o formato antigo `{ top, main }` vira linhas na leitura). O mestre toca em qualquer parte do cartão de um jogador na ordem do combate (como nos NPCs) para ver a ficha dele no lugar da ficha do NPC, no mesmo formato (retrato, quadro de atributos, PV, PM, PI, INIC, DEF, DEF M, condições, afinidades, ataques equipados, feitiços, habilidades e equipamento) ([`PcDetail.jsx`](../src/components/combatSim/PcDetail.jsx)): abre só para ler; com "Editar", tocar em PV, PM ou PI muda o valor e as condições ligam e desligam, gravando na ficha do jogador. O resto fica na ficha completa. Os NPCs também têm a mãozinha "É a vez deste" ao lado dos turnos. Linhas com seus NPCs, ordem ou ficha do NPC ocupam a altura da tela; a ficha do NPC tem largura ajustável só quando divide a linha com a ordem.

### Organizar a ficha

O botão **Organizar** (abaixo da troca Combate/Informações) muda a ordem e esconde cards da aba Ficha, em cada modo ([`src/lib/sheetLayout.js`](../src/lib/sheetLayout.js), `SHEET_CARDS`). Vale para todas as fichas e vai para a conta (`aniq.sheetLayout`). Card novo na ficha: acrescente em `SHEET_CARDS` e no `arrange(...)` de `player-edit.jsx`.

### Pontos especiais de classe

Cada contador de [`classResources.js`](../src/libs/classResources.js) tem cor e ícone próprios em [`counterLooks.js`](../src/libs/counterLooks.js) (contador novo: acrescente lá). A pessoa ainda pode trocar o ícone (`counterIcons` da ficha; "O da classe" volta ao padrão). Na ficha, a barra usa a cor do contador, tem − e + no modo de edição, e `AnimatedStatBar` com `particle` faz os ícones caírem da barra quando os pontos são gastos (e subirem quando ganhos).

### Estilo do site

As cores de PV, PM e PI também são escolhidas ali (`--aq-hp`, `--aq-mp`, `--aq-ip`; as telas usam `var(--aq-hp, #e11d48)` etc.). Toda barra de PV, PM ou PI usa essas variáveis, NPCs e combate inclusive; a crise aparece pelo aviso e pela borda, não por outra cor da barra. Elas, a cor da moldura e a dos dados usam `shell/ColorPopover.tsx`: um botão de cor que abre o seletor (`ColorPicker.tsx`, quadro e matiz), com hex, conta-gotas onde o navegador tem, amostras, as últimas cores (`aniq.recentColors`) e, com `against`, o contraste com o fundo do card (abaixo de 3:1 avisa). Há atalhos "Daltonismo" (Okabe-Ito) e "Alto contraste" para as três barras.


Em Aparência > **Estilo do site** ([`ThemePanel.tsx`](../src/components/shell/ThemePanel.tsx), `SiteStyle`): temas prontos (`PRESETS`: paleta + fundo + fontes + cantos + espaçamento + cards), fonte dos títulos e do texto, cantos, espaçamento, cards opacos/translúcidos/vidro e um código `AQT1.` para compartilhar o visual. As escolhas ficam em [`src/lib/layoutPrefs.ts`](../src/lib/layoutPrefs.ts) e viram `--aq-font-title`/`--aq-font-body`, `data-radius`, `data-density` (muda o `--spacing` do Tailwind) e `data-cards` (mistura o `--card-solid` do tema com transparência) no `<html>`; as regras ficam no fim de `tailwind.css`. Fontes novas vêm do Google Fonts sob demanda. O MUI usa as mesmas fontes por variável (`build.ts`).

### Preferências na conta

No modo nuvem, [`src/local-db/prefsSync.js`](../src/local-db/prefsSync.js) copia para a conta (`/api/prefs`) as preferências que vivem no `localStorage`: tema, paleta, cor e fundo próprios, animações, sons, tamanho do texto, acessibilidade (`aniq:a11y:*`), avisos, ficha compacta, guia de criação e jeitos de ver listas. A lista fica em `EXACT`/`PREFIXES` lá: **preferência nova que deve valer em todo aparelho entra nessa lista**. Ao abrir logado, se a conta tem versão mais nova, aplica e recarrega uma vez; com o site aberto, um aviso oferece aplicar. O que é do aparelho (permissão de notificação, sessão, fila de gravações, abas abertas) fica fora.

### Acessibilidade

Opções em Configurações > Idioma e acessibilidade, guardadas por aparelho em [`src/lib/a11y.ts`](../src/lib/a11y.ts) (`aniq:a11y:<nome>`):

- **Parar efeitos que se mexem** (`data-still` no `<html>`): nenhuma animação CSS roda em laço; também tira a abertura do `index.html`. Animações de uma vez só continuam.
- **Sem flashes** (`data-noflash`): esconde os clarões (`.aq-cast`, estilhaços, borda do turno) e para tremidas, piscadas da crise e o brilho do crítico, que fica parado. Classes novas que piscam ou tremem entram nas listas do fim de `styles/tailwind.css`.
- **Contorno de foco forte** (`data-focus-ring`).
- **Avisos ficam na tela** (`stickyAlerts`): `toast.tsx` e `alertStore.ts` não contam o tempo.
- **Confirmar antes de ações importantes** (`confirm`): `confirmAction`, `guard` e `askFabula` de [`ConfirmHost.tsx`](../src/components/shell/ConfirmHost.tsx). Hoje perguntam: lançar feitiço que gasta PM ou PI (`CastPanel`), todo gasto de Ponto de Fabula, encerrar ou pular o turno (`MyActions`) e o mestre avançar ou pular (`combatSimulator`). Gasto novo de Fabula deve passar por `askFabula`.
- **Atalhos de teclado** (`shortcuts`, ligado por padrão): [`Shortcuts.tsx`](../src/components/shell/Shortcuts.tsx) clica no primeiro botão visível com `data-shortcut="tecla"` (com uma janela aberta, só dentro dela) e `?` abre a lista `SHORTCUTS`. Para um atalho novo, ponha `data-shortcut` e `aria-keyshortcuts` no botão e acrescente a linha na lista.
- [`CommandPalette.tsx`](../src/components/shell/CommandPalette.tsx): busca rápida (`Ctrl+K`) por páginas, fichas e NPCs.
- [`Folders.jsx`](../src/components/shell/Folders.jsx): pastas das galerias de personagens e de NPCs (coleção `pc-folders`, campo `kind`).
- [`lib/undoRemove.js`](../src/lib/undoRemove.js): excluir com "Desfazer" por alguns segundos.
- [`lib/motionPref.ts`](../src/lib/motionPref.ts): preferência de movimento reduzido; o `MotionConfig` da raiz respeita.
- [`toast.tsx`](../src/components/shell/toast.tsx) mostra avisos curtos (até 3 por vez): o tempo cresce com o texto, a contagem para com o ponteiro, o foco ou a aba escondida, o mesmo aviso repetido vira um contador, e dá para fechar no X ou arrastando para o lado. Use ele para avisos, não o `Snackbar` do MUI. `globalConfirm` ([`utility/globalConfirm.js`](../src/utility/globalConfirm.js)) pede confirmação.

### Abas abertas

[`libs/charTabs.js`](../src/libs/charTabs.js) guarda, como abas de navegador, até 12 personagens, NPCs, combates e grupos abertos (`localStorage` `aniq.charTabs`), com a seção em que cada ficha (ou a aba em que cada grupo) estava. Com abas abertas, a barra mostra só o emblema e o menu principal vai para o botão Menu. [`CharacterTabs.jsx`](../src/components/shell/CharacterTabs.jsx) desenha a barra, com arrastar para reordenar e a lista "+N" para as abas que não cabem. A faixa é um `nav` de links (a aba aberta leva `aria-current="page"`), não um `tablist`. No celular as abas têm 52 px e só a aberta mostra o "×" (24 px, com 8 px a mais de largura); as outras ficam inteiras para o toque, e fecham pela própria aba aberta ou pelo menu de toque longo. Em telas de toque, todo rótulo com caixa de marcar dentro tem pelo menos 44 px de altura (`tailwind.css`).

## Animações

A abertura (o cristal do logo se formando) fica num script dentro de [`index.html`](../index.html), para começar antes do site baixar. Ao recarregar a página (F5), aparece sempre, em qualquer tela, no navegador e no app. Fora isso, no navegador, aparece só no Início e uma vez por dia (`/?intro=1` mostra de novo); no app do Windows, sempre que o app abre. A intensidade "nenhuma" ou "reduzir movimento" do sistema a desliga.

O ritmo é 30% mais curto que o padrão do Animate UI: `AnimateUIProvider tempo={0.7}` em `src/index.jsx` cuida das abas, menus, popovers e afins. As transições próprias (`motion`) já são escritas curtas: entradas de 0,14 a 0,21 s e molas rígidas. A intensidade escolhida pela pessoa (completa, suave ou nenhuma) fica em [`lib/motionPref.ts`](../src/lib/motionPref.ts).

**Movimento e toque** (ideias da skill apple-design, das palestras de design da Apple):
- Janela por cima de janela: [`lib/dialogStack.ts`](../src/lib/dialogStack.ts) marca com `data-behind` as abertas que ficaram atrás da mais nova; o CSS recua (95%) e escurece. Com animações suaves ou desligadas, só escurece.
- Bordas que somem: `.aq-scroll-fade` no elemento que rola esfuma o conteúdo só na borda onde ainda há o que rolar (animação por rolagem com `@property`); usado nas Configurações e na janela da Mesa, no lugar da linha fixa embaixo do cabeçalho.
- Menus, balões, listas de escolha e o menu do botão direito são vidro leve e chegam com desfoque, tamanho e opacidade juntos (`aq-materialize`), crescendo a partir do botão que os abriu; sólidos com reduzir transparência ou mais contraste.
- Listas que se arrastam (abas de personagens, NPCs do combate) resistem como elástico ao passar das pontas (`rubberbandInside` e `rubberbandListY` em [`lib/motion.ts`](../src/lib/motion.ts)).
- Textos pequenos das telas novas em `rem` (nada de `px`), para acompanhar o Tamanho do texto.
- Barras de PV, PM, PI e progresso andam com mola ([`shell/SpringFill.jsx`](../src/components/shell/SpringFill.jsx), também dentro do `TrailFill`): golpes seguidos mudam o rumo da barra de onde ela está, sem recomeçar.
- Painéis laterais (`sheet-content` à esquerda ou direita) seguem o dedo ao arrastar para a borda e fecham pelo impulso (`useSideSheet` em `ui/sheet-drag.ts`); só com toque ou caneta, e só depois de ~10 px na horizontal.
- `.aq-hit` aumenta a área de toque de botões pequenos (turnos, mãozinha, ícones de status) sem mudar o visual.
- Layout segundo as diretrizes da Apple:
  - A barra do topo não tem faixa nem linha. Quando a página rola, um `::before` esfuma o conteúdo que passa por baixo dela. Com "menos transparência" ou "mais contraste" no sistema, a barra fica sólida.
  - Rodapés fixos de modais usam `.aq-edge-up`: fundo sólido, com o conteúdo esfumando logo acima.
  - Grades de cards (Mesas, personagens da mesa, painel do mestre, tela de combate dos jogadores) usam `.aq-cards`. É uma grade `auto-fill` com largura mínima em rem (`--aq-card-min`), então perde colunas sozinha quando o texto aumenta. Os `sm:`/`lg:` do Tailwind medem a janela e não acompanham o tamanho do texto.
  - Com texto "Maior" ou "Bem maior", `lib/textSize.ts` põe `data-text-big` no `<html>`. Aí `.aq-unclip` faz nomes quebrarem em até duas linhas, e `.aq-wrap` deixa linhas que não quebravam passarem a quebrar.
  - Em telas sem mouse, botões que só apareciam com o mouse por cima (`opacity-0` + `group-hover:opacity-100`) ficam sempre visíveis.
  - No app para Windows (`data-desktop` no `<html>`, posto por `lib/desktop.ts`), avisos curtos e o aviso de atualização aparecem abaixo da barra do topo, não no rodapé da janela.

- **Resposta no toque:** todo botão, aba e `[role=button]` afunda 3% (`scale: 0.97`) no instante em que é apertado, pela camada base do [`tailwind.css`](../src/styles/tailwind.css). Usa a propriedade `scale`, separada de `transform`, então não briga com posições. `data-no-press` desliga num elemento; a intensidade "nenhuma" desliga em todos.
- **Mola sem quique como padrão:** `--aq-spring` (CSS, desenhada com `linear()`) nas entradas de diálogos, gavetas e painéis, e [`lib/motion.ts`](../src/lib/motion.ts) com `SPRING` (motion), `SPRING_FLICK` (um pouco de quique, só depois de um gesto com impulso) e `SORT_TRANSITION`/`DROP_ANIMATION` para as listas do dnd-kit (abas de fichas, Organizar o combate, ordem do combate, soltar NPC). As animações do Motion usam esses tokens (`{ ...SPRING }`, com `delay` quando precisa), sem molas escritas à mão; só o dado que cai e o número do novo nível usam `SPRING_FLICK` (quique leve), por virem de um lançamento. As exceções com `stiffness`/`damping` próprios são as barras (`AnimatedStatBar`, `SpringFill`, `HitFx`) e a inclinação do card da mesa, que segue o ponteiro (`useSpring`). Saídas em CSS (gavetas, janelas, menus) usam `--aq-ease-out` (`cubic-bezier(0.23, 1, 0.32, 1)`), nunca `ease-in`. O voo das barras anima só `transform` e `opacity`. Animações em laço lento (perto de um ciclo a cada 5 s) ficam fora do que não é tema escolhido: o balão da emoção flutua uma vez ao aparecer e para.
- **Impulso:** `project(velocidade)` calcula onde um gesto solto pararia. Dispensar aviso e toast e fechar a janela no celular ([`ui/sheet-drag.ts`](../src/components/ui/sheet-drag.ts)) decidem por ele, não só pela distância. A janela no celular resiste ao ser puxada para cima (`rubberband`), volta com a mola continuando de onde está, e o toast sai para o lado em que foi jogado.
- **Material:** a barra do topo é vidro (desfoque e saturação) com uma borda clara em cima; a linha e a sombra de baixo só aparecem com a página rolada (`data-scrolled`). Com "reduzir transparência" ou "mais contraste" do sistema, fica sólida.
- **Tipografia:** na camada base do `tailwind.css`, `h1`, `h2` e `h3` dentro de `.tw` ganham espaçamento entre letras negativo e entrelinha curta, textos `text-2xl` ou maiores juntam −0,02em e textos de 12 px ou menos abrem 0,01em. Qualquer classe `tracking-*`/`leading-*` do componente vence. Tamanhos de fonte são sempre em rem (nada de `text-[11px]`): assim a opção "Tamanho do texto" e a fonte do navegador alcançam todos os rótulos. Fileiras com botões (contadores, Fabula, zênites, rituais, Arcanos) usam `flex-wrap` com as ações em `ml-auto`, para descerem de linha em 320 px em vez de sair do card; as Condições usam colunas pela largura (`auto-fit`, mínimo 8 rem). No combate do mestre, abaixo de 768 px os blocos da mesma linha ficam um embaixo do outro, sem as larguras salvas do PC (`ArrangeRows`).
- **Som, vibração e imagem juntos:** a vibração do resultado só acontece em crítico ou falha crítica, no mesmo instante do som; "sua vez" toca o aviso junto com a vibração.
- Os efeitos em laço já respeitam "Animações suaves" e "reduzir movimento". No CSS global de "reduzir movimento", `animation-iteration-count: 1` evita que um laço de 0,01 ms pisque sem parar.

Para as animações não se sobreporem:

- Um card reposiciona com **um só** `layout`: o do `motion.div` da lista. `CharacterCard` e `NpcCard` não têm o seu.
- Conteúdo de aba que o Animate UI já anima não repete a entrada dos cards: use `<AnimatePresence initial={false}>` (como na aba Personagens do grupo).

Para nada "quicar" quando outra parte da página muda de altura (faixa do modo simulação, barra de status, aviso novo):

- Todo `layout` e `layoutId` leva `layoutDependency`. Sem ele, o motion anima o elemento sempre que a posição dele muda na tela, mesmo que só tenha sido empurrado. Pílulas de seleção usam o valor selecionado (`layoutDependency={value}`), e cards de lista usam o índice (`layoutDependency={i}`).
- Elementos que mudam de tamanho sozinhos (toasts com contador, cards do combate da mesa) usam `layout="position"`. O `layout` puro anima o tamanho com `scale` e deforma o conteúdo.

## Tema

| Arquivo | Papel |
|---|---|
| [`theme/palettes.ts`](../src/theme/palettes.ts) | 8 paletas, cada uma a partir de uma cor-base com contraste ≥ 5,5:1 com texto branco. Mais a paleta `custom` (cor escolhida pela pessoa) |
| [`theme/build.ts`](../src/theme/build.ts) | A partir da cor-base, calcula os tons, o modo escuro e o modo "preto". Gera `cssVars()` (variáveis CSS do Tailwind, como `--primary`) e `muiTheme()`. As misturas (`mix`) são em OKLab, para os tons não acinzentarem; `mixRgb` existe só para conferir o que um `linear-gradient` comum desenha (`safeBackground.ts`). No fim, `settle()` garante 4,5:1 para a cor principal sobre o fundo (ajustando só a claridade: uma cor personalizada bem clara vira uma versão mais escura dela no modo claro), para o texto do destaque e para o texto apagado (este também sobre a faixa tingida dos cabeçalhos de card, ~20% da cor principal); texto pequeno colorido usa o tom 700 no modo claro (ex.: `text-rose-700 dark:text-rose-400`) e selos com texto branco usam 600/700, nunca 500; `--brand` fica com pelo menos 3:1 sobre o card. `readableOn` escolhe branco ou quase preto pelo maior contraste |
| [`theme/safeBackground.ts`](../src/theme/safeBackground.ts) | Limita o fundo personalizado para manter o contraste |
| [`ThemeContext.tsx`](../src/ThemeContext.tsx) | Estado do tema (paleta, escuro, preto, cor e fundo personalizados, tema visual) salvo no aparelho |

- **Tema visual** (lista em [`theme/styles.ts`](../src/theme/styles.ts)) só acrescenta detalhes. As cores não mudam. São dois tipos:
  - **estáticos** (`arcano`, `masmorra`, `celeste`…): texturas em `tailwind.css`, por `html[data-style]`;
  - **animados** (`aurora`, `abissal`, `dragao`…): cenas em canvas 2D em [`theme/scenes.ts`](../src/theme/scenes.ts), desenhadas atrás da página por [`ThemeScene.tsx`](../src/components/shell/ThemeScene.tsx). Cada cena é função só do tempo e do tamanho, sem estado entre quadros (o que a pessoa faz chega pronto em `Play`). Rodam a até 30 quadros por segundo, param com a aba oculta, baixam a qualidade em aparelho lento e ficam paradas com as animações suaves ou desligadas. Todas reagem ao ponteiro, ao clique ou à rolagem (`Play`), só no fundo da página e nunca em cliques de botões, campos e janelas. Cena nova: entrada em `STYLES` e em `SCENES`, com opacidade baixa (o texto fica por cima) e sem piscar. As prévias da lista só rodam quando estão à vista, e a lista rola por dentro do menu.
- **Arrastar uma cor** ([`useLiveColor.ts`](../src/components/shell/useLiveColor.ts)): durante o arrasto só as variáveis CSS mudam (`previewColor`). Gravar e refazer o tema do MUI espera a pessoa soltar.
- **Cores por contexto:** `useCharacterTheme(ficha)` aplica o tema (`themeStyle`) e a paleta da ficha (`palette`) enquanto ela está aberta, ou a de crise (`crisisPalette`) com os PV na metade ou menos, com troca gradual ([`fadeTheme.ts`](../src/lib/fadeTheme.ts)), e `useGroupTheme(grupo.theme)` faz o mesmo com a do grupo. Cada uma pode ser desligada em Aparência (`followCharThemes`, `followGroupThemes`), e escolher uma cor no painel desliga a que estiver por cima, para a escolha aparecer na tela. As paletas dos grupos são as mesmas de `PALETTES` em `server/src/groups.js`.
- **Música do personagem:** `spotify: { type, id }` na ficha, ligado em Informações ([`EditPlayerMusic.jsx`](../src/components/player/informations/EditPlayerMusic.jsx)). Quem abre a ficha ganha o botão **Música**, que usa o mesmo player do grupo ([`SpotifyPlayer.tsx`](../src/components/shell/SpotifyPlayer.tsx)): só um toca por vez.
- A escolha de tema fica em [`ThemePanel.tsx`](../src/components/shell/ThemePanel.tsx).

## Ficha do personagem

Com um Arcano fundido, todos os cards da ficha ganham uma borda na cor do Arcano que acende e apaga devagar, com um halo (no estilo do Neon Gradient Card e do Pulsating Button do Magic UI): `player-edit.jsx` põe `data-arcanum-shine` e `--arcanum-shine` no `<html>`, e a regra fica em `tailwind.css`. O Arcano também aparece como status (`arcanumStatusItem`). Os ícones dos status (crise, condições, aumentos, efeitos recebidos e aplicados em si, Arcano sem ícone próprio) são do game-icons.net, pelo `react-icons/gi`, e ficam em [`statusIcons.js`](../src/libs/statusIcons.js). A cor vem de `activeArcanum` em [`arcanaLook.js`](../src/libs/arcanaLook.js).

[`player-edit.jsx`](../src/routes/player-edit/player-edit.jsx) é a tela mais complexa do app:

- Lê a ficha com `useDocumentData`, edita uma cópia (`playerTemp`) e grava com `useAutoSave`. Grava o dono ou o mestre de um grupo da ficha. O mestre abre em leitura e liga a edição na faixa do topo (`MasterMode.jsx`).
- **Seções** ([`SheetTabs.jsx`](../src/components/player/playerSheet/SheetTabs.jsx)): ficha, informações, atributos/estatísticas, classes, feitiços, equipamento e anotações. A seção atual fica guardada por aba.
- **Ficha completa ou compacta** ([`playerSheet/compact/`](../src/components/player/playerSheet/compact)), lembrada no aparelho (`aniq.compactSheet`). Os **Laços** (`InfoBondsCard`) abrem a mesma janela, com imagem, sentimentos, força e uma descrição rápida. Quem edita a ficha troca a imagem (`ImagePicker`, preset `bond`, 320×320) e escreve a descrição (até 400 letras) ali mesmo. Na ficha completa, a aba Ficha tem dois modos, Personagem e Combate (veja abaixo).
- **Hooks de grupo ligados à ficha:**
  - `useGroupMoments`: pergunta e aplica os momentos marcados pelo mestre;
  - `useAutoOffers`: aceita zênites recebidos e recupera itens recusados;
  - `useSheetViewers`: mostra quem mais está com a ficha aberta;
  - `effectsOn`: lista os efeitos recebidos no grupo.
- **Modo simulação:** botão na barra de momentos. `useAutoSave(…, paused)` solta a tela do banco e, ao sair, descarta o rascunho e volta ao que está salvo. [`local-db/simulation.js`](../src/local-db/simulation.js) barra o que iria da ficha para a mesa (efeitos, ofertas, ações do combate, rolagens no Discord). Vive só na memória: recarregar ou sair da ficha desliga. Função nova que mande algo da ficha para a mesa precisa chamar `blockInSimulation`.
- **Avisos ao sair:** `beforeunload` e `usePrompt` avisam se há alterações ainda não gravadas.
- **Exportar imagem:** `html2canvas-pro`, com a correção de texto vertical de [`utility/screenshotFix.js`](../src/utility/screenshotFix.js).

Componentes em [`components/player/`](../src/components/player) (cerca de 200 arquivos):

| Pasta | Conteúdo |
|---|---|
| `informations/` | Básico, aparência, traços, laços, peculiaridade, anotações |
| `stats/` | Atributos, PV/PM/PI, condições, afinidades, imunidades, ajustes manuais |
| `classes/` | Escolha de classe, habilidades, poderes heroicos, benefícios, classes de feitiço, companheiro |
| `spells/` | Um componente e um modal por tipo de magia de classe: arcanista, cantor, dançarino, baralho, entropista, floralista, gourmet, invocador, mutante, piloto, simbolista, alquimia/infusão/magitec do Inventor, presentes, sementes. Desenhos animados: `AlchemyFlask`, `GardenPlant` e `FormScene` (terioforma ativa) |
| `equipment/` | Inventário, armas (normais e personalizadas), armaduras, escudos, acessórios, itens raros, projetos, tecnosferas, transferências entre personagens. Os espaços (mãos, armadura, acessório) e os zênites do topo do inventário abrem uma escolha rápida. Projetos e a marcação de material só aparecem para classes que trabalham com eles (`PROJECT_CLASSES` em `EquipmentInventory.jsx`: Inventor e Gourmet), ou quando a ficha já tem projetos ou materiais |
| `playerSheet/` | Partes da ficha em modo de leitura e jogo: cartão do personagem, barras animadas de PV/PM/PI, rolagens de atributo, momentos, oportunidades, acampamento, poder zero, formas mágicas, constelações, efeitos recebidos, sobreposição de crise |

### Companheiro Fiel

O Andarilho escolhe ou cria o companheiro em Classes ([`SelectCompanionModal.jsx`](../src/components/player/classes/SelectCompanionModal.jsx)). A cópia do NPC fica em `classes[].companion`, e qualquer NPC da pessoa serve: `companionOf` ([`libs/companion.js`](../src/libs/companion.js)) aplica a patente, o NH e o nível do dono. A habilidade é reconhecida por `isCompanionSkill`, também pelo nome. Na ficha, ele aparece com o `NpcSheet`.

### Ordem dos feitiços

Em Feitiços, **Organizar** ([`OrganizeSpells.jsx`](../src/components/player/spells/OrganizeSpells.jsx)) muda a ordem dos feitiços de um mesmo tipo, das partes deles (`SPELL_PARTS`: símbolos, danças, dons…) e dos cartões de cada classe. A ordem é a da própria lista. `spellsOrdered` na classe (ou categoria) diz que a pessoa escolheu, e aí a ficha deixa de usar A–Z. `spellOrder` guarda a ordem dos cartões, sem mexer na ordem das classes.

## NPCs

- O editor ([`npc-edit.jsx`](../src/routes/npc-edit/npc-edit.jsx)) usa `useAutoSave` e atalhos para cada seção. A barra do topo mostra o contador de pontos de habilidade ([`NpcBarExtras.jsx`](../src/components/shell/NpcBarExtras.jsx)).
- [`components/npc/`](../src/components/npc) tem os formulários (básico, afinidades, ataques, feitiços, extras), as visualizações (`Pretty`, `Ugly`, `NpcCard`), o estudo do NPC e a publicação no compêndio ([`EditPublish.jsx`](../src/components/npc/EditPublish.jsx)).
- Contas de PV, PM, Defesa e precisão estão em [`libs/npcs.js`](../src/libs/npcs.js).

- **Efeitos aplicados:** abaixo da ficha, no editor, ficam os efeitos de grupo sobre este NPC nas mesas em que o mestre o pôs ([`NpcGroupEffects.jsx`](../src/components/npc/NpcGroupEffects.jsx)), com Remover.
- **Cards da ficha:** Zênites, Nível/EXP e DEF/DEF M. abrem um card ao clicar ([`ResourceInfo.jsx`](../src/components/player/playerSheet/ResourceInfo.jsx)), como os Pontos de Fabula: como ganhar e gastar, correção do valor e transferência de zênites.
- **Condições na ficha:** a página e a galeria usam [`NpcInPlay.jsx`](../src/components/npc/NpcInPlay.jsx), que procura o NPC nos combates da pessoa (`selectedNPCs[].combatStats`) e mostra a ficha com as condições e os dados já reduzidos. Nada é gravado no NPC: quem põe e tira é o combate.
- **Teste de atributo:** tocar nos dados da ficha (`NpcSheet`) monta um teste com modificador, na galeria, no editor e no compêndio ([`useNpcTest.jsx`](../src/components/npc/useNpcTest.jsx)). Não vai para o Discord. Os **Aumentos** ([`DieBoosts.jsx`](../src/components/npc/DieBoosts.jsx)) sobem e descem cada dado em passos: na ficha, só para os testes dela; no combate, ficam em `combatStats.dice` e mudam também as defesas. No combate, o toque alimenta a barra de atributos do painel, que usa os dados com as condições e escreve no registro.

### Fases do vilão

[`libs/npcPhases.js`](../src/libs/npcPhases.js): a fase 1 é o próprio NPC e as outras ficam em `npc.forms`, cada uma com a ficha inteira (até 5 no total). `phaseNpc(npc, i)` devolve o NPC como ele é na fase, no formato de sempre, e `writePhase` grava de volta. Por isso os formulários, a ficha e as contas não sabem que fases existem: no editor, [`PhaseBar.jsx`](../src/components/npc/PhaseBar.jsx) troca o NPC que eles recebem. `npc.phases` acompanha o total; sem `forms`, é só uma etiqueta.

**Outro nível:** [`LevelDialog.jsx`](../src/components/npc/LevelDialog.jsx) cria uma cópia do NPC em outro nível (`levelNpc` em [`libs/npcLevel.js`](../src/libs/npcLevel.js)). Os números saem das contas de sempre; só os atributos mudam, um dado a cada 20 níveis. As outras fases andam a mesma diferença.

No combate, a fase fica em `combatStats.phase`. `phaseStats` dá PV e PM cheios, tira as condições e zera o Estudo; turnos já feitos e Pontos Ultima continuam. Aos jogadores vai só `form`, a ficha em uso, nunca quantas fases há.

## Compêndio

`/npc-compedium` ([`routes/npc-compedium/`](../src/routes/npc-compedium)) tem duas abas:

- **Biblioteca** (`Library.jsx`): busca em classes, poderes, feitiços, itens raros, Arcanos, peculiaridades, condições e oportunidades. O índice é montado por [`libs/library.js`](../src/libs/library.js) a partir dos catálogos; um catálogo novo entra em `buildLibrary`. Filtros (`q`, `tipo`, `livro`) e a entrada aberta (`ver`) ficam no endereço.
- **NPCs da comunidade** (`PublishedNpcs.jsx`, `?aba=npcs`): NPCs com `published: true`, com filtros em memória e cópia para os próprios NPCs.

## Guia de criação e Pontos de Fabula

- **Guia de criação** ([`CreationGuide.jsx`](../src/components/player/CreationGuide.jsx)): opcional, fica em `player.guide` e descobre o que já está pronto olhando a ficha ([`libs/creationGuide.js`](../src/libs/creationGuide.js)). A preferência para fichas novas fica no aparelho (`aniq.creationGuide`).
- **Pontos de Fabula** ([`FabulaCard.jsx`](../src/components/player/playerSheet/FabulaCard.jsx)): use `spendFabula` para gastar. Ela registra a hora em `fabulaLog`, que vira EXP no fim da sessão. Corrigir o número à mão não conta como gasto.

- **PV, PM e PI** ([`ResourceCard.jsx`](../src/components/player/playerSheet/ResourceCard.jsx)): a barra ou o rótulo vira um botão que explica o recurso e permite recuperá-lo (poções, descanso, barraca, PI por zênites).

## Simulador de combate

A ajuda do turno dos inimigos ([`EnemyTurn.jsx`](../src/components/combatSim/npcDetail/EnemyTurn.jsx), [`libs/enemyTurn.js`](../src/libs/enemyTurn.js)) é opcional e começa desligada: sorteia alvos e sugere a ação pelos pesos em `combatStats.routine`.

[`combatSimulator.jsx`](../src/routes/combat/combatSimulator.jsx) controla um encontro: NPCs (até 30), rodada, turnos de cada NPC, PV/PM, condições, relógios, registro (até 50 entradas) e anotações.

- Auto-save próprio (pode ser desligado nas configurações, `autosaveEnabled`) e **desfazer** com até 30 passos (`Ctrl+Z`).
- Junta cada NPC da galeria com o estado dele no encontro (`combatStats`). Quem abre o encontro de outra pessoa busca os NPCs do dono.
- Danos e curas usam [`libs/combat.js`](../src/libs/combat.js) e [`DamageHealDialog.jsx`](../src/components/combatSim/DamageHealDialog.jsx). As regras de cálculo estão anotadas em [`DamageCalculation.md`](../src/components/combatSim/DamageCalculation.md).
- Arrastar um NPC da lista para a luta: [`NpcDrag.jsx`](../src/components/combatSim/NpcDrag.jsx) calcula a posição pelo ponteiro, dentro de `data-npc-drop`. Clicar continua pondo no fim. No celular a lista é uma gaveta, então só há o clique.
- As preferências do simulador ficam num store Zustand ([`stores/combatSimSettingsStore.js`](../src/stores/combatSimSettingsStore.js)).
- Medidor de dificuldade ([`DifficultyMeter.jsx`](../src/components/combatSim/DifficultyMeter.jsx), `encounterDifficulty` em `libs/combat.js`): compara os soldados equivalentes dos adversários (NPCs fora dos grupos que têm jogadores) com os PJs mais o que valem os NPCs aliados; empate é Normal e cada soldado muda um passo. O nível pesa numa estimativa própria (abaixo do grupo ×0,5 ou ×0,25, 6 a 10 acima ×1,5, mais ×2). A Iniciativa do topo também olha só os adversários. dano em vários NPCs de uma vez, resumo do fim do combate com recompensas ([`BattleSummaryDialog.jsx`](../src/components/combatSim/BattleSummaryDialog.jsx)) e botão de ajuda ([`CombatHelp.jsx`](../src/components/combatSim/CombatHelp.jsx)).
- Pode ser aberto para a mesa (veja [Grupos](grupos.md#combate-da-mesa)).

## Roteiro da sessão

[`SessionPlan.jsx`](../src/components/gm/SessionPlan.jsx), na página Preparação e no Painel do grupo. Cada roteiro é um documento `gm-tools` com `kind: "session"` ([`libs/sessionPlan.js`](../src/libs/sessionPlan.js)), que só o dono lê. As cenas guardam **ligações** para NPCs, combate e itens da mesa, não cópias. Um relógio da cena posto na mesa passa a ser o relógio do grupo de mesmo nome e tamanho.

## Tradução

[`translation/translate.jsx`](../src/translation/translate.jsx):

- `data.json` é uma lista de ~2.600 entradas `{ key, en, it, es, de, pl, fr, "pt-BR", zh }`. A chave costuma ser o texto em inglês ou um identificador como `ArcaneCircle_desc`.
- `t(key, params)` e o hook `useTranslate()` procuram a chave e devolvem o texto em `APP_LANGUAGE`, **fixo em `pt-BR`**. Sem tradução, devolvem a própria chave. `{0}`, `{1}`… são trocados por `params`.
- Os catálogos de `src/libs` guardam nomes e chaves em inglês e chamam `t()` na exibição. Textos novos da interface geralmente são escritos direto em português, sem passar por `data.json`.

## App de computador dentro do site

[`lib/desktop.ts`](../src/lib/desktop.ts) expõe `desktop` (a ponte `window.aniqDesktop`, ou `undefined` fora do app). Quando a ponte existe:

- [`DesktopActivity.tsx`](../src/components/shell/DesktopActivity.tsx) manda ao Discord a página atual (texto em [`libs/desktopActivity.js`](../src/libs/desktopActivity.js)) e a foto do personagem (`/api/photo/:ficha`). Fotos de NPC nunca vão, para não estragar surpresas do mestre;
- [`DesktopSettings.tsx`](../src/components/shell/DesktopSettings.tsx) mostra as configurações do app e o estado da atualização;
- [`lib/desktopNotify.ts`](../src/lib/desktopNotify.ts) leva os avisos para o Windows (`osNotify`), pisca o ícone e põe o contador de não lidas (a partir da versão 1.0.5 do app);
- a rota `/mini` ([`routes/desktop/Mini.tsx`](../src/routes/desktop/Mini.tsx)) é a mini-janela, com as abas Ficha e combate e Dados: `index.jsx` monta só ela, sem os avisos e o resto do shell (`IS_PANEL`);
- [`DesktopExtras.tsx`](../src/components/shell/DesktopExtras.tsx) (app 1.0.6): recentes do ícone, sons da bandeja, arquivos `.aniq`, backup numa pasta, "O que há de novo" e a fonte do OBS;
- numa janela extra do app (`?janela=extra`), `IS_AUX` desliga avisos, Discord, presença, backup e player: quem cuida deles é a janela principal;
- o login com Google é feito pelo navegador.

Veja [App para Windows](desktop.md).

## Ficha: link público e linha do tempo

- **Link público** ([`ShareSheetButton.jsx`](../src/components/player/playerSheet/ShareSheetButton.jsx), botão Compartilhar da ficha, só o dono e só no modo nuvem): cria ou desliga o link. A rota `/ficha/:código` ([`routes/public/PublicSheet.jsx`](../src/routes/public/PublicSheet.jsx)) abre **sem login** (`IS_PUBLIC` em `index.jsx`, fora do `LoginGate`) e mostra a ficha só para ver, com as abas Informações e Combate. As partes da ficha recebem `isEditMode` falso e um `setPlayer` vazio.
- **Linha do tempo** ([`InfoTimelineCard.jsx`](../src/components/player/playerSheet/InfoTimelineCard.jsx), card do modo Informações, também no link público): `useTimeline` compara um resumo da ficha (nível, classes, nomes dos Laços, itens raros e armas personalizadas) com `timelineSeen` 20 s depois da última mudança e anota os marcos. Na primeira vez, monta o passado com as versões do histórico (até 50). O dono anota marcos próprios com data e tira qualquer um. Não roda em simulação nem em cópia de sessão.

## Tela da mesa

[`routes/desktop/TableTv.tsx`](../src/routes/desktop/TableTv.tsx), rota `/tv/:mesa` (fora do shell, como a mini-janela): para um segundo monitor ou a TV da mesa presencial. Quem mestra abre pelo botão **Tela da mesa** na página da mesa ou no combate aberto ([`lib/tableTv.ts`](../src/lib/tableTv.ts)): no app, janela própria em tela cheia no outro monitor; no navegador, aba nova. Mostra só o que os jogadores já veem: o combate aberto para a mesa (sem personagens ocultos da mesa), o que o mestre mostrou nos últimos 15 minutos e os relógios liberados. A mesa vem com `?as=player` (a visão de jogador da API) a cada 6 s, respondida da memória.

## Sem internet

- [`public/sw.js`](../public/sw.js) é o service worker, ligado por [`src/pwa/offline.js`](../src/pwa/offline.js) só no build. A página vem sempre da rede; a cópia entra se a rede falhar ou passar de 6 s. `/assets/*` vem do cache, porque o nome muda com o conteúdo. Fontes do Google e imagens de `/api/img/` (até 300) também ficam guardadas.
- O build gera `offline.json` com a lista de arquivos (`offlineList` em `vite.config.js`). Oito segundos depois de abrir, a página pede ao service worker para conferir `offline.json` e baixar o que falta (cerca de 2,7 MB comprimidos na primeira vez), nunca com a economia de dados ligada. Com a mesma versão, isso acontece no máximo uma vez por dia; quando sai uma publicação nova, a cópia é trocada já na próxima abertura, para uma rede lenta não reabrir o site antigo. A versão guardada só é trocada quando a nova chegou inteira.
- A cópia pode ser de uma versão antiga, e uma aba pode ficar aberta durante uma publicação. [`src/pwa/version.js`](../src/pwa/version.js) compara a página com `version.json` ao abrir, ao voltar para a aba e quando a internet volta (no máximo a cada 10 minutos). Se acabou de abrir e ninguém mexeu, recarrega sozinha, uma vez por versão (duas, se a página veio da cópia: o service worker marca a cópia com `<meta name="aniq-copy">`, e a nova tentativa espera até 30 s pela rede); senão, avisa com o botão **Atualizar**.
- [`OfflineNotice`](../src/components/shell/OfflineNotice.tsx) mostra o aviso, quantas mudanças esperam envio e o que continua funcionando. Os dados estão em [dados-e-sincronizacao.md](dados-e-sincronizacao.md#sem-internet).
- Arquivos novos em `public/` que precisem abrir sem internet entram em `LOOSE`, no `sw.js`.
- Para desligar numa emergência, publique um `sw.js` que chame `self.registration.unregister()` e apague os caches `aniq-*`.

## Utilidades

| Arquivo | Uso |
|---|---|
| [`lib/compressImage.js`](../src/lib/compressImage.js) | Recorta, redimensiona e comprime imagens (WebP ou JPEG) até caberem no limite. Retrato do personagem: 1000 × 1220 |
| [`lib/appUrl.js`](../src/lib/appUrl.js) | Endereço completo de uma página com `#`, para copiar e compartilhar |
| [`lib/useHoldRepeat.js`](../src/lib/useHoldRepeat.js) | Botão que repete enquanto está pressionado, acelerando de 1 para 10 e 100 |
| [`lib/sumField.jsx`](../src/lib/sumField.jsx) | Campos que aceitam conta (`3-5+2`) e mostram o resultado: modificadores e todo `Stepper`. Em campo que aceita negativos, `-3` é o valor; nos outros, tira 3 do atual, como no PV. Dano, cura e PM usam [`AmountField`](../src/components/shell/AmountField.jsx), que junta a conta às setas de segurar |
| [`hooks/usePrompt.js`](../src/hooks/usePrompt.js) | Confirmação ao sair da rota com alterações |
| [`hooks/useDownload*.tsx`](../src/hooks) / [`useUploadJSON.tsx`](../src/hooks/useUploadJSON.tsx) | Baixar arquivo, imagem ou JSON, e enviar JSON |
| [`utility/validateJson.js`](../src/utility/validateJson.js) | Confere a forma de uma ficha importada de JSON |
| [`utility/remarkCustomCallouts.js`](../src/utility/remarkCustomCallouts.js) | Blocos de destaque no Markdown das anotações |

**Discord:** o que usa o Discord leva [`DiscordIcon`](../src/components/shell/DiscordIcon.jsx), o símbolo oficial, sempre perto da palavra "Discord" e só em #5865F2, branco ou preto ([diretrizes](https://discord.com/branding)). Não risque, recolora ou mude a forma para indicar "desligado": use texto.

**Sons:** `playSfx(nome)`, em [`src/lib/sfx.ts`](../src/lib/sfx.ts), toca os arquivos de `src/assets/sfx/` e respeita a opção "Efeitos sonoros" e o volume do painel Aparência (por aparelho). `tap`, `notice` e `error` são sons da interface: têm chave própria e calam por 400 ms depois de outro som. Quando cada um toca e de quem é está em [`CREDITOS.md`](../src/assets/sfx/CREDITOS.md). Som novo de outro autor também entra em `SOUND_CREDITS`, que aparece no início.

**Efeitos nos cards do combate:** `components/battle/CardFx.jsx`, usado pelo painel do mestre e pela tela dos jogadores: `TurnGlow` (luz na borda de quem está com a vez) e `DefeatCracks` (adversário com 0 PV racha e perde a cor; a animação só toca para quem caiu com a tela aberta, por `hooks/useTurnedOn`). `npc/VillainAura` marca os vilões só nas telas do mestre: o jogador não deve descobrir por ela.

**Detalhes animados:** `CondIcon` (condições ativas), `EquipGlint` (reflexo ao equipar), `ProgressClock` (fatias em sequência e clarão ao completar), Laço na rolagem (`.aq-bonded`) e classe que chega ao nível 10. O que acontece uma vez usa `useTurnedOn`, para não repetir ao abrir a página.

**Menu "⋯" da ficha:** fica na ponta da faixa de abas (prop `menu` de `SheetTabs`), fora da parte que rola. Começa com "Configurações da ficha" (`SheetSettings`), em duas abas. **Geral:** as opções de `sheetPrefs` (editar classes e feitiços, efeito de crise, barra rápida, termos sublinhados — `data-plain-terms` no `<html>` enquanto a ficha está aberta —, esconder cards vazios, humor e música à mesa), "Rolagens no Discord" (`discordRolls`, só com canal na mesa), "Esconder da mesa" (`groupHidden`, só com a ficha numa mesa), conteúdo de playtest e guia de criação (`EditPlayerSettings`). **Aparência:** paleta, cor em crise e tema (`EditPlayerAppearance` com `bare`), moldura do retrato e dados (`CharLookEditor`). Tudo isso saiu da aba Informações. Reúne os Momentos (submenu com fim do turno, fim da cena, descanso, fim da sessão e teste em grupo, chamados por `ref` no `MomentBar`, que agora só mostra o resumo com Desfazer), Música, Histórico, Glossário, Compartilhar, Modo simulação (um ponto âmbar no "⋯" enquanto está ligado) e Ficha compacta. Histórico, Glossário e Compartilhar aceitam `open`/`onOpenChange` e `trigger={false}`, e essas janelas ficam fora das abas, para abrirem em qualquer uma. A música do personagem também aparece como selo "♪ Tema" debaixo do nome (`nameExtra` de `CharacterOverview`). Logo abaixo, a emoção (`MoodPicker`) abre a mesma linha dos selos de idade, altura e peso.

**Personagem e Combate:** os dois modos da aba Ficha ficam num seletor segmentado no começo da faixa de abas (`SheetTabs`, props `mode` e `onMode`; `SHEET_MODES` em `SheetTabs.jsx`). A faixa fica presa no topo, então dá para trocar de qualquer ponto da ficha. Cada modo volta à altura em que parou, e quem ainda está acima das cartas não sai do lugar. Numa aba de edição, clicar num modo volta para a Ficha já nele. Também dá para trocar de modo com as setas ← → do teclado (`data-shortcut="arrowleft"/"arrowright"` nos botões do seletor; `Shortcuts.tsx` aceita as setas fora de barras de ajuste, menus e listas). Em telas a partir de 1320 px, uma seta (chevron na cor do tema) fica a uns 30 px da ficha, no meio da altura da tela: à direita para ir ao Combate, à esquerda para voltar. Ao passar o mouse, o nome do destino desliza para fora. Ela e as setas do teclado levam à mesma posição (onde você estava naquele modo). No fim da página, um botão leva ao começo das cartas do outro modo. A troca em si (`SheetModeStack`) tira a ficha antiga na hora, sem esperar uma saída, e os cards novos entram só com opacidade e 8 px de deslize, em cascata de 30 ms até o sexto card (sem desfoque). Pelo teclado (setas ou Enter: clique com `detail` 0) a troca é imediata, sem cascata e sem o voo das barras. Na ficha compacta, o seletor dá lugar ao botão "Ficha do personagem". Os cards de cada modo ficam em `SHEET_CARDS` (`lib/sheetLayout.js`). Habilidades e Rituais aparecem nos dois modos. O card "Descrição" (`InfoProfileCard`) mostra só a descrição livre: identidade, tema, origem, idade, altura e peso ficam no topo e não se repetem. O Acampamento também aparece no Combate, logo depois dos Controles. Os pontos especiais com máximo (`SpecialCounters`) também ganham essa barra, na cor do contador e com o ícone dele caindo ou subindo a cada ponto (`particle`). No card Controles, cada linha de PV, PM e PI termina numa barra de ponta a ponta (`AnimatedStatBar` com `barOnly`): os mesmos efeitos da aba Personagem (rastro ao perder, brilho ao ganhar, o −10/+5 que sobe e o aviso de recurso baixo na barra e no ícone, classes `aq-low-*`). Essas barras também se arrastam (`onScrub` de `AnimatedStatBar`): depois de 6 px na horizontal o valor segue o dedo 1:1, com um botão redondo e o número em cima; ao soltar aparece a diferença total. Um toque sem arrastar não muda nada, o gesto vertical continua rolando a página (`touch-action: pan-y`), e pelo teclado a barra é um `slider` (setas ±1, PageUp/PageDown ±5, Home/End). Toda barra de PV tem uma marca na metade, o ponto de crise, que fica vermelha quando se está nele ou abaixo. No Combate de quem edita a ficha, o topo (`CharacterOverview`, prop `lean`) não repete PV, PM, PI, contadores, Fabula e zênites, que já estão nos Controles, a não ser que o card Controles esteja escondido. No celular (até 639 px), o card Controles entra dentro do topo (`afterHero` de `CharacterOverview`, `PlayerControls` com `bare`), antes de Condições e Afinidades, e sai da pilha de cards. Nesse caso a coluna da direita encolhe até sumir (transição de `grid-template-columns`), atributos e defesas se estendem, e os ícones de status vão para a linha da emoção (`StatusStrip` com `inline`). Na troca de modo, [`lib/barFlight.js`](../src/lib/barFlight.js) faz PV, PM e PI voarem do topo até as barras dos Controles e de volta: cópias saem das barras marcadas com `data-fly-slot`/`data-fly`, esperam o destino parar de se mexer e pousam, enquanto `html[data-bar-flight]` esconde as barras de destino. Só com animação completa; se a origem está fora da tela, a cópia nasce apagada na beira de baixo.
- **Habilidades "Por uso"** (`PlayerSkills.jsx`, visão padrão; também há "Por classe" e "Cartas"). Os grupos são Ações, Junto com suas ações, Reações e gatilhos, Fora do combate e Sempre ativas. Cada habilidade é um card próprio (`SkillLine`), dois por linha no computador, com espaço entre eles. O card inteiro reage ao mouse, e a borda ganha a cor da classe (dourada nas Heroicas). Cada grupo tem um ícone (`USE_ICONS`). Cada linha mostra o nome, o nível em pontinhos, o limite de uso e a classe, além de uma frase do que a habilidade faz. Essa frase (`oneLine`) é o começo do nosso resumo; quando ele começa com "Cada vez que adquirir este poder…", vale o resto da frase. Tocar numa habilidade (ou num nome da faixa de passivas) abre a janela de detalhes, `shell/DetailPanel.jsx`, no meio da tela. A janela fica em `SkillsByUse`, e não na linha, para continuar aberta quando a habilidade muda de grupo. Ela mostra o ícone, a classe, as estrelas, os alvos por extenso, o texto completo, "Aplicar em", "Mostrar em" (com "Padrão" e "Restaurar padrão", que apagam o campo `use`), "Mostrar à mesa" e "Marcar como usada". Os poderes heroicos têm desenho próprio (`libs/heroicIconData.js`, game-icons.net), achado pelo nome mesmo quando ele está em maiúsculas ou sem acento; os criados pelo grupo ficam com a coroa. As passivas viram uma faixa de nomes, e tocar num nome abre o texto logo abaixo. A classificação do catálogo fica em `src/libs/skillUse.js` (`CATALOG`) e é nossa, feita a partir dos resumos. Habilidades de fora do catálogo passam por `guessUse()`, um palpite pelo texto. Quem edita a ficha pode mudar o grupo de qualquer habilidade ("Mostrar em"), e a escolha fica no campo `use` da habilidade (ou de `heroic`) dentro de `classes`.

**Tipo de dano nos cards:** `DamageAura.jsx` desenha o fundo discreto da arma equipada (chamas, rachaduras, geada…). O card precisa de `relative isolate`; a animação fica em `tailwind.css` (`.aq-aura`) e para com as animações em Suaves ou Desligadas. O mesmo desenho serve para o Arcano fundido, com a cor e o elemento de [`libs/arcanaLook.js`](../src/libs/arcanaLook.js), e para o clarão ao lançar feitiços (`spells/CastFlash.jsx`, `.aq-cast`), disparado pelo `CastPanel` sobre o card que o contém. Também usam esses desenhos a dança em efeito (`danceColor`) e os mananciais da cena do Invocador (`.aq-scene`). O frasco da alquimia é `spells/AlchemyFlask.jsx`, com as cores tiradas do texto do alvo e do efeito por [`libs/alchemyLook.js`](../src/libs/alchemyLook.js). A planta do Floralista é `spells/GardenPlant.jsx`: cresce conforme o relógio de germinação, e cada magissemente tem folhas, caule, flor, chão e partículas próprias em [`libs/plantLook.js`](../src/libs/plantLook.js); as personalizadas usam o nome como pista (rosa, lírio, cacto…) ou uma margarida de cor fixa. Outros cards de classe com efeito: verso do Virtuoso (`PlayerMagichant`), Teriomorfose, forma mágica, constelações (`StarMap`) e veículo (`PlayerCockpit`, que também entra e sai do veículo; `PlayerVehicle` ficou só na ficha de impressão).
