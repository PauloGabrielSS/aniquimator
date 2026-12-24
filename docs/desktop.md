# App para Windows (`desktop/`)

App Electron que abre o site publicado numa janela própria. **O conteúdo é sempre o do site:** o app não empacota o frontend. Uma mudança no site chega ao app sem nova versão. Só mudanças na janela, na atualização, no Discord ou no login exigem lançar o app de novo.

## Arquivos

| Arquivo | Papel |
|---|---|
| [`src/main.cjs`](../desktop/src/main.cjs) | Processo principal: janela, preferências, atualização, Discord, link `aniquimator://`, IPC com o site, modo `--smoke-test` |
| [`src/menu.cjs`](../desktop/src/menu.cjs) | Menu do botão direito: texto, link, imagem, voltar, avançar, recarregar (também F5 e Ctrl+R), zoom e tela cheia. Onde o site tem menu próprio, vale o do site |
| [`src/preload.cjs`](../desktop/src/preload.cjs) | Ponte mínima exposta ao site como `window.aniqDesktop` |
| [`src/login.cjs`](../desktop/src/login.cjs) | Login pelo navegador (segredo + desafio, link de volta) |
| [`src/notify.cjs`](../desktop/src/notify.cjs) | Confere o que o site manda para os avisos do Windows, o contador no ícone e a navegação (`cleanNotice`, `cleanRoute`, `badgeImage`) |
| [`src/helpers.cjs`](../desktop/src/helpers.cjs) | Regras sem Electron: argumentos (`--abrir=`, arquivo `.aniq`), lista de recentes do ícone, atalhos permitidos, quais backups apagar, endereço aceito pela fonte do OBS |
| [`src/overlay.html`](../desktop/src/overlay.html) | Página da fonte para o OBS (fundo transparente; lê `/estado` a cada segundo; só `textContent`) |
| [`src/discord.cjs`](../desktop/src/discord.cjs) | Discord Rich Presence pelo canal local do Discord (named pipe), sem dependências |
| [`src/offline.html`](../desktop/src/offline.html) | Página mostrada quando o site não carrega; tenta de novo a cada 15 s |
| [`src/splash.html`](../desktop/src/splash.html) | Tela de espera: janela sem moldura e transparente com o emblema no meio da tela, aberta junto com o app. Fecha quando a janela principal aparece (`ready-to-show`, ou 20 s no máximo). Não roda JavaScript. A abertura animada do site (`index.html`) continua a partir dela e, no app, aparece sempre que o app abre ou a página recarrega |
| [`test/desktop.test.cjs`](../desktop/test/desktop.test.cjs) | Testes com `node --test` (decodificação do Discord, limites da atividade, login, links) |
| `build/icon.png` | Ícone do instalador |
| `build/aniq.ico` | Ícone dos arquivos `.aniq` (associação feita pelo instalador) |

## Segurança da janela

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`: o site não tem acesso ao Node.
- Só a origem do site (`SITE`) navega dentro da janela. Outros links abrem no navegador padrão (somente `http`, `https` e `mailto`). Janelas novas e `<webview>` são bloqueadas.
- O IPC só aceita mensagens do quadro principal com a origem do site (`trusted`).
- Permissões liberadas para o site: área de transferência, notificações e tela cheia.
- As outras janelas (mini-janela, "Abrir em outra janela", tela da mesa) têm as mesmas regras de navegação e fecham junto com a principal; no máximo 6 extras.
- A fonte do OBS escuta só em `127.0.0.1:47474` e recusa pedidos com outro `Host` (protege contra páginas que se passam pelo endereço local). Só guarda o que o site mandou por último (até 60 KB).
- Backup: o app só grava e apaga arquivos `aniquimator-backup-AAAA-MM-DD.sqlite` na pasta escolhida pela pessoa.
- Fusíveis do Electron no build: sem `runAsNode`, sem `NODE_OPTIONS`, sem `--inspect`, com integridade do ASAR e cookies criptografados.

## Ponte com o site

`window.aniqDesktop` ([`preload.cjs`](../desktop/src/preload.cjs)):

| Membro | Uso |
|---|---|
| `version` | Versão do app |
| `login()` / `onLogin(fn)` | Abre o login no navegador / recebe `{ code, verifier }` quando o link volta |
| `getState()` / `onState(fn)` | `{ version, settings, discord, update }` ao vivo |
| `setSettings(patch)` | `discord` e `discordName` (mostrar ou não nomes no Discord) |
| `setActivity(a)` | Atividade do Discord: `{ details, state, image, imageText }` |
| `checkUpdate()` / `installUpdate()` | Procura atualização / instala a já baixada (fecha e reabre) |
| `notify(n)` / `onNotifyClick(fn)` | Aviso do Windows `{ key, title, body, picture, flash }`; o clique traz a janela e devolve a `key` (1.0.5) |
| `attention()` | Pisca o ícone na barra de tarefas (1.0.5) |
| `setBadge(count, png)` | Contador no ícone; o site desenha a bolinha num canvas e manda o PNG (1.0.5) |
| `openMini()` / `setMiniPinned(on)` / `miniPinned()` | Mini-janela e "fixar por cima" (1.0.5) |
| `show(route)` / `onNavigate(fn)` | Traz a janela principal e abre a rota no site (mini-janela, clique no aviso) (1.0.5) |
| `onMiniTab(fn)` | Muda a aba da mini-janela já aberta (atalho de dados) (1.0.6) |
| `setStartup(on)` | Abrir junto com o Windows (`--oculto`) (1.0.6) |
| `setRecent(list)` | Lista "Abertos recentemente" do ícone na barra de tarefas (1.0.6) |
| `openWindow(route)` / `openTv(groupId)` | Outra janela com uma tela do site / tela da mesa (1.0.6) |
| `setSfx(on)` / `onSfx(fn)` | "Sons do site" no menu da bandeja (1.0.6) |
| `onFileReady(fn)` / `takeFile()` | Arquivo `.aniq` aberto com dois cliques: o site pega e importa (1.0.6) |
| `pickBackupDir()` / `backupOff()` / `openBackupDir()` / `saveBackup(bytes)` | Backup numa pasta do PC (1.0.6) |
| `setOverlay(data)` | O que a fonte do OBS mostra (1.0.6) |

Os membros marcados com 1.0.5 não existem em apps mais velhos: o site sempre confere antes de usar (`desktop?.notify`). Em `setActivity`, a 1.0.5 também aceita `since`, `party`, `partyId` e `invite`.

No site, `src/lib/desktop.ts` tipa essa ponte e `src/lib/useDesktopState.ts` a transforma em hook.

## Spotify

No app, a playlist abre no navegador padrão (`SPOTIFY_OUTSIDE` em [`SpotifyPlayer.tsx`](../src/components/shell/SpotifyPlayer.tsx)). O player incorporado só tocaria trechos: a música inteira usa Widevine, que o Electron comum não traz. Há um Electron com Widevine (castLabs), que exige conta gratuita na assinatura deles (EVS), renovada todo mês no CI, e tem relatos de falha justamente com o Spotify.

O YouTube não usa Widevine: o player dele toca dentro do app, como no navegador.

## Preferências

`preferencias.json` na pasta de dados do app (`app.getPath("userData")`): `discord`, `discordName`, `discordInvite`, `notify`, `flash`, tamanho e posição da janela, `maximized`, `readyVersion` (versão já baixada à espera de instalação), `miniBounds`, `miniPinned`, `tray`, `trayTold`, `rollKey`, `beta`, `backupDir`, `lastBackup` e `obs`. "Abrir junto com o Windows" não fica aqui: é o registro do Windows (`setLoginItemSettings`).

## Versão 1.0.7: barra de título integrada

Só na janela principal, no Windows. Com `prefs.frame` diferente de `"native"`, a janela abre com `titleBarStyle: "hidden"` e `titleBarOverlay` (altura 40): os botões do sistema ficam por cima do canto direito do site. O site ([`src/lib/titleBar.ts`](../src/lib/titleBar.ts)) lê `titleBar.now` em `getState()`, marca `<html data-titlebar>` e manda `setTitleBar({ color, symbol })` com `--background` e `--foreground` convertidos em hex sempre que o tema muda (o app aceita só `#rrggbb`). O CSS (fim de `tailwind.css`) torna a barra do topo sólida e arrastável, deixa botões, links, campos, diálogos e menus fora da área de arrastar e reserva o espaço dos botões (`env(titlebar-area-*)`, ou 138 px). Telas sem a barra do topo ganham uma faixa de arrastar; `offline.html` também. A mini-janela também (faixa de 32 px com o emblema, `data-titlebar-mini`, `[data-slot="mini-titlebar"]` em `Mini.tsx`); o canal `titlebar` pinta os botões da janela que pediu. Janelas extras e Tela da mesa continuam com a barra do Windows. A escolha fica em Configurações > Aplicativo (`settings.frame`) e vale na próxima abertura; `relaunch()` reinicia o app. Sites mais novos que o app: sem `setTitleBar`, nada muda.

## Versão 1.0.6: bandeja, atalhos, janelas, arquivos, OBS e beta

- **Ícone na barra de tarefas** (botão direito): tarefas "Mini-janela" (`--mini`) e "Dados rápidos" (`--dados`) e "Abertos recentemente", que são as abas abertas do site (`--abrir=/rota`). Ao baixar uma atualização, a barra de progresso aparece no ícone.
- **"O que há de novo"**: ao abrir uma versão diferente da última vista (`aniq.desktop.seen`), o site mostra a lista de `notes[versão]` em [`public/desktop.json`](../public/desktop.json). Ponha as notas lá antes de lançar.
- **Bandeja** (`tray`, desligada por padrão): o X esconde a janela; o ícone perto do relógio tem Abrir, Mini-janela, Dados rápidos, Sons do site e Sair. **Abrir com o Windows** passa `--oculto`: com a bandeja, abre escondido; sem ela, minimizado.
- **Dados rápidos**: atalho global escolhido numa lista fechada (`SHORTCUTS`), desligado por padrão. Abre a mini-janela na aba Dados: atributos do personagem já com as condições (`derivePlayer`), dado duplo, modificador, crítico e falha crítica; o teste vai para o Discord da mesa como na ficha (`shareRoll`). Se outro programa já usa o atalho, a configuração avisa.
- **Outra janela**: botão direito num link do site ("Abrir em outra janela do app") ou na tela ("Abrir esta tela em outra janela"). Abre `?janela=extra#/rota`; nessa janela o site não monta avisos, Discord, presença, backup nem player (`IS_AUX` em [`desktopNotify.ts`](../src/lib/desktopNotify.ts)).
- **Tela da mesa** (quem mestra: página da mesa e combate aberto): `?janela=tv#/tv/:mesa`, em tela cheia no outro monitor se houver. Veja [Frontend](frontend.md).
- **Arquivos**: no app, Exportar salva `.aniq` (o conteúdo é o mesmo JSON); o instalador associa `.aniq` ao app. Dois cliques (ou arrastar para o ícone) importam pela fila `takeFile`; arrastar `.aniq` ou `.json` para a janela também importa ([`importFile.js`](../src/lib/importFile.js)).
- **Backup numa pasta**: o site gera o mesmo `.sqlite` de "Baixar backup" (`buildBackup`) uma vez a cada 20 h com o app aberto; o app grava e guarda os 14 mais novos.
- **Fonte para o OBS** (`obs`, desligada): `http://127.0.0.1:47474/` (`?so=dados` ou `?so=combate`). O site manda as 5 últimas rolagens desta janela ([`rollFeed.js`](../src/lib/rollFeed.js), anotadas em `shareRoll`) e o primeiro combate aberto. Rolagens da mini-janela não entram.
- **Beta** (`beta`): `allowPrerelease`. Desligar não volta versão (sem downgrade).
- **Sem internet**: o service worker do site ([Frontend › Sem internet](frontend.md#sem-internet)) já funciona dentro do app: depois da primeira abertura com internet, o app abre a cópia guardada. A página `offline.html` só aparece quando ainda não há cópia.

## Avisos do Windows, ícone piscando e contador

- O site chama `osNotify` ([`src/lib/desktopNotify.ts`](../src/lib/desktopNotify.ts)). Todo `popAlert` passa por ele (chat, ofertas, relógios, lojas, pedidos ao mestre). Também avisam: sua vez no combate e golpe do mestre para aceitar ([`BattleInbox.jsx`](../src/components/battle/BattleInbox.jsx)), combate aberto ([`LiveBattleNotice.jsx`](../src/components/shell/LiveBattleNotice.jsx)) e teste pedido ([`TableLive.tsx`](../src/components/table/TableLive.tsx)).
- O app só mostra o aviso quando a janela principal não está na frente ou está minimizada. A foto vem só de `https`, com 4 s e 1 MB de limite. Sem foto, vai o ícone do app.
- `flash: true` (sua vez, teste pedido, golpe para aceitar, combate aberto, pedidos ao mestre) pisca o ícone até a janela voltar ao foco.
- O contador é o mesmo do sino: conversas com mensagem nova (`UnreadBadge` em [`DesktopActivity.tsx`](../src/components/shell/DesktopActivity.tsx)).
- Configurações do aplicativo: "Notificações do Windows" e "Piscar o ícone". No app, a opção "Notificações do sistema" do navegador vira a do Windows.

## Mini-janela

Janela pequena (`openMini`) que abre o site em `/#/mini` ([`src/routes/desktop/Mini.tsx`](../src/routes/desktop/Mini.tsx)), fixada por cima das outras (`setAlwaysOnTop(…, "floating")`, desligável no alfinete). Mostra um personagem seu (PV, PM, PI, crise e condições, da ficha) e a ordem do combate aberto numa mesa dele, ou o combate de uma mesa que você mestra. Só mostra: "Abrir na janela principal" leva à ficha ou à mesa. Na rota `/mini`, o site monta só o painel (sem avisos, Discord, backup automático nem player): quem avisa é a janela principal. Fecha junto com a janela principal. Abre pelo botão no topo do site ou em Configurações do aplicativo.

## Atualização automática

`electron-updater` com o provedor GitHub (`PauloGabrielSS/aniquimator`, Releases):

- Procura ao abrir e a cada 4 horas. Baixa sozinho e instala ao fechar o app (`autoInstallOnAppQuit`).
- Se uma versão já baixada não foi instalada (o PC foi desligado com o app aberto, por exemplo), o app instala ao abrir. Isso acontece uma vez só, para não entrar em repetição.
- Os estados (`dev`, `idle`, `checking`, `latest`, `downloading`, `ready`, `error`) aparecem no site, em Configurações do app.

## Discord Rich Presence

- O Application ID **não fica no app**: vem de [`public/desktop.json`](../public/desktop.json) do site (`discordClientId`). Trocar o ID não exige versão nova.
- Fala direto com o Discord pelo pipe `discord-ipc-N`, com o protocolo de quadros (operação + tamanho + JSON). Se o Discord estiver fechado, tenta de novo a cada 20 s. Respeita um intervalo mínimo de 4 s entre atualizações.
- O site decide o texto ([`src/libs/desktopActivity.js`](../src/libs/desktopActivity.js)) e a imagem: a foto do personagem aberto ou a imagem da mesa aberta, se a pessoa mostra nomes; nunca a de um NPC.
- Na página de uma mesa, no combate dela ou conduzindo o combate: "Rodada N" no texto, tempo desde que entrou nessa mesa (`since`) e quantos estão online (`party`, com o tamanho da mesa).
- Botão "Pedir para entrar na mesa": só com "Botão para pedir entrada na mesa" ligado (desligado por padrão), para quem mestra, e se a mesa pede senha ou autorização. O app só aceita link `…/#/join/` do próprio site.

## Login

Veja [Autenticação](autenticacao.md#login-do-app-para-windows). O app registra o protocolo `aniquimator://` (`setAsDefaultProtocolClient`) e trava numa instância só: abrir um link `aniquimator://` com o app aberto chega como `second-instance`.

## Rodar e testar

```bash
cd desktop
npm install
npm start                                   # abre o site publicado
ANIQ_SITE=http://localhost:3000 npm start   # abre o site local (só fora do build empacotado)
npm test
npm run dist                                # instalador NSIS em desktop/dist (Windows)
```

`--smoke-test` abre a janela escondida, espera o site carregar e sai com código 0 (ok) ou 1 (falha ou 90 s sem carregar). O workflow usa isso para conferir o instalador.

## Lançar uma versão

1. Aumente `version` em [`desktop/package.json`](../desktop/package.json).
2. Faça push para `aniquimator-sqlite-autosave`. O workflow só roda quando muda algo em `desktop/**` ou no próprio workflow. Também dá para disparar à mão (`workflow_dispatch`).

O workflow [`.github/workflows/desktop.yml`](../.github/workflows/desktop.yml), num `windows-latest`:

1. Verifica se a versão já tem Release (`v<versão>`) e qual era a anterior.
2. `npm ci`, `npm test`, `npm run dist`.
3. Instala silenciosamente, abre com `--smoke-test` e confere se `aniquimator://` ficou registrado.
4. Passa o Microsoft Defender no instalador. Se ele acusar ameaça, o job falha.
5. Se a versão é nova, cria o Release com `Aniquimator-Setup.exe`, `.blockmap` e o `.yml` do canal (com o SHA-256 nas notas).
6. Versão com hífen (`1.0.7-beta.1`) sai como **pré-lançamento** (`beta.yml`), só para quem ligou "versões de teste"; o passo 7 não roda para ela.
7. Testa a atualização como no PC de quem já tem o app: desinstala, instala a versão anterior, abre, espera a nova ser baixada (`readyVersion` em `preferencias.json`), fecha e confere se atualizou sozinho.

O instalador não é assinado: o SmartScreen avisa que o editor é desconhecido.

A página `/download` do site busca o último Release na API do GitHub e oferece o link direto `releases/latest/download/Aniquimator-Setup.exe`.

## Endereço do site

O app abre `https://aniquimator.onrender.com`, o mesmo endereço de `homepage` e das páginas de termos e privacidade. O README da raiz cita o Static Site `aniquimator-teste.onrender.com`. Antes de mudar o endereço do site, confira qual dos dois está em uso e atualize `SITE` em `main.cjs`.

## Beta em Tauri (`desktop-tauri/`)

Um segundo app para Windows, em Rust com [Tauri 2](https://v2.tauri.app/), que usa o WebView2 do próprio Windows em vez de levar um Chromium junto: o instalador fica com poucos MB. É lançado só como **beta** e convive com o app em Electron: outro nome (Aniquimator Beta), outro identificador (`com.aniquimator.beta`), outro protocolo de login (`aniquimator-beta://`) e outra pasta de preferências.

| Arquivo | O que faz |
|---|---|
| `src-tauri/src/main.rs` | Janelas, regras de navegação, comandos chamados pelo site, login, avisos, contador, mini-janela, janelas extras e tela da mesa, atualização |
| `src-tauri/src/bridge.js` | Cria `window.aniqDesktop` com os mesmos nomes de `desktop/src/preload.cjs`; só no endereço do site |
| `src-tauri/src/discord.rs` | Rich Presence pelo named pipe do Discord (mesmo protocolo e formato de `discord.cjs`) |
| `src-tauri/src/update.rs` | Procura nos Releases de `PauloGabrielSS/aniquimator-beta`, baixa, confere o SHA-256 e roda o instalador |
| `src-tauri/capabilities/site.json` | Só `https://aniquimator.onrender.com/*` chama os comandos (`allow-<comando>`, gerados pelo `build.rs`) |
| `dist/index.html` | Página de espera: confere se o site responde e vai para ele; sem internet, tenta de novo a cada 15 s |
| `repositorio-beta/` | Workflow e README do repositório `aniquimator-beta` (cópia de referência) |

**O que a 1.1.0 tem:** login pelo navegador, Discord (com foto, mesa e botão de pedir entrada), notificações do Windows com clique levando à tela certa, ícone piscando, contador no ícone, mini-janela por cima das outras, “Abrir em outra janela”, tela da mesa em tela cheia no outro monitor e atualização automática. **Ainda não tem:** barra de título integrada, bandeja, abrir com o Windows, atalho global, backup numa pasta, arquivos `.aniq` e fonte para o OBS. Como a ponte não tem `takeFile`, o site esconde essas opções nas configurações; o resto aparece igual ao app normal, com “· beta” ao lado da versão.

**Segurança:** o site roda remoto, sem acesso ao Rust além dos comandos da lista. Cada comando confere de novo se a janela está no site. Links para fora e janelas novas abrem no navegador. As rotas e os dados que o site manda passam pelas mesmas conferências do app em Electron (`clean_route`, limites de texto, PNG pequeno no contador).

**Trocar para o beta:** nas configurações do app em Electron (`DesktopSettings.tsx`, quando `engine` não é `tauri`) há “Experimentar a versão nova do app”, que baixa `releases/latest/download/Aniquimator-Beta-Setup.exe` do repositório do beta pelo navegador. É só do site: vale para os apps já instalados sem versão nova. Os Releases do beta saem como “mais nova” (não pré-lançamento) para esse link direto funcionar; a página de download do site usa o mesmo link (`BETA_DOWNLOAD` em `src/lib/desktop.ts`).

**Login:** o app abre `/#/desktop-login?c=<desafio>&app=beta`; com `app=beta`, `DesktopLogin.tsx` devolve para `aniquimator-beta://login?code=…`. O resto do fluxo é o mesmo do app normal.

**Atualização:** sem assinatura do atualizador do Tauri (precisaria de uma chave secreta no GitHub). O app lista os Releases do repositório do beta, pega a versão semver mais nova com `Aniquimator-Beta-Setup.exe` e `Aniquimator-Beta-Setup.exe.sha256`, baixa, confere o hash e instala ao fechar (`/S /UPDATE`) ou na hora pelo botão “Reiniciar agora” (`/P /R /UPDATE`, reabre no fim). Os Releases ficam num repositório separado para o `electron-updater` do app normal nunca ver um instalador do Tauri: com “versões de teste” ligado, ele pega o primeiro pré-lançamento da lista deste repositório.

**Rodar:** `cd desktop-tauri && npm install && ANIQ_SITE=http://localhost:3000 npx tauri dev` (no Linux precisa de `libwebkit2gtk-4.1-dev`). Atenção: a capability só libera o site publicado, então a ponte não funciona com o site local sem trocar `remote.urls`. `npm test` roda os testes do Rust.

**Lançar:** aumente `version` em `desktop-tauri/src-tauri/tauri.conf.json` e faça push. O `.github/workflows/desktop-beta.yml` compila, testa, monta o NSIS, instala, abre com `--smoke-test` (só passa se a ponte chamar `state_get`), confere o protocolo e passa o Defender. Em até uma hora, o `publicar.yml` do repositório `aniquimator-beta` vê a versão nova, chama esse workflow e publica o Release lá. Dá para adiantar em Actions → Publicar o beta → Run workflow. O GitHub desliga agendamentos depois de 60 dias sem commits no repositório do beta: se parar de publicar, ligue de novo em Actions.
