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
| [`src/discord.cjs`](../desktop/src/discord.cjs) | Discord Rich Presence pelo canal local do Discord (named pipe), sem dependências |
| [`src/offline.html`](../desktop/src/offline.html) | Página mostrada quando o site não carrega; tenta de novo a cada 15 s |
| [`src/splash.html`](../desktop/src/splash.html) | Tela de espera: janela sem moldura e transparente com o emblema no meio da tela, aberta junto com o app. Fecha quando a janela principal aparece (`ready-to-show`, ou 20 s no máximo). Não roda JavaScript. A abertura animada do site (`index.html`) continua a partir dela e, no app, aparece sempre que o app abre ou a página recarrega |
| [`test/desktop.test.cjs`](../desktop/test/desktop.test.cjs) | Testes com `node --test` (decodificação do Discord, limites da atividade, login, links) |
| `build/icon.png` | Ícone do instalador |

## Segurança da janela

- `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`: o site não tem acesso ao Node.
- Só a origem do site (`SITE`) navega dentro da janela. Outros links abrem no navegador padrão (somente `http`, `https` e `mailto`). Janelas novas e `<webview>` são bloqueadas.
- O IPC só aceita mensagens do quadro principal com a origem do site (`trusted`).
- Permissões liberadas para o site: área de transferência, notificações e tela cheia.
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

Os membros marcados com 1.0.5 não existem em apps mais velhos: o site sempre confere antes de usar (`desktop?.notify`). Em `setActivity`, a 1.0.5 também aceita `since`, `party`, `partyId` e `invite`.

No site, `src/lib/desktop.ts` tipa essa ponte e `src/lib/useDesktopState.ts` a transforma em hook.

## Spotify

No app, a playlist abre no navegador padrão (`SPOTIFY_OUTSIDE` em [`SpotifyPlayer.tsx`](../src/components/shell/SpotifyPlayer.tsx)). O player incorporado só tocaria trechos: a música inteira usa Widevine, que o Electron comum não traz. Há um Electron com Widevine (castLabs), que exige conta gratuita na assinatura deles (EVS), renovada todo mês no CI, e tem relatos de falha justamente com o Spotify.

O YouTube não usa Widevine: o player dele toca dentro do app, como no navegador.

## Preferências

`preferencias.json` na pasta de dados do app (`app.getPath("userData")`): `discord`, `discordName`, `discordInvite`, `notify`, `flash`, tamanho e posição da janela, `maximized`, `readyVersion` (versão já baixada à espera de instalação), `miniBounds` e `miniPinned`.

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
5. Se a versão é nova, cria o Release com `Aniquimator-Setup.exe`, `.blockmap` e `latest.yml` (com o SHA-256 nas notas).
6. Testa a atualização como no PC de quem já tem o app: desinstala, instala a versão anterior, abre, espera a nova ser baixada (`readyVersion` em `preferencias.json`), fecha e confere se atualizou sozinho.

O instalador não é assinado: o SmartScreen avisa que o editor é desconhecido.

A página `/download` do site busca o último Release na API do GitHub e oferece o link direto `releases/latest/download/Aniquimator-Setup.exe`.

## Endereço do site

O app abre `https://aniquimator.onrender.com`, o mesmo endereço de `homepage` e das páginas de termos e privacidade. O README da raiz cita o Static Site `aniquimator-teste.onrender.com`. Antes de mudar o endereço do site, confira qual dos dois está em uso e atualize `SITE` em `main.cjs`.
